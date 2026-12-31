// La ciudad de un gasto (SPEC 3.35): la pantalla que pide la ubicación, la fila del detalle y el panel para cambiarla.
import * as A from '../../lib/almacen.js?v=0.9.57';
import { esc, icono, I } from '../../ui/html.js?v=0.9.57';
import { bandera } from '../../lib/lugares.js?v=0.9.57';
import { ciudadesPorFecha } from '../../domain/ciudad.js?v=0.9.57';
import { clave } from '../../domain/viaje.js?v=0.9.57';
import { editaLugar } from '../grupos/lugar.js?v=0.9.57';
import { escena } from '../novedades/escenas.js?v=0.9.57';
import { esApp, esAppAndroid } from '../../lib/plataforma.js?v=0.9.57';
import { txt } from '../../lib/idioma.js?v=0.9.57';

/**
 * Antes de la ventana del sistema, una sola vez: qué se mira, cuándo y quién lo ve (prototype/localizacion/). Un solo botón, que lleva
 * a la pregunta de Apple; cerrar la pantalla hace lo mismo (norma 5.1.1 de la App Store: no se puede ofrecer «Ahora no»).
 */
export function hojaUbicacion() {
  const punto = (ic, texto) => `<li>${icono(ic)}<span>${texto}</span></li>`;
  return `<div class="grab"></div><div class="ub">${escena('mapa')}
    <h1>${txt('Tu mapa se dibuja solo')}</h1>
    <p class="mut">${txt('Al guardar un gasto, la app mira en qué ciudad estás y la apunta por ti. Tú no haces nada más.')}</p>
    <ul>${punto(I.lugar, txt('Solo la ciudad y el país. Nunca la calle ni el punto exacto.'))}
      ${punto(I.hecho, txt('Solo al guardar un gasto en un viaje. En Plan y en Casa, nada.'))}
      ${punto(I.gente, txt('La ve la gente de tu viaje: así se dibuja el camino de todos.'))}</ul>
    <button class="btn pri alto" data-a="cerrar">${txt('Continuar')}</button>
    <p class="mut centro">${txt('Puedes quitarlo cuando quieras en Ajustes.')}</p></div>`;
}

/** La fila «Ciudad» del detalle de un gasto de un viaje: se toca para ponerla, cambiarla o quitarla. */
export function filaCiudad(g, k, x) {
  if (!A.esViaje(g) || x.saldada) return '';
  const v = k.vivos.find((y) => y.id === x.id) ?? x, l = v.lugar;
  const fuera = l && A.destinosDe(g).length > 1; // con un solo país, la bandera sobra
  const cual = l ? `<span class="fc-ciudad"><b>${fuera ? `${bandera(l.pais)} ` : ''}${esc(l.ciudad)}</b>${v.porDia ? `<span class="mut">${txt('por los gastos de ese día')}</span>` : ''}</span>` : `<span class="enlaza">${txt('Añadir')}</span>`;
  return `<button class="row entre fila-ciudad" data-a="ciudad-abre" data-v="${x.id}"><span class="mut peq">${txt('Ciudad')}</span><span class="fc-der">${cual}${icono(I.sig)}</span></button>`;
}

/**
 * El panel de la ciudad: las del viaje a un toque, las de los días más cercanos primero; debajo, cualquier otra.
 * @param {import('../grupos/lugar.js').Donde & { id: string }} L
 */
export function hojaCiudad(g, k, x, L) {
  const v = k.vivos.find((y) => y.id === x.id) ?? x;
  const lista = ciudadesPorFecha(x.fecha, k.vivos.filter((y) => y.id !== x.id));
  if (v.lugar && !lista.some((c) => clave(c) === clave(v.lugar))) lista.unshift(v.lugar);
  const varios = new Set(lista.map((c) => c.pais)).size > 1;
  const chips = lista.slice(0, 12).map((c) => {
    const on = !!v.lugar && clave(c) === clave(v.lugar);
    return `<button class="chip acento${on ? ' on' : ''}" data-a="ciudad-es" data-v="${esc(clave(c))}" aria-pressed="${on}">${varios ? `${bandera(c.pais)} ` : ''}${esc(c.ciudad)}</button>`;
  }).join('');
  return `<div class="grab"></div><h1>${txt('¿Dónde fue?')}</h1>
    <p class="mut peq">${txt('«{x}». La ciudad sale en el mapa y en Gráficas. No cambia las cuentas.', { x: esc(x.concepto) })}</p>
    ${chips ? `<div class="wrap">${chips}</div>` : ''}
    <div class="col" id="gc-otra"><div class="sec">${chips ? txt('Otra ciudad') : txt('País y ciudad')}</div>${editaLugar(L, A.destinosDe(g))}</div>
    <div class="col" id="gc-pie">${botonCiudad(L)}</div>
    ${v.lugar ? `<button class="btn fijo aviso" data-a="ciudad-quita">${txt('Quitar la ciudad')}</button>` : ''}`;
}

/** «Poner Jaipur», cuando ya hay una elegida o escrita en el buscador. */
export const botonCiudad = (L) => (L.pais && L.ciudad.trim() ? `<button class="btn pri alto" data-a="ciudad-ok">${txt('Poner {ciudad}', { ciudad: esc(L.ciudad.trim()) })}</button>` : '');

/** Lo que dice Ajustes si el permiso está negado. */
export const textoNegado = () => (esAppAndroid
  ? txt('No has permitido la ubicación. Puedes hacerlo en los ajustes del móvil, en los permisos de TrikiTown.')
  : esApp
  ? txt('No has permitido la ubicación. Puedes hacerlo en los ajustes del iPhone, en TrikiTown.')
  : txt('No has permitido la ubicación. Puedes hacerlo en los ajustes del navegador, en los permisos de esta página.'));
