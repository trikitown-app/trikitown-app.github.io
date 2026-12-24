// Ficha de persona: pagado, lo que le toca, su parte en cada gasto (por días, SPEC 3.45) y pagos pendientes.
import * as A from '../../lib/almacen.js?v=0.9.45';
import { catInfo } from '../../lib/categorias.js?v=0.9.45';
import { diaCorto, diaLargo } from '../../lib/fechas.js?v=0.9.45';
import { partesDe } from '../../domain/saldos.js?v=0.9.45';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.45';
import { esc, avatar, cls, cuantos, icono, I } from '../../ui/html.js?v=0.9.45';
import { filaGasto } from '../gastos/lista.js?v=0.9.45';
import { txt } from '../../lib/idioma.js?v=0.9.45';

/** Un gasto con la parte de esa persona: al tocarlo se abre. */
function filaParte(g, x, parte) {
  const cat = catInfo(g, A.catDe(x));
  return `<button class="row" data-a="detalle" data-v="${x.id}"><span class="ic peq" style="--c:var(${cat.c})" role="img" aria-label="${esc(cat.n)}">${icono(cat.d)}</span><span class="g"><span class="t">${esc(x.concepto)}</span><span class="mut">${esc(cat.n)}</span></span><b>${formato(parte)}</b></button>`;
}

/**
 * Como la lista de Gastos: el día en gris, lo suyo de ese día a la derecha y debajo sus gastos. Primero lo último.
 * @param {any} g
 * @param {[any, number][]} suyos cada gasto con su parte, en céntimos
 */
function porDias(g, suyos) {
  const dias = [...new Set(suyos.map(([x]) => x.fecha))].sort().reverse();
  return dias.map((d) => {
    const deHoy = suyos.filter(([x]) => x.fecha === d).sort(([a], [b]) => (a.creado < b.creado ? 1 : -1));
    return `<div class="por-dia"><div class="mut fila entre dia"><span>${diaLargo(d)}</span><span>${formato(deHoy.reduce((n, [, parte]) => n + parte, 0))}</span></div><div class="card">${deHoy.map(([x, parte]) => filaParte(g, x, parte)).join('')}</div></div>`;
  }).join('');
}

export function pintaPersona(g, k, V) {
  const id = V.persona;
  const yo = id === g.yo;
  const m = A.miembro(g, id);
  const pagados = k.vivos.filter((x) => x.pagador === id).sort((a, b) => (a.creado < b.creado ? 1 : -1));
  const suyos = k.vivos
    .filter((x) => x.participantes.includes(id))
    .map((x) => [x, partesDe(x, k.orden)[id]]);
  const cobra = k.pagos.filter((p) => p.a === id && !p.hecho);
  const paga = k.pagos.filter((p) => p.de === id && !p.hecho);
  const cifras = [[yo ? txt('Has pagado') : txt('Ha pagado'), formato(k.pagado[id] ?? 0), ''], [yo ? txt('Te toca') : txt('Le toca'), formato(k.parte[id] ?? 0), ''], [txt('Saldo'), conSigno(k.saldo[id] ?? 0), cls(k.saldo[id] ?? 0)]];
  const lista = (titulo, pagos, texto) => (pagos.length ? `<div class="sec fuerte">${titulo}</div><div class="card">${pagos.map((p) => `<div class="row entre"><span>${texto(p)}</span><b>${formato(p.importe)}</b></div>`).join('')}</div>` : '');
  return `<div class="scroll">
    <div class="fila"><button class="round" data-a="atras" aria-label="${txt('Volver al grupo')}">${icono(I.atras)}</button>
      ${yo ? `<button class="elige" data-a="av-ficha" aria-label="${txt('Cambiar tu avatar')}">${avatar(m, 44)}</button>` : avatar(m, 44)}
      <div class="g"><h1>${esc(yo ? txt('{nombre} (tú)', { nombre: m.nombre }) : m.nombre)}</h1><div class="mut">${esc(g.nombre)}${yo ? ` ${txt('· toca el avatar para cambiarlo')}` : ''}</div></div></div>
    <div class="kpis">${cifras.map(([t, v, c]) => `<div class="card kpi"><div class="mut">${t}</div><b class="${c}">${v}</b></div>`).join('')}</div>
    <button class="enlace explica" data-a="explica" data-v="${esc(id)}">${yo ? txt('¿De dónde sale tu saldo?') : txt('¿De dónde sale su saldo?')}</button>
    <div class="sec fuerte">${yo ? txt('Has pagado') : txt('Ha pagado')} · ${cuantos(pagados.length, 'gasto', 'gastos')}</div>
    <div class="card">${pagados.map((x) => filaGasto(g, x, diaCorto(x.fecha))).join('') || `<div class="row mut">${txt('Todavía sin pagos.')}</div>`}</div>
    <div class="sec fuerte">${yo ? txt('Tu parte en cada gasto') : txt('Su parte en cada gasto')} · ${suyos.length}</div>
    ${porDias(g, suyos)}
    <div class="card"><div class="row entre total"><span>${txt('Total')}</span><span>${formato(k.parte[id] ?? 0)}</span></div></div>
    ${lista(yo ? txt('Te tienen que pagar') : txt('Le tienen que pagar'), cobra, (p) => esc(A.quien(g, p.de)))}
    ${lista(yo ? txt('Tienes que pagar') : txt('Tiene que pagar'), paga, (p) => txt('A {nombre}', { nombre: p.a === g.yo ? txt('ti') : esc(A.miembro(g, p.a).nombre) }))}
  </div>`;
}
