// Lugares de los grupos (SPEC 3.21): países, banderas, ciudades y el dibujo del mundo.
// Sin servicios externos: los nombres de país los da el navegador y el resto son ficheros propios de web/vendor,
// que solo se cargan cuando hacen falta (el mundo pesa unos 350 KB).

import { idioma } from './idioma.js?v=0.9.44';

/** Códigos de los países que tiene el dibujo del mundo. */
export const ISOS = 'AD AE AF AG AI AL AM AO AR AS AT AU AW AX AZ BA BB BD BE BF BG BH BI BJ BL BM BN BO BR BS BT BW BY BZ CA CD CF CG CH CI CK CL CM CN CO CR CU CV CW CY CZ DE DJ DK DM DO DZ EC EE EG EH ER ES ET FI FJ FK FM FO FR GA GB GD GE GG GH GL GM GN GQ GR GS GT GU GW GY HK HM HN HR HT HU ID IE IL IM IN IO IQ IR IS IT JE JM JO JP KE KG KH KI KM KN KP KR KW KY KZ LA LB LC LI LK LR LS LT LU LV LY MA MC MD ME MF MG MH MK ML MM MN MO MP MR MS MT MU MV MW MX MY MZ NA NC NE NF NG NI NL NO NP NR NU NZ OM PA PE PF PG PH PK PL PM PN PR PS PT PW PY QA RO RS RU RW SA SB SC SD SE SG SH SI SK SL SM SN SO SR SS ST SV SX SY SZ TC TD TF TG TH TJ TL TM TN TO TR TT TV TW TZ UA UG US UY UZ VA VC VE VG VI VN VU WF WS XK YE ZA ZM ZW'.split(' ');

const nombres = new Intl.DisplayNames([idioma()], { type: 'region' });
/** Nombre del país en el idioma de la app. */
export const nombrePais = (iso) => {
  try {
    return nombres.of(iso) ?? iso;
  } catch {
    return iso;
  }
};
/** La bandera sale sola del código del país: no hay que elegirla. */
export const bandera = (iso) => (/^[A-Z]{2}$/.test(iso ?? '') ? String.fromCodePoint(...[...iso].map((l) => 0x1f1a5 + l.charCodeAt(0))) : '');
/** Sin tildes ni mayúsculas, para buscar. */
export const llano = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim();
/** «Lisboa, Portugal» o «Portugal». */
export const textoLugar = (lugar) => (lugar?.pais ? [lugar.ciudad, nombrePais(lugar.pais)].filter(Boolean).join(', ') : '');

let lista = null;
/** Todos los países, por orden alfabético en español. */
export const paises = () => (lista ??= ISOS.map((iso) => ({ iso, nombre: nombrePais(iso), llano: llano(nombrePais(iso)) })).sort((a, b) => a.nombre.localeCompare(b.nombre, idioma())));

// Los ficheros grandes llevan la misma versión que este módulo, para no mezclar copias viejas y nuevas.
const version = new URL(import.meta.url).search;
let mundo = null;
let ciudades = null;
let pideMundo = null;
let pideCiudades = null;
/** Carga el dibujo del mundo: { ISO: [trazo, x0, y0, x1, y1] }. */
export const cargaMundo = () => (pideMundo ??= import(`../../vendor/mundo.js${version}`).then((m) => (mundo = m.PAISES), (e) => ((pideMundo = null), Promise.reject(e))));
/** Carga las ciudades: { ISO: [[nombre, x, y, otrosNombres?], ...] }. */
export const cargaCiudades = () => (pideCiudades ??= import(`../../vendor/ciudades.js${version}`).then((m) => (ciudades = m.CIUDADES), (e) => ((pideCiudades = null), Promise.reject(e))));
/** El mundo, si ya está cargado. */
export const elMundo = () => mundo;
/** ¿Están ya las ciudades? */
export const hayCiudades = () => !!ciudades;
/** Ciudades de un país (vacío si aún no se han cargado o no hay). */
export const ciudadesDe = (iso) => ciudades?.[iso] ?? [];
/** Todos los nombres de una ciudad de la lista, sin tildes ni mayúsculas: el que se enseña y los otros con los que se busca (Cuzco y Cusco). */
export const nombresCiudad = (c) => [c[0], ...(c[3] ?? [])].map(llano);
/** Posición de una ciudad en el dibujo, por cualquiera de sus nombres, o undefined si se escribió a mano y no está en la lista. */
export const posCiudad = (iso, ciudad) => {
  const q = llano(ciudad);
  return ciudadesDe(iso).find((c) => nombresCiudad(c).includes(q));
};

/** Otros nombres con los que la gente escribe un país en el nombre de un viaje. */
const ALIAS = [['Holanda', 'NL'], ['Inglaterra', 'GB'], ['Escocia', 'GB'], ['Gales', 'GB'], ['EEUU', 'US'], ['USA', 'US'], ['Emiratos', 'AE'], ['Holland', 'NL'], ['England', 'GB'], ['Scotland', 'GB'], ['Wales', 'GB']];
/**
 * Los países y, si ya han llegado, las ciudades de la lista, para sacar los destinos del nombre de un viaje (SPEC 3.37).
 * @returns {[nombre: string, pais: string, ciudad?: boolean][]}
 */
export const lugaresDelMundo = () => [...paises().map((p) => [p.nombre, p.iso]), ...ALIAS, ...Object.entries(ciudades ?? {}).flatMap(([iso, cs]) => cs.flatMap((c) => [c[0], ...(c[3] ?? [])].map((n) => [n, iso, true])))];
