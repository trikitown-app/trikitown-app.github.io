// Pestaña Gastos: título con la lupa (o el buscador abierto), aviso de revisiones y lista por día.
import * as A from '../../lib/almacen.js?v=0.9.44';
import { catInfo } from '../../lib/categorias.js?v=0.9.44';
import { diaLargo } from '../../lib/fechas.js?v=0.9.44';
import { partesDe } from '../../domain/saldos.js?v=0.9.44';
import { formato } from '../../domain/dinero.js?v=0.9.44';
import { esc, icono, I, cuantos } from '../../ui/html.js?v=0.9.44';
import { listaFijos } from './fijos.js?v=0.9.44';
import { txt } from '../../lib/idioma.js?v=0.9.44';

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
  return `<button class="row" data-a="pestana" data-v="saldos"><span class="ic" style="--c:var(--pos)">${icono(I.hecho)}</span>
    <span class="g"><span class="t">${txt('Deuda saldada')}</span><span class="mut">${esc(A.quien(g, x.pagador))} → ${esc(A.quien(g, x.participantes[0]))}</span></span>
    <span class="r"><span class="t">${formato(x.importe)}</span><span class="mut">${txt('pagado')}</span></span></button>`;
}

/** La lista sola, para refrescarla mientras se escribe en el buscador. */
export function listaGastos(g, k, V) {
  const q = V.q.trim().toLowerCase();
  let lista = [...k.vivos, ...k.saldadas];
  const cat = (x) => (x.saldada ? `${A.quien(g, x.participantes[0])} ${A.miembro(g, x.participantes[0]).nombre}` : catInfo(g, A.catDe(x)).n);
  if (q) lista = lista.filter((x) => `${x.concepto} ${cat(x)} ${A.quien(g, x.pagador)} ${A.miembro(g, x.pagador).nombre}`.toLowerCase().includes(q));
  if (!lista.length) return `<p class="mut peq">${q ? txt('Ningún gasto coincide.') : txt('Sin gastos todavía. Toca + para añadir el primero.')}</p>`;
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

/** «Gastos» con la lupa a la derecha; al tocarla, el buscador ocupa la misma línea. Sin gastos no hay nada que buscar. */
function tituloGastos(k, V) {
  if (V.buscando || V.q) {
    return `<div class="fila tit-gastos"><input class="inp" id="q" autocorrect="off" spellcheck="false" type="search" enterkeyhint="search" placeholder="${txt('Buscar gasto')}" aria-label="${txt('Buscar gastos por concepto, categoría o persona')}" value="${esc(V.q)}">
      <button class="lupa" data-a="buscar" aria-label="${txt('Cerrar el buscador')}">${icono(I.quitar)}</button></div>`;
  }
  return k.vivos.length ? `<div class="fila tit-gastos"><h2 class="g">${txt('Gastos')}</h2><button class="lupa" data-a="buscar" aria-label="${txt('Buscar gasto')}">${icono(I.buscar)}</button></div>` : '';
}

export function tabGastos(g, k, V) {
  const enRevision = k.vivos.filter((x) => x.revision).length;
  const ofrecerAcceso = A.ajuste('primerGasto') && !A.ajuste('accesoVisto');
  return `${ofrecerAcceso ? `<div class="card aire"><div><div class="t">${txt('Guarda tu acceso')}</div><p class="mut peq">${txt('Entra con correo o Google para tener este grupo en cualquier dispositivo.')}</p></div><div class="botones"><button class="btn pri" data-a="acceso">${txt('Guardar acceso')}</button><button class="btn" data-a="no-acceso">${txt('Ahora no')}</button></div></div>` : ''}
    ${tituloGastos(k, V)}
    ${enRevision ? `<button class="row banner" data-a="pestana" data-v="actividad"><span class="g">${cuantos(enRevision, 'gasto en revisión', 'gastos en revisión')}</span><span class="neg">${txt('Ver')}</span></button>` : ''}
    ${A.esCasa(g) && !V.q ? listaFijos(g) : ''}
    <div id="lista" class="col" style="gap:var(--gap)">${listaGastos(g, k, V)}</div>
    ${k.vivos.length && !A.ajuste('gestoVisto') ? `<p class="mut centro">${txt('Desliza un gasto: a la izquierda para eliminarlo, a la derecha para editarlo.')}</p>` : ''}`;
}
