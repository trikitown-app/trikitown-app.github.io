// Pestaña Gastos: buscador con Invitar y Mi ficha, aviso de revisiones y lista por día.
import * as A from '../../lib/almacen.js?v=0.9.18';
import { catInfo } from '../../lib/categorias.js?v=0.9.18';
import { diaLargo } from '../../lib/fechas.js?v=0.9.18';
import { partesDe } from '../../domain/saldos.js?v=0.9.18';
import { formato } from '../../domain/dinero.js?v=0.9.18';
import { esc, icono, I, cuantos } from '../../ui/html.js?v=0.9.18';
import { listaFijos } from './fijos.js?v=0.9.18';

/** "entre 4", o "a medida" si tiene importes a mano (SPEC 3.4). */
export const entreDe = (x) => (x.fijos ? 'a medida' : `entre ${x.participantes.length}`);

/** Fila deslizable de un gasto. `derecha`: texto pequeño bajo el importe. */
export function filaGasto(g, x, derecha) {
  const c = catInfo(g, A.catDe(x));
  const pago = x.pagador === g.yo ? 'Pagaste tú' : `Pagó ${esc(A.miembro(g, x.pagador).nombre)}`;
  const marca = (x.repite ? ' · fijo' : '') + (x.revision ? ' · <span class="neg">en revisión</span>' : x.editado ? ' · editado' : '');
  const clip = x.ticket ? `<span class="clip" role="img" aria-label="con foto del ticket">${icono(I.clip)}</span>` : '';
  return `<div class="sw"><span class="hint hl">Editar</span><span class="hint hr">Eliminar</span>
    <button class="row" data-a="detalle" data-v="${x.id}"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span>
      <span class="g"><span class="t">${esc(x.concepto)}</span><span class="mut">${pago} · ${entreDe(x)}${marca}${clip}</span></span>
      <span class="r"><span class="t">${formato(x.importe)}</span>${x.original ? `<span class="mut peq orig">${formato(x.original.importe, x.original.moneda)}</span>` : ''}<span class="mut">${derecha}</span></span></button></div>`;
}

/** Fila de una deuda saldada (SPEC 3.5): no se edita ni se desliza; al tocarla se va a Saldos, donde se desmarca. */
export function filaSaldada(g, x) {
  return `<button class="row" data-a="pestana" data-v="saldos"><span class="ic" style="--c:var(--pos)">${icono(I.hecho)}</span>
    <span class="g"><span class="t">Deuda saldada</span><span class="mut">${esc(A.quien(g, x.pagador))} → ${esc(A.quien(g, x.participantes[0]))}</span></span>
    <span class="r"><span class="t">${formato(x.importe)}</span><span class="mut">pagado</span></span></button>`;
}

/** La lista sola, para refrescarla mientras se escribe en el buscador. */
export function listaGastos(g, k, V) {
  const q = V.q.trim().toLowerCase();
  let lista = [...k.vivos, ...k.saldadas];
  const cat = (x) => (x.saldada ? `${A.quien(g, x.participantes[0])} ${A.miembro(g, x.participantes[0]).nombre}` : catInfo(g, A.catDe(x)).n);
  if (q) lista = lista.filter((x) => `${x.concepto} ${cat(x)} ${A.quien(g, x.pagador)} ${A.miembro(g, x.pagador).nombre}`.toLowerCase().includes(q));
  if (!lista.length) return `<p class="mut peq">${q ? 'Ningún gasto coincide.' : 'Sin gastos todavía. Toca + para añadir el primero.'}</p>`;
  const dias = [...new Set(lista.map((x) => x.fecha))].sort().reverse();
  return dias
    .map((d) => {
      const delDia = lista.filter((x) => x.fecha === d).sort((a, b) => (a.creado < b.creado ? 1 : -1));
      const gastos = delDia.filter((x) => !x.saldada); // las deudas saldadas no suman en el total del día
      const filas = delDia.map((x) => {
        if (x.saldada) return filaSaldada(g, x);
        const mia = g.yo && x.participantes.includes(g.yo) ? `tu parte ${formato(partesDe(x, k.orden)[g.yo])}` : 'no participas';
        return filaGasto(g, x, mia);
      });
      return `<div><div class="mut fila entre dia"><span>${diaLargo(d)}</span><span>${gastos.length ? formato(gastos.reduce((a, x) => a + x.importe, 0)) : ''}</span></div><div class="card">${filas.join('')}</div></div>`;
    })
    .join('');
}

export function tabGastos(g, k, V) {
  const enRevision = k.vivos.filter((x) => x.revision).length;
  const ofrecerAcceso = A.ajuste('primerGasto') && !A.ajuste('accesoVisto');
  return `${ofrecerAcceso ? `<div class="card aire"><div><div class="t">Guarda tu acceso</div><p class="mut peq">Entra con correo o Google para tener este grupo en cualquier dispositivo.</p></div><div class="botones"><button class="btn pri" data-a="acceso">Guardar acceso</button><button class="btn" data-a="no-acceso">Ahora no</button></div></div>` : ''}
    ${V.buscando || V.q ? `<div class="fila"><input class="inp" id="q" type="search" enterkeyhint="search" placeholder="Buscar gasto" aria-label="Buscar gastos por concepto, categoría o persona" value="${esc(V.q)}"></div>` : ''}
    ${enRevision ? `<button class="row banner" data-a="pestana" data-v="actividad"><span class="g">${cuantos(enRevision, 'gasto en revisión', 'gastos en revisión')}</span><span class="neg">Ver</span></button>` : ''}
    ${A.esCasa(g) && !V.q ? listaFijos(g) : ''}
    <div id="lista" class="col" style="gap:var(--gap)">${listaGastos(g, k, V)}</div>
    ${k.vivos.length && !A.ajuste('gestoVisto') ? '<p class="mut centro">Desliza un gasto: a la izquierda para eliminarlo, a la derecha para editarlo.</p>' : ''}`;
}
