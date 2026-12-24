// La lista completa de monedas (SPEC 3.26): una caja fija que se desliza por dentro, con el rótulo y una lupa encima.
// La usan el panel del gasto (prefijo «f») y «Tu moneda» en Ajustes (prefijo «aj»).
import { esc, icono, I } from './html.js?v=0.9.45';
import { nombreMoneda, banderaMoneda } from '../domain/monedas.js?v=0.9.45';
import { txt } from '../lib/idioma.js?v=0.9.45';

/** Las filas: marca si es la elegida, bandera, nombre y código. `accion`: la que se lanza al tocar una. */
export function filasMoneda(lista, actual, accion) {
  if (!lista.length) return `<p class="mut peq mon-nada">${txt('No está entre las monedas del BCE.')}</p>`;
  return lista.map((m) => `<button type="button" class="mm-fila" role="option" aria-selected="${m === actual}" data-a="${accion}" data-v="${m}">
    <span class="mm-marca" aria-hidden="true">${m === actual ? icono(I.hecho) : ''}</span><span class="bandera" aria-hidden="true">${banderaMoneda(m)}</span><span class="g">${esc(nombreMoneda(m))}</span><span class="mut peq">${m}</span></button>`).join('');
}

/**
 * La caja entera. Sin buscar, el rótulo y la lupa: el teclado solo sale al pulsarla. Buscando, el campo y una X para cerrarlo.
 * @param {{ id: string, prefijo: string, filas: string, busca?: boolean, q?: string }} o
 */
export function selectorMonedas({ id, prefijo, filas, busca = false, q = '' }) {
  const cab = busca
    ? `<div class="mon-cab"><input class="inp" id="${prefijo}-qmon" autocorrect="off" spellcheck="false" type="search" autocomplete="off" enterkeyhint="search" placeholder="${txt('Buscar moneda')}" aria-label="${txt('Buscar moneda')}" value="${esc(q)}">
      <button type="button" class="round" data-a="${prefijo}-mon-cierra" aria-label="${txt('Cerrar la búsqueda')}">${icono(I.quitar)}</button></div>`
    : `<div class="mon-cab"><span class="sec">${txt('Todas las monedas')}</span>
      <button type="button" class="round" data-a="${prefijo}-mon-busca" aria-label="${txt('Buscar moneda')}">${icono(I.buscar)}</button></div>`;
  return `<div class="col monedas" id="${id}">${cab}<div class="mon-lista" role="listbox" aria-label="${txt('Monedas')}">${filas}</div></div>`;
}
