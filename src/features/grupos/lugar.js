// «¿Dónde?» (SPEC 3.21): país con buscador y ciudad del país elegido, al crear un grupo o al cambiarlo.
import { esc, icono, I } from '../../ui/html.js?v=0.9.16';
import { etiquetaMoneda, buscaMonedas, nombreMoneda } from '../../domain/monedas.js?v=0.9.16';
import { paises, nombrePais, bandera, llano, ciudadesDe, hayCiudades, textoLugar } from '../../lib/lugares.js?v=0.9.16';
import { txt } from '../../lib/idioma.js?v=0.9.16';

/** Países que se ofrecen antes de escribir nada, detrás de los que ya tienen Trikis. */
const FRECUENTES = ['ES', 'PT', 'FR', 'IT', 'GB', 'MA', 'GR', 'DE', 'NL', 'US'];
/** En España la lista es larga: primero las más habituales. */
const PRIMERAS = { ES: [txt('Madrid'), txt('Barcelona'), txt('Valencia'), txt('Sevilla'), txt('Málaga'), txt('Bilbao'), txt('Zaragoza'), txt('Granada'), txt('Palma'), txt('San Sebastián'), txt('Ibiza'), txt('Santiago de Compostela')] };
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
  const todas = ciudadesDe(L.pais).map((c) => c[0]);
  const primeras = PRIMERAS[L.pais] ?? [];
  const exacta = todas.find((c) => llano(c) === q);
  // Con una ciudad ya elegida se enseña la lista entera, con ella marcada; si no, lo que encaja con lo escrito.
  // La elegida va la primera, para que se vea marcada sin tener que deslizar.
  const lista = (q && !exacta ? todas.filter((c) => llano(c).includes(q)) : [...new Set([exacta, ...primeras.filter((c) => todas.includes(c)), ...todas].filter(Boolean))]).slice(0, MAX_CIUDADES);
  if (lista.length) return lista.map((c) => `<button class="chip acento${c === exacta ? ' on' : ''}" data-a="lugar-ciudad" data-v="${esc(c)}" aria-pressed="${c === exacta}">${esc(c)}</button>`).join('');
  if (!hayCiudades()) return `<span class="mut">${txt('Cargando ciudades…')}</span>`;
  return `<span class="mut">${q ? txt('No está en la lista: se guarda tal como la escribes') : txt('Escribe la ciudad')}</span>`;
}

/** Lo que va debajo del buscador de países: los países y, con uno elegido, la ciudad. Se repinta al escribir un país. */
export function restoLugar(L, mios = []) {
  return `<div class="carril" id="lg-paises">${chipsPaises(L, mios)}</div>
    ${L.pais ? `<input class="inp" id="lg-ciudad" aria-label="${txt('Ciudad')}" placeholder="${txt('Ciudad (opcional)')}" maxlength="40" autocomplete="off" value="${esc(L.ciudad)}">
    <div class="carril" id="lg-ciudades">${chipsCiudades(L)}</div>` : ''}`;
}

const mayuscula = (t) => t[0].toUpperCase() + t.slice(1);

/** El buscador de países y, con uno elegido, la ciudad. */
export const editaLugar = (L, mios = []) => `<input class="inp" id="lg-pais" aria-label="${txt('País')}" placeholder="${txt('Busca un país')}" maxlength="40" autocomplete="off" value="${esc(L.pais ? nombrePais(L.pais) : L.qPais)}">
    <div class="col" id="lg-resto">${restoLugar(L, mios)}</div>`;

/**
 * El bloque «¿Dónde?». Recogido es una sola fila; desplegado, el buscador de países y la ciudad.
 * @param {Donde} L
 * @param {string[]} mios países en los que ya tengo Trikis, para ofrecerlos primero
 */
export function selectorLugar(L, mios = []) {
  const titulo = `<div class="sec">${txt('¿Dónde?')} <span class="opc">${txt('Opcional')}</span></div>`;
  if (!L.donde) {
    const texto = textoLugar(L);
    return `<div class="col">${titulo}
      <div class="fila junta"><button class="inp donde${texto ? '' : ' vacio'}" data-a="lugar-abrir">${texto ? `${bandera(L.pais)} ${esc(texto)}` : txt('País y ciudad, para verlo en el mapa')}</button>
      ${texto ? `<button class="round" data-a="lugar-quitar" aria-label="${txt('Quitar el lugar')}">${icono(I.quitar)}</button>` : ''}</div></div>`;
  }
  return `<div class="col">${titulo}
    ${editaLugar(L, mios)}</div>`;
}

/**
 * Moneda del grupo (SPEC 3.25), bajo «¿Dónde?»: «Moneda: euro (€)»; al tocarla, la lista con buscador.
 * `L.moneda` la elegida; `L.monAbierta` la lista abierta; `L.qMonG` lo buscado; `L.monFija` el grupo ya tiene gastos.
 */
export function selectorMoneda(L) {
  const m = L.moneda ?? 'EUR';
  if (L.monFija) return `<p class="mut peq">${txt('Moneda: {nombre}. La moneda no se cambia con gastos apuntados.', { nombre: esc(etiquetaMoneda(m)) })}</p>`;
  const boton = `<button class="enlace peq" data-a="moneda-abrir" aria-expanded="${!!L.monAbierta}">${txt('Moneda: {nombre}', { nombre: esc(etiquetaMoneda(m)) })}</button>`;
  if (!L.monAbierta) return boton;
  return `${boton}${editaMoneda(L)}`;
}

/** El buscador de monedas y su lista. */
export const editaMoneda = (L) => `<div class="col monedas"><input class="inp" id="gm-q" type="search" autocomplete="off" placeholder="${txt('Buscar moneda')}" aria-label="${txt('Buscar moneda')}" value="${esc(L.qMonG ?? '')}">
    <div class="chips-mon" id="gm-lista">${chipsMonedaGrupo(L)}</div></div>`;

/**
 * Lugar y moneda de «Nuevo grupo» (SPEC 3.16): dos chips que se despliegan debajo, de uno en uno.
 * En un grupo de casa no hay lugar.
 */
export function chipsLugarMoneda(L, mios = []) {
  const casa = L.tipo === 'casa';
  const lugar = textoLugar(L);
  const abre = !casa && L.donde;
  return `<div class="col ng-extra"><div class="wrap">
      ${casa ? '' : `<button class="chip t44${abre ? ' abierto' : ''}" data-a="lugar-abrir" aria-expanded="${!!abre}">${lugar ? `${bandera(L.pais)} ${esc(lugar)}` : txt('{lugar}Añadir lugar', { lugar: icono(I.lugar) })}</button>`}
      <button class="chip t44${L.monAbierta ? ' abierto' : ''}" data-a="moneda-abrir" aria-label="${txt('Moneda: {nombre}', { nombre: esc(etiquetaMoneda(L.moneda ?? 'EUR')) })}" aria-expanded="${!!L.monAbierta}">${icono(I.moneda)}${esc(mayuscula(etiquetaMoneda(L.moneda ?? 'EUR')))}</button></div>
    ${abre ? `${editaLugar(L, mios)}${L.pais ? `<button class="enlace" data-a="lugar-quitar">${txt('Quitar el lugar')}</button>` : ''}` : ''}${L.monAbierta ? editaMoneda(L) : ''}</div>`;
}

/** Las monedas que salen con lo buscado, la elegida primero. */
export function chipsMonedaGrupo(L) {
  const m = L.moneda ?? 'EUR';
  const lista = buscaMonedas(L.qMonG);
  const orden = [...new Set([m, ...lista])].filter((x) => lista.includes(x));
  return orden.map((x) => `<button class="chip t44${x === m ? ' on' : ''}" data-a="moneda-es" data-v="${x}" aria-pressed="${x === m}"><b>${x}</b>&nbsp;${esc(nombreMoneda(x))}</button>`).join('')
    || `<p class="mut peq">${txt('No está entre las monedas del BCE.')}</p>`;
}
