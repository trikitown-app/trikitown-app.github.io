// Pestaña Gastos: título con la ruleta, aviso de revisiones y lista por día.
import * as A from '../../lib/almacen.js?v=0.9.58';
import { catInfo } from '../../lib/categorias.js?v=0.9.58';
import { diaLargo } from '../../lib/fechas.js?v=0.9.58';
import { partesDe } from '../../domain/saldos.js?v=0.9.58';
import { formato } from '../../domain/dinero.js?v=0.9.58';
import { esc, icono, I, cuantos } from '../../ui/html.js?v=0.9.58';
import { listaFijos } from './fijos.js?v=0.9.58';
import { txt } from '../../lib/idioma.js?v=0.9.58';

/** "entre 4", o "a medida" si tiene importes a mano (SPEC 3.4). */
export const entreDe = (x) => (x.fijos ? txt('a medida') : (x.participantes.length === 1 ? txt('entre 1') : txt('entre {x}', { x: x.participantes.length })));

/** Fila deslizable de un gasto. `derecha`: texto pequeño bajo el importe. */
export function filaGasto(g, x, derecha) {
  const c = catInfo(g, A.catDe(x));
  const pago = x.pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, x.pagador).nombre) });
  const marca = (x.repite ? ` ${txt('· fijo')}` : '') + (x.revision ? ` · <span class="neg">${txt('en revisión')}</span>` : x.editado ? ` ${txt('· editado')}` : '');
  const clip = x.ticket ? `<span class="clip" role="img" aria-label="${txt('con foto del ticket')}">${icono(I.clip)}</span>` : '';
  return `<div class="sw"><span class="hint hl">${txt('Editar')}</span><span class="hint hr">${txt('Eliminar')}</span>
    <button class="row" data-a="detalle" data-v="${x.id}"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span>
      <span class="g"><span class="t">${esc(x.concepto)}</span>${marca || clip ? `<span class="mut marcas"><span class="corta">${pago} · ${entreDe(x)}</span><span class="fija">${marca}${clip}</span></span>` : `<span class="mut">${pago} · ${entreDe(x)}</span>`}</span>
      <span class="r"><span class="t">${formato(x.importe)}</span>${x.original ? `<span class="mut peq orig">${formato(x.original.importe, x.original.moneda)}</span>` : ''}<span class="mut">${derecha}</span></span></button></div>`;
}

/** Fila de una deuda saldada (SPEC 3.5): no se edita ni se desliza; al tocarla se va a Saldos, donde se desmarca. */
export function filaSaldada(g, x) {
  const [de, a] = [x.pagador, x.participantes[0]];
  // «Invito yo»: nadie ha pagado, lo perdona quien cobraba.
  const que = !x.invita ? `${esc(A.quien(g, de))} → ${esc(A.quien(g, a))}`
    : a === g.yo ? txt('Invitas a {nombre}', { nombre: esc(A.miembro(g, de).nombre) })
    : de === g.yo ? txt('{nombre} te invita', { nombre: esc(A.miembro(g, a).nombre) })
    : txt('{a} invita a {de}', { a: esc(A.miembro(g, a).nombre), de: esc(A.miembro(g, de).nombre) });
  return `<button class="row" data-a="pestana" data-v="saldos"><span class="ic" style="--c:var(--pos)">${icono(x.invita ? I.regalo : I.hecho)}</span>
    <span class="g"><span class="t">${x.invita ? txt('Invitación') : txt('Deuda saldada')}</span><span class="mut">${que}</span></span>
    <span class="r"><span class="t">${formato(x.importe)}</span><span class="mut">${x.invita ? txt('en paz') : txt('pagado')}</span></span></button>`;
}

function listaGastos(g, k) {
  const lista = [...k.vivos, ...k.saldadas];
  if (!lista.length) return `<p class="mut peq">${txt('Sin gastos todavía. Toca + para añadir el primero.')}</p>`;
  const dias = [...new Set(lista.map((x) => x.fecha))].sort().reverse();
  return dias
    .map((d) => {
      const delDia = lista.filter((x) => x.fecha === d).sort((a, b) => (a.creado < b.creado ? 1 : -1));
      const gastos = delDia.filter((x) => !x.saldada); // las deudas saldadas no suman en el total del día
      const filas = delDia.map((x) => {
        if (x.saldada) return filaSaldada(g, x);
        const mia = g.yo && x.participantes.includes(g.yo) ? txt('tu parte {importe}', { importe: formato(partesDe(x, k.orden)[g.yo]) }) : txt('no participas');
        return filaGasto(g, x, mia);
      });
      return `<div><div class="mut fila entre dia"><span>${diaLargo(d)}</span><span>${gastos.length ? formato(gastos.reduce((a, x) => a + x.importe, 0)) : ''}</span></div><div class="card">${filas.join('')}</div></div>`;
    })
    .join('');
}

/**
 * «Gastos» y, a la derecha, la ruleta. Sin nadie más no hay nada que sortear, y en Casa no hay ruleta. El buscador se quitó: nadie lo usaba (Luis, 24/12/2026).
 */
function tituloGastos(g, k) {
  const ruleta = g.miembros.length > 1 && !A.esCasa(g) ? `<button class="a-ruleta" data-a="ruleta" aria-label="${txt('Ruleta: quién paga la próxima')}"><i class="rueda" aria-hidden="true"></i></button>` : '';
  return k.vivos.length || ruleta ? `<div class="fila entre tit-gastos"><h2>${txt('Gastos')}</h2>${ruleta}</div>` : '';
}

export function tabGastos(g, k) {
  const enRevision = k.vivos.filter((x) => x.revision).length;
  const ofrecerAcceso = A.ajuste('primerGasto') && !A.ajuste('accesoVisto');
  return `${ofrecerAcceso ? `<div class="card aire"><div><div class="t">${txt('Guarda tu acceso')}</div><p class="mut peq">${txt('Entra con correo o Google para tener este grupo en cualquier dispositivo.')}</p></div><div class="botones"><button class="btn pri" data-a="acceso">${txt('Guardar acceso')}</button><button class="btn" data-a="no-acceso">${txt('Ahora no')}</button></div></div>` : ''}
    ${tituloGastos(g, k)}
    ${enRevision ? `<button class="row banner" data-a="pestana" data-v="actividad"><span class="g">${cuantos(enRevision, 'gasto en revisión', 'gastos en revisión')}</span><span class="neg">${txt('Ver')}</span></button>` : ''}
    ${A.esCasa(g) ? listaFijos(g) : ''}
    <div id="lista" class="col" style="gap:var(--gap)">${listaGastos(g, k)}</div>
    ${k.vivos.length && !A.ajuste('gestoVisto') ? `<p class="mut centro">${txt('Desliza un gasto: a la izquierda para eliminarlo, a la derecha para editarlo.')}</p>` : ''}`;
}
