// Destinos del viaje (SPEC 3.37): varios países con buscador, al crear un viaje o al cambiarlo.
// País y ciudad (SPEC 3.21): para añadir una parada al camino.
import { esc, icono, I } from '../../ui/html.js?v=0.9.58';
import { etiquetaMoneda, buscaMonedas, nombreMoneda } from '../../domain/monedas.js?v=0.9.58';
import { paises, nombrePais, bandera, llano, ciudadesDe, nombresCiudad, hayCiudades } from '../../lib/lugares.js?v=0.9.58';
import { txt } from '../../lib/idioma.js?v=0.9.58';

/** Países que se ofrecen antes de escribir nada, detrás de los que ya tienen Trikis. */
const FRECUENTES = ['ES', 'PT', 'FR', 'IT', 'GB', 'MA', 'GR', 'DE', 'NL', 'US'];
/** En España la lista es larga: primero las más habituales. */
const PRIMERAS = { ES: ['Madrid', 'Barcelona', 'Valencia', 'Sevilla', 'Málaga', 'Bilbao', 'Zaragoza', 'Granada', 'Palma', 'San Sebastián', 'Ibiza', 'Santiago de Compostela'] };
const MAX_PAISES = 14;
const MAX_CIUDADES = 40;

/**
 * @typedef {{ pais: string, ciudad: string, donde: boolean, qPais: string }} Donde
 *   `pais`: código elegido o ''; `ciudad`: elegida o escrita; `donde`: el selector está desplegado; `qPais`: lo escrito en el buscador
 */

function chipsPaises(L, mios) {
  const q = llano(L.qPais);
  const lista = q
    ? paises().filter((p) => p.llano.includes(q)).sort((a, b) => b.llano.startsWith(q) - a.llano.startsWith(q)).slice(0, MAX_PAISES)
    : [...new Set([L.pais, ...mios, ...FRECUENTES].filter(Boolean))].slice(0, MAX_PAISES).map((iso) => ({ iso, nombre: nombrePais(iso) }));
  return lista.length
    ? lista.map((p) => `<button class="chip acento${p.iso === L.pais ? ' on' : ''}" data-a="lugar-pais" data-v="${p.iso}" aria-pressed="${p.iso === L.pais}">${bandera(p.iso)} ${esc(p.nombre)}</button>`).join('')
    : `<span class="mut">${txt('Ningún país con ese nombre')}</span>`;
}

/** Las ciudades del país elegido que encajan con lo escrito. Se repinta sola al escribir. */
export function chipsCiudades(L) {
  const q = llano(L.ciudad);
  const conNombres = ciudadesDe(L.pais).map((c) => [c[0], nombresCiudad(c)]);
  const todas = conNombres.map(([c]) => c);
  const primeras = PRIMERAS[L.pais] ?? [];
  const exacta = q ? conNombres.find(([, ns]) => ns.includes(q))?.[0] : undefined;
  // Con una ciudad ya elegida se enseña la lista entera, con ella marcada; si no, lo que encaja con lo escrito.
  // La elegida va la primera, para que se vea marcada sin tener que deslizar.
  const lista = (q && !exacta ? conNombres.filter(([, ns]) => ns.some((n) => n.includes(q))).map(([c]) => c) : [...new Set([exacta, ...primeras.filter((c) => todas.includes(c)), ...todas].filter(Boolean))]).slice(0, MAX_CIUDADES);
  if (lista.length) return lista.map((c) => `<button class="chip acento${c === exacta ? ' on' : ''}" data-a="lugar-ciudad" data-v="${esc(c)}" aria-pressed="${c === exacta}">${esc(c)}</button>`).join('');
  if (!hayCiudades()) return `<span class="mut">${txt('Cargando ciudades…')}</span>`;
  return `<span class="mut">${q ? txt('No está en la lista: se guarda tal como la escribes') : txt('Escribe la ciudad')}</span>`;
}

/** Lo que va debajo del buscador de países: los países y, con uno elegido, la ciudad. Se repinta al escribir un país. */
export function restoLugar(L, mios = []) {
  return `<div class="carril" id="lg-paises">${chipsPaises(L, mios)}</div>
    ${L.pais ? `<input class="inp" id="lg-ciudad" autocorrect="off" spellcheck="false" aria-label="${txt('Ciudad')}" placeholder="${L.obliga ? txt('Ciudad') : txt('Ciudad (opcional)')}" maxlength="40" autocomplete="off" value="${esc(L.ciudad)}">
    <div class="carril" id="lg-ciudades">${chipsCiudades(L)}</div>` : ''}`;
}

const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);

/** El buscador de países y, con uno elegido, la ciudad. */
export const editaLugar = (L, mios = []) => `<input class="inp" id="lg-pais" autocorrect="off" spellcheck="false" aria-label="${txt('País')}" placeholder="${txt('Busca un país')}" maxlength="40" autocomplete="off" value="${esc(L.pais ? nombrePais(L.pais) : L.qPais)}">
    <div class="col" id="lg-resto">${restoLugar(L, mios)}</div>`;

/**
 * @typedef {{ destinos: string[], donde: boolean, qPais: string, delNombre?: boolean }} Destinos
 *   `destinos`: los países elegidos; `donde`: el buscador está desplegado; `qPais`: lo escrito en él; `delNombre`: salieron del nombre del Triki
 */

/** Los destinos en una línea: hasta dos, con su nombre; más, sus banderas y cuántos son. */
export const textoDestinos = (ds) => (ds.length > 2
  ? `${ds.slice(0, 5).map(bandera).join(' ')} ${txt('{n} destinos', { n: ds.length })}`
  : ds.map((d) => `${bandera(d)} ${esc(nombrePais(d))}`).join(' · '));

/**
 * Los países que se pueden marcar: lo buscado o, sin buscar, los elegidos, los que ya tienen Trikis y los frecuentes.
 * Marcar uno no mueve los demás de sitio. Se repinta sola al escribir.
 */
export function chipsDestinos(L, mios = []) {
  const q = llano(L.qPais);
  const base = [...new Set([...mios, ...FRECUENTES])].slice(0, MAX_PAISES);
  const lista = q
    ? paises().filter((p) => p.llano.includes(q)).sort((a, b) => b.llano.startsWith(q) - a.llano.startsWith(q)).slice(0, MAX_PAISES)
    : [...L.destinos.filter((d) => !base.includes(d)), ...base].map((iso) => ({ iso, nombre: nombrePais(iso) }));
  return lista.length
    ? lista.map((p) => `<button class="chip acento${L.destinos.includes(p.iso) ? ' on' : ''}" data-a="destino" data-v="${p.iso}" aria-pressed="${L.destinos.includes(p.iso)}">${bandera(p.iso)} ${esc(p.nombre)}</button>`).join('')
    : `<span class="mut">${txt('Ningún país con ese nombre')}</span>`;
}

/** El buscador de destinos: se marcan los países que hagan falta. `obliga`: hace falta al menos uno (al crear un viaje). */
export const editaDestinos = (L, mios = [], obliga = false) => `<input class="inp" id="dt-q" autocorrect="off" spellcheck="false" aria-label="${txt('Buscar un país')}" placeholder="${txt('Busca un país')}" maxlength="40" autocomplete="off" value="${esc(L.qPais)}">
    <div class="wrap destinos" id="dt-paises">${chipsDestinos(L, mios)}</div>
    <p class="mut peq ng-nota">${obliga ? txt('Puedes elegir varios.') : txt('Puedes elegir varios. Sin destinos también vale.')}</p>`;

/**
 * El bloque «Destinos» al cambiar un viaje. Recogido es una sola fila; desplegado, el buscador de países.
 * @param {Destinos} L
 * @param {string[]} mios países en los que ya tengo Trikis, para ofrecerlos primero
 */
export function selectorDestinos(L, mios = []) {
  return `<div class="col"><div class="sec">${txt('Destinos')} <span class="opc">${txt('Opcional')}</span></div>
    <button class="inp donde${L.destinos.length ? '' : ' vacio'}" data-a="destinos-abrir" aria-expanded="${!!L.donde}">${L.destinos.length ? textoDestinos(L.destinos) : txt('Los países del viaje')}</button>
    ${L.donde ? editaDestinos(L, mios) : ''}</div>`;
}

/**
 * Moneda del grupo (SPEC 3.25), bajo los destinos: «Moneda: euro (€)»; al tocarla, la lista con buscador.
 * `L.moneda` la elegida; `L.monAbierta` la lista abierta; `L.qMonG` lo buscado; `L.monFija` el grupo ya tiene gastos, o alguno fijo en marcha.
 */
export function selectorMoneda(L) {
  const m = L.moneda ?? 'EUR';
  if (L.monFija) return `<p class="mut peq">${txt('Moneda: {nombre}. La moneda no se cambia con gastos apuntados o fijos.', { nombre: esc(etiquetaMoneda(m)) })}</p>`;
  const boton = `<button class="enlace peq" data-a="moneda-abrir" aria-expanded="${!!L.monAbierta}">${txt('Moneda: {nombre}', { nombre: esc(etiquetaMoneda(m)) })}</button>`;
  if (!L.monAbierta) return boton;
  return `${boton}${editaMoneda(L)}`;
}

/** El buscador de monedas y su lista. */
export const editaMoneda = (L) => `<div class="col monedas"><input class="inp" id="gm-q" autocorrect="off" spellcheck="false" type="search" autocomplete="off" placeholder="${txt('Buscar moneda')}" aria-label="${txt('Buscar moneda')}" value="${esc(L.qMonG ?? '')}">
    <div class="chips-mon" id="gm-lista">${chipsMonedaGrupo(L)}</div></div>`;

/**
 * Destinos y moneda de «Nuevo grupo» (SPEC 3.16 y 3.37): dos chips que se despliegan debajo, de uno en uno.
 * Solo el viaje tiene destinos, y al menos uno: en un plan o en casa queda la moneda.
 */
export function chipsDestinosMoneda(L, mios = []) {
  const viaje = L.tipo === 'viaje';
  const abre = viaje && L.donde;
  return `<div class="col ng-extra" id="ng-extra"><div class="wrap">
      ${viaje ? `<button class="chip t44${abre ? ' abierto' : ''}" data-a="destinos-abrir" aria-expanded="${!!abre}">${L.destinos.length ? textoDestinos(L.destinos) : txt('{lugar}Añadir destinos', { lugar: icono(I.lugar) })}</button>` : ''}
      <button class="chip t44${L.monAbierta ? ' abierto' : ''}" data-a="moneda-abrir" aria-label="${txt('Moneda: {nombre}', { nombre: esc(etiquetaMoneda(L.moneda ?? 'EUR')) })}" aria-expanded="${!!L.monAbierta}">${icono(I.moneda)}${esc(mayuscula(etiquetaMoneda(L.moneda ?? 'EUR')))}</button></div>
    ${viaje && L.delNombre && L.destinos.length && !abre ? `<p class="mut peq ng-nota">${txt('Destinos sacados del nombre. Toca para cambiarlos.')}</p>` : ''}
    ${viaje && L.falta === 'destinos' ? `<p class="ng-error" role="alert">${txt('Elige al menos un destino')}</p>` : ''}
    ${abre ? editaDestinos(L, mios, true) : ''}${L.monAbierta ? editaMoneda(L) : ''}</div>`;
}

/** Las monedas que salen con lo buscado, la elegida primero. */
export function chipsMonedaGrupo(L) {
  const m = L.moneda ?? 'EUR';
  const lista = buscaMonedas(L.qMonG);
  const orden = [...new Set([m, ...lista])].filter((x) => lista.includes(x));
  return orden.map((x) => `<button class="chip t44${x === m ? ' on' : ''}" data-a="moneda-es" data-v="${x}" aria-pressed="${x === m}"><b>${x}</b>&nbsp;${esc(nombreMoneda(x))}</button>`).join('')
    || `<p class="mut peq">${txt('No está entre las monedas del BCE.')}</p>`;
}
