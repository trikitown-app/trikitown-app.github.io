// De dónde saca el mapa lo que enseña (SPEC 3.43): mis viajes llevados al mapa, los recuerdos y, si se está viendo, el ejemplo.
// Los tres salen con la misma forma (`atlas`, en domain/mapa.js), así que el mapa no sabe de cuál viene cada cosa.
import { miMoneda } from '../ajustes/ajustes.js?v=0.9.41';
import * as A from '../../lib/almacen.js?v=0.9.41';
import { formato, formatoCorto } from '../../domain/dinero.js?v=0.9.41';
import { atlas, porPais, sitiosDelRecuerdo } from '../../domain/mapa.js?v=0.9.41';
import { cifrasParadas, sitiosDelViaje, tramos, clave } from '../../domain/viaje.js?v=0.9.41';
import { partesDe } from '../../domain/saldos.js?v=0.9.41';
import { cambioEntre } from '../../domain/monedas.js?v=0.9.41';
import { guardados } from '../../lib/cambio.js?v=0.9.41';
import { catInfo } from '../../lib/categorias.js?v=0.9.41';

export const recuerdo = (id) => (id.startsWith('r:') ? A.recuerdos().find((r) => r.id === id.slice(2)) ?? null : null);
const mios = () => A.grupos().filter((g) => g.yo && !A.esEjemplo(g) && A.miMapa(g));
const miParte = (g, k) => (x) => partesDe(x, k.orden)[g.yo] ?? 0;

/** Lo mío en cada viaje y país, y el camino por sus ciudades. En «tu moneda» (`mio`) y en la del viaje (`suyo`). */
function reunidos() {
  const tabla = guardados()?.tabla, sitios = [], caminos = [], sinCambio = [];
  const anade = (id, x, ss, ps) => {
    if (!x) sinCambio.push(id);
    sitios.push(...ss.map((s) => ({ ...s, id, suyo: s.mio, mio: Math.round(s.mio * x) })));
    caminos.push(...tramos(ps.map((p) => ({ ...p, mio: p.suyo === null || !x ? null : Math.round(p.suyo * x) }))).map((paradas) => ({ id, paradas })));
  };
  for (const g of mios()) {
    const k = A.cuentas(g), cuanto = miParte(g, k), orden = A.miMapa(g);
    anade(g.id, cambioEntre(A.monedaDe(g), miMoneda(), tabla), sitiosDelViaje(g.id, orden, k.vivos, cuanto, A.destinosDe(g)),
      cifrasParadas(orden, k.vivos, cuanto).map((p) => ({ ...p, suyo: p.gastos ? p.total : null })));
  }
  // Los recuerdos (Trikis eliminados solo de la lista, SPEC 3.22) cuentan igual; su id lleva «r:» delante. Los más antiguos no guardaban su moneda.
  const vivos = new Set(mios().map((g) => g.id));
  for (const r of A.recuerdos()) {
    if (vivos.has(r.id)) continue;
    anade(`r:${r.id}`, r.moneda ? cambioEntre(r.moneda, miMoneda(), tabla) : 1, sitiosDelRecuerdo(r), (r.paradas ?? []).map((p) => ({ ...p, suyo: p.mio ?? null })));
  }
  return { ...atlas(sitios, caminos), sinCambio, sinLugar: porPais(sitios).sinLugar };
}

// El ejemplo pesa y casi nadie lo abre dos veces: sus datos se descargan al pedirlo, con la misma versión que este módulo.
const version = new URL(import.meta.url).search;
let modulo = null;
/** Trae los datos del mapa de ejemplo. Falla si no hay conexión la primera vez. */
export const cargaEjemplo = async () => void (modulo ??= await import(`./mapa-ejemplo.js${version}`));
let delEjemplo = null;
/** El mapa de ejemplo (SPEC 3.38). Está escrito del viaje más antiguo al más reciente; aquí, como los míos, el último va primero. */
function ejemplo() {
  if (!delEjemplo) {
    const e = modulo.mapaDeEjemplo(), orden = [...e.viajes.keys()].reverse(), puesto = (x) => orden.indexOf(x.id);
    delEjemplo = { ...atlas([...e.sitios].sort((a, b) => puesto(a) - puesto(b)), e.caminos), fichas: e.viajes, sinCambio: [], sinLugar: [] };
  }
  return delEjemplo;
}

export const estado = { ejemplo: false };
/** Todo lo que hay en el mapa que se está viendo. */
export const datos = () => (estado.ejemplo ? ejemplo() : reunidos());
/** Países en los que ya tengo Trikis: los míos de verdad, también con el ejemplo a la vista (SPEC 3.38). */
export const misPaises = () => reunidos().paises.map((p) => p.iso);

/** El viaje (Triki, recuerdo o ejemplo) con su nombre e icono. */
export const elViaje = (id) => (estado.ejemplo ? ejemplo().fichas.get(id) : A.grupo(id) ?? recuerdo(id));
/** Su puesto en la lista de Trikis, que da el color de su recuadro. */
export const puestoDe = (id) => Math.max(0, estado.ejemplo ? [...ejemplo().viajes.keys()].indexOf(id) : A.grupos().findIndex((g) => g.id === id));
const monedaSuya = (id) => (estado.ejemplo ? miMoneda() : A.grupo(id) ? A.monedaDe(A.grupo(id)) : recuerdo(id)?.moneda ?? miMoneda());
export const enOtraMoneda = (id) => monedaSuya(id) !== miMoneda();

/** Una cifra en «tu moneda». Si no hay cambio guardado, en la del viaje: nunca «0 €» en un sitio donde sí gastaste. */
export function cifra({ mio, suyo }, id, corta = false) {
  const f = corta ? formatoCorto : formato;
  if (mio === null && suyo === null) return '';
  return !mio && suyo ? f(suyo, monedaSuya(id)) : f(mio ?? 0, miMoneda());
}
/** La de un país con varios viajes. Si ninguno se puede pasar a «tu moneda», una raya: «0 €» diría que no gastaste nada. */
export const cifraDePais = (v, corta = false) => (!v.total && v.partes.some((e) => e.suyo) ? '—' : cifra({ mio: v.total, suyo: null }, null, corta));
/** La misma en la moneda del viaje, para enseñarla al lado: «32.000 ¥». */
export const cifraSuya = ({ suyo }, id) => formato(suyo ?? 0, monedaSuya(id));

/**
 * En qué se fue el dinero: lo mío por categorías, en la moneda del viaje. `ciudad` null: lo del país sin ciudad; `pais` null: lo que no es de ningún país.
 * @returns {{ n: string, c: string, d: string, veces: number, importe: number }[]|null} null si no se sabe (un Triki ya eliminado)
 */
export function desglose(id, pais, ciudad, total) {
  if (estado.ejemplo) return porCategoria(modulo.gastosDeEjemplo(id, pais, ciudad, total), null);
  const g = A.grupo(id);
  if (!g) return null;
  const k = A.cuentas(g), cuanto = miParte(g, k), orden = A.miMapa(g) ?? [], enCamino = new Set(orden.map(clave)), suyos = [];
  const paises = new Set([...orden.map((p) => p.pais), ...A.destinosDe(g)]), unico = paises.size === 1;
  for (const x of k.vivos) {
    const l = x.lugar?.pais && String(x.lugar.ciudad ?? '').trim() ? x.lugar : null;
    const suyo = l && paises.has(l.pais) ? l.pais : unico ? [...paises][0] : null; // en un viaje de un país, lo que no dice dónde también es de él
    const deCiudad = l && enCamino.has(clave(l));
    if (ciudad ? !l || clave(l) !== clave({ pais, ciudad }) : pais ? suyo !== pais || deCiudad : suyo !== null) continue;
    const importe = cuanto(x);
    if (!importe) continue;
    suyos.push({ cat: A.catDe(x), concepto: x.concepto, fecha: x.fecha, importe });
  }
  return porCategoria(suyos, g);
}
/** Los gastos de un sitio, repartidos por categoría: la que más suma, primero, y dentro de cada una, por fecha. */
function porCategoria(gastos, g) {
  const por = new Map();
  for (const x of gastos) {
    const y = por.get(x.cat) ?? { id: x.cat, ...catInfo(g, x.cat), importe: 0, gastos: [] };
    y.importe += x.importe;
    y.gastos.push(x);
    por.set(x.cat, y);
  }
  for (const y of por.values()) y.gastos.sort((a, b) => (a.fecha ?? '').localeCompare(b.fecha ?? ''));
  return [...por.values()].sort((a, b) => b.importe - a.importe);
}
export const enSuMoneda = (centimos, id) => formato(centimos, monedaSuya(id));

/** Una marca corta que cambia si cambia algo de lo que se ve: con ella, Inicio sabe si tiene que volver a pintar el mapa. */
export function firma(d) {
  const t = JSON.stringify([estado.ejemplo, miMoneda(), d.estancias, [...d.viajes.values()], [...d.viajes.keys()].map((id) => [elViaje(id)?.nombre, elViaje(id)?.icono])]);
  let h = 5381;
  for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0;
  return h.toString(36);
}
