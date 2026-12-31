// La ciudad de cada gasto de un viaje (SPEC 3.35): la que ve el móvil al guardar, o la de los demás gastos de ese día. Cálculo puro.
import { clave } from './viaje.js?v=0.9.58';

/**
 * @typedef {{ pais: string, ciudad: string }} Lugar
 * @typedef {{ id: string, fecha: string, creado?: string, lugar?: Lugar|null, ciudadPor?: 'mano'|'fuera' }} Gasto
 */

/** Más lejos que esto de cualquier ciudad de la lista no se apunta ninguna. */
export const MAX_KM = 150;
const RADIO = 6371;
const rad = (g) => (g * Math.PI) / 180;

/** El punto (x, y) del dibujo del mundo (Mercator, 1.000 de ancho, como vendor/ciudades.js) en grados. */
export const enGrados = (x, y) => ({ lon: (x / 1000) * 360 - 180, lat: ((2 * Math.atan(Math.exp(((500 - y) * 2 * Math.PI) / 1000)) - Math.PI / 2) * 180) / Math.PI });

/** Kilómetros entre dos puntos de la Tierra. */
export function km(a, b) {
  const h = Math.sin(rad(b.lat - a.lat) / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(rad(b.lon - a.lon) / 2) ** 2;
  return 2 * RADIO * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** ¿Es una posición de verdad? */
export const posicionValida = (p) => Number.isFinite(p?.lat) && Number.isFinite(p?.lon) && Math.abs(p.lat) <= 90 && Math.abs(p.lon) <= 180;

/**
 * La ciudad de la lista más cercana a donde está el móvil, si es de uno de los países del viaje. Se busca en todo el mundo:
 * con el móvil en Madrid o en una escala, la más cercana es de otro país y no se apunta nada.
 * @param {{ lat: number, lon: number }} pos
 * @param {Record<string, [nombre: string, x: number, y: number, otros?: string[]][]>} ciudades las de vendor/ciudades.js
 * @param {string[]} destinos los países del viaje
 * @returns {Lugar|null}
 */
export function ciudadCerca(pos, ciudades, destinos) {
  if (!posicionValida(pos)) return null;
  let mejor = null;
  let menos = MAX_KM;
  for (const [pais, lista] of Object.entries(ciudades)) {
    for (const [ciudad, x, y] of lista) {
      const d = km(pos, enGrados(x, y));
      if (d <= menos) [menos, mejor] = [d, { pais, ciudad }];
    }
  }
  return mejor && destinos.includes(mejor.pais) ? mejor : null;
}

const tiene = (x) => !!(x.lugar?.pais && String(x.lugar.ciudad ?? '').trim());
const compara = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
const enOrden = (gastos) => gastos.filter(tiene).sort((a, b) => compara(a.fecha, b.fecha) || compara(a.creado ?? '', b.creado ?? ''));

/** La única ciudad de cada día, o null en los días con dos o más. Los días sin ninguna no están. */
function porDia(gastos) {
  /** @type {Map<string, Lugar|null>} */
  const dias = new Map();
  for (const x of gastos) {
    if (!tiene(x)) continue;
    const ya = dias.get(x.fecha);
    if (ya === undefined) dias.set(x.fecha, x.lugar);
    else if (ya && clave(ya) !== clave(x.lugar)) dias.set(x.fecha, null);
  }
  return dias;
}

/**
 * Los gastos de un viaje con la ciudad que les toca: quien no la tiene cuenta en la de los demás gastos de su día, si ese día
 * todos están en la misma. No vale si el móvil miró y estaba fuera del viaje, ni si alguien la quitó a mano (`ciudadPor`).
 * No cambia los gastos: los que reciben ciudad son copias con `porDia: true`.
 * @template {Gasto} G
 * @param {G[]} gastos
 * @returns {(G & { porDia?: true })[]}
 */
export function conCiudadDelDia(gastos) {
  const dias = porDia(gastos);
  if (!dias.size) return gastos;
  return gastos.map((x) => {
    const lugar = !tiene(x) && !x.ciudadPor && dias.get(x.fecha);
    return lugar ? { ...x, lugar, porDia: true } : x;
  });
}

/**
 * Las ciudades de cada día de la rueda (SPEC 3.35): las de los gastos de ese día, en el orden en que se estuvo, o, si no hay
 * ninguna, la del día anterior y el siguiente con ciudad cuando coinciden. Vacía si no se sabe.
 * `por`: de dónde sale: 'dia' (la única de ese día), 'varias' (una de las de ese día) o 'vecinos'.
 * @param {string[]} dias
 * @param {Gasto[]} gastos
 * @returns {{ lugar: Lugar, por: 'dia'|'varias'|'vecinos' }[][]} una lista por día
 */
export function ciudadesDeDias(dias, gastos) {
  const orden = enOrden(gastos);
  /** @type {Map<string, Map<string, Lugar>>} */
  const por = new Map();
  for (const x of orden) {
    if (!por.has(x.fecha)) por.set(x.fecha, new Map());
    const dia = por.get(x.fecha), k = clave(x.lugar);
    if (!dia.has(k)) dia.set(k, x.lugar);
  }
  return dias.map((d) => {
    const suyas = [...(por.get(d)?.values() ?? [])];
    if (suyas.length) return suyas.map((lugar) => ({ lugar, por: suyas.length > 1 ? 'varias' : 'dia' }));
    const i = orden.findIndex((x) => x.fecha > d);
    const antes = orden[i - 1]?.lugar, despues = orden[i]?.lugar;
    return antes && despues && clave(antes) === clave(despues) ? [{ lugar: antes, por: 'vecinos' }] : [];
  });
}

/**
 * Las ciudades del viaje, una vez cada una, por lo cerca que queda de una fecha el día en que se estuvo: con el mismo hueco, antes la de antes.
 * @param {string} fecha
 * @param {Gasto[]} gastos
 * @returns {Lugar[]}
 */
export function ciudadesPorFecha(fecha, gastos) {
  const t = Date.parse(fecha);
  /** @type {Map<string, { lugar: Lugar, hueco: number }>} */
  const por = new Map();
  for (const x of enOrden(gastos)) {
    const d = Date.parse(x.fecha) - t, hueco = Math.abs(d) + (d > 0 ? 0.5 : 0), k = clave(x.lugar);
    if (!por.has(k) || hueco < por.get(k).hueco) por.set(k, { lugar: x.lugar, hueco });
  }
  return [...por.values()].sort((a, b) => a.hueco - b.hueco).map((x) => ({ pais: x.lugar.pais, ciudad: x.lugar.ciudad }));
}

/** Cuántos días hacia atrás deja elegir la rueda de la fecha (SPEC 3.3). */
export const DIAS_RUEDA = 60;
const UN_DIA = 864e5;
const enIso = (ms) => new Date(ms).toISOString().slice(0, 10);

/**
 * Los días de la rueda, del más antiguo al más reciente: hasta hoy y 60 días antes. Al editar un gasto viejo empieza 60 días antes de él;
 * si su fecha es posterior a hoy (se apuntó en otro huso), llega hasta ella.
 * @param {string} hoy
 * @param {string} [fecha] la que tiene el gasto
 * @returns {string[]}
 */
export function diasRueda(hoy, fecha = hoy) {
  const h = Date.parse(hoy), f = Date.parse(fecha), hasta = Math.max(h, f), desde = Math.min(h, f) - DIAS_RUEDA * UN_DIA;
  return Array.from({ length: Math.round((hasta - desde) / UN_DIA) + 1 }, (_, i) => enIso(desde + i * UN_DIA));
}
