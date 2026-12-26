// Mapa de Trikis (SPEC 3.21): lo que lleva gastado quien mira, por país. Cálculo puro, en céntimos.

import { cifrasParadas, clave, destinosLimpios, paradasLimpias, sitiosDelViaje } from './viaje.js?v=0.9.47';

/**
 * @typedef {{ id: string, pais?: string|null, ciudad?: string|null, ciudades?: string[], mio: number }} Sitio un grupo en un país: dónde es y lo que llevo gastado yo en él.
 *   Un viaje por varios países (SPEC 3.36) da un sitio por país, con sus `ciudades`.
 * @param {Sitio[]} sitios mis grupos (sin los archivados)
 * @returns {{ total: number, paises: { iso: string, gastado: number, grupos: string[], ciudades: string[] }[], ciudades: number, sinLugar: string[], todo: { gastado: number, grupos: string[] } }}
 *   `total`: lo gastado en los grupos con lugar. `paises`: de más a menos gastado. `ciudades`: cuántas distintas.
 *   `sinLugar`: los grupos que no salen en el mapa.
 *   `todo`: «Todo el viaje» (SPEC 3.37), lo que en un viaje de varios países no es de ninguno (sitios sin país y con `todo`). Cuenta en el total.
 */
export function porPais(sitios) {
  const paises = new Map();
  const sinLugar = [];
  const todo = { gastado: 0, grupos: [] };
  let total = 0;
  let ciudades = 0;
  for (const s of sitios) {
    if (!s.pais) {
      if (!s.todo) sinLugar.push(s.id);
      else {
        todo.gastado += s.mio;
        total += s.mio;
        if (!todo.grupos.includes(s.id)) todo.grupos.push(s.id);
      }
      continue;
    }
    let p = paises.get(s.pais);
    if (!p) paises.set(s.pais, (p = { iso: s.pais, gastado: 0, grupos: [], ciudades: [] }));
    p.gastado += s.mio;
    if (!p.grupos.includes(s.id)) p.grupos.push(s.id);
    total += s.mio;
    for (const c of s.ciudades ?? [s.ciudad]) {
      const ciudad = (c ?? '').trim();
      if (ciudad && !p.ciudades.some((x) => x.toLowerCase() === ciudad.toLowerCase())) {
        p.ciudades.push(ciudad);
        ciudades++;
      }
    }
  }
  return { total, paises: [...paises.values()].sort((a, b) => b.gastado - a.gastado || a.iso.localeCompare(b.iso)), ciudades, sinLugar, todo };
}

/**
 * Las partes de un país (islas, exclaves) con la caja de cada una, sacadas de su dibujo:
 * cada parte empieza en «M x,y» y sigue con trazos relativos.
 * @param {string} d
 * @returns {{ x0: number, y0: number, x1: number, y1: number }[]}
 */
export function piezasDe(d) {
  const out = [];
  for (const t of String(d ?? '').split('M')) {
    const n = (t.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (n.length < 2) continue;
    let x = n[0], y = n[1];
    const c = { x0: x, y0: y, x1: x, y1: y };
    for (let i = 2; i + 1 < n.length; i += 2) {
      x += n[i]; y += n[i + 1];
      c.x0 = Math.min(c.x0, x); c.y0 = Math.min(c.y0, y); c.x1 = Math.max(c.x1, x); c.y1 = Math.max(c.y1, y);
    }
    out.push(c);
  }
  return out;
}

/**
 * La caja de las partes de un país donde caen estos puntos (SPEC 3.37): con paradas en Java y Bali se encuadran Java y Bali, no Borneo.
 * Cada punto cuenta en la parte cuya caja lo contiene (la más pequeña, si son varias) o, si cae fuera de todas
 * (una isla que el dibujo no trae), en la más cercana. Los puntos siempre quedan dentro. Sin puntos, null.
 * @param {{ x0: number, y0: number, x1: number, y1: number }[]} piezas
 * @param {[number, number][]} puntos
 */
export function cajaDePuntos(piezas, puntos) {
  const area = (p) => (p.x1 - p.x0) * (p.y1 - p.y0);
  let c = null;
  for (const [x, y] of puntos) {
    let mejor = null, lejos = Infinity;
    for (const p of piezas) {
      const d = Math.hypot(Math.max(p.x0 - x, 0, x - p.x1), Math.max(p.y0 - y, 0, y - p.y1));
      if (d < lejos || (d === lejos && area(p) < area(mejor))) { mejor = p; lejos = d; }
    }
    const b = mejor ?? { x0: x, y0: y, x1: x, y1: y };
    c = { x0: Math.min(c?.x0 ?? x, b.x0, x), y0: Math.min(c?.y0 ?? y, b.y0, y), x1: Math.max(c?.x1 ?? x, b.x1, x), y1: Math.max(c?.y1 ?? y, b.y1, y) };
  }
  return c;
}

/** Deja un lugar listo para guardar: país en dos letras mayúsculas y ciudad recortada; null si no hay país. */
export function lugarLimpio(lugar) {
  const pais = String(lugar?.pais ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(pais)) return null;
  const ciudad = String(lugar?.ciudad ?? '').trim().slice(0, 40);
  return ciudad ? { pais, ciudad } : { pais };
}

/** ¿Son el mismo lugar? */
export const mismoLugar = (a, b) => (a?.pais ?? null) === (b?.pais ?? null) && (a?.ciudad ?? null) === (b?.ciudad ?? null);

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const MONEDA = /^[A-Z]{3}$/;
const centimos = (v) => Number.isSafeInteger(v) && v >= 0;

/**
 * @typedef {{ pais: string, ciudad: string, desde?: string, hasta?: string, mio?: number }} ParadaRecuerdo `mio` y fechas, solo si hubo gastos allí
 * @typedef {{ id: string, nombre: string, icono?: string, pais: string, ciudad?: string, mio: number, moneda?: string,
 *   desde?: string, hasta?: string, paradas?: ParadaRecuerdo[], paises?: { pais: string, mio: number }[] }} Recuerdo
 *   `pais` y `ciudad` son la primera parada: es lo único que tenían los recuerdos antiguos y lo único que lee una app sin actualizar.
 */

/**
 * Recuerdo del mapa (SPEC 3.22): lo que queda de un grupo eliminado «solo de la lista».
 * Deja uno listo para guardar o enseñar, o null si no vale (sin país, nombre vacío, importe raro).
 * El camino, los países, las fechas y la moneda son opcionales: lo que no tiene forma se quita y el resto vale.
 * @param {string} id el id del grupo que fue
 * @param {any} d
 * @returns {Recuerdo|null}
 */
export function recuerdoLimpio(id, d) {
  const lugar = lugarLimpio(d);
  const nombre = String(d?.nombre ?? '').trim().slice(0, 60);
  if (typeof id !== 'string' || !id || id.length > 64 || !lugar || !nombre) return null;
  if (!centimos(d.mio)) return null;
  /** @type {Recuerdo} */
  const r = { id, nombre, ...lugar, mio: d.mio };
  if (typeof d.icono === 'string' && d.icono && d.icono.length <= 16) r.icono = d.icono;
  if (MONEDA.test(d.moneda ?? '')) r.moneda = d.moneda;
  if (FECHA.test(d.desde ?? '') && FECHA.test(d.hasta ?? '') && d.desde <= d.hasta) Object.assign(r, { desde: d.desde, hasta: d.hasta });
  const cifras = new Map((Array.isArray(d.paradas) ? d.paradas : []).filter((p) => p?.pais && p.ciudad).map((p) => [clave(lugarLimpio(p) ?? p), p]));
  const ps = paradasLimpias(d.paradas).map((p) => {
    const c = cifras.get(clave(p));
    return centimos(c?.mio) && FECHA.test(c.desde ?? '') && FECHA.test(c.hasta ?? '') ? { ...p, desde: c.desde, hasta: c.hasta, mio: c.mio } : p;
  });
  if (ps.length) r.paradas = ps;
  const gasto = new Map((Array.isArray(d.paises) ? d.paises : []).map((p) => [p?.pais, p?.mio]));
  const paises = destinosLimpios([...gasto.keys()]).filter((p) => centimos(gasto.get(p))).map((pais) => ({ pais, mio: gasto.get(pais) }));
  if (paises.length && paises.reduce((t, p) => t + p.mio, 0) <= d.mio) r.paises = paises;
  return r;
}

/**
 * El recuerdo de un viaje que está en mi mapa: su camino con fechas y lo mío en cada ciudad, sus países y cuándo fue.
 * @param {{ id: string, nombre: string, icono?: string, moneda: string, creado?: string }} g
 * @param {{ camino: { pais: string, ciudad: string }[], destinos: string[], gastos: any[], cuanto: (x: any) => number, mio: number }} v
 *   `camino`: las paradas de mi mapa; `gastos`: los vivos; `cuanto`: mi parte de cada uno; `mio`: mi parte del total
 * @returns {Recuerdo|null} null si no hay ningún país
 */
export function recuerdoDelViaje(g, { camino, destinos, gastos, cuanto, mio }) {
  const primera = camino[0] ?? (destinos[0] ? { pais: destinos[0] } : null);
  if (!primera) return null;
  const fechas = gastos.map((x) => x.fecha).filter(Boolean).sort();
  const dia = String(g.creado ?? '').slice(0, 10); // sin gastos, el día en que se creó
  return recuerdoLimpio(g.id, {
    nombre: g.nombre, icono: g.icono, ...primera, mio, moneda: g.moneda, desde: fechas[0] ?? dia, hasta: fechas.at(-1) ?? dia,
    paradas: cifrasParadas(camino, gastos, cuanto).map((p) => (p.gastos ? { pais: p.pais, ciudad: p.ciudad, desde: p.desde, hasta: p.hasta, mio: p.total } : { pais: p.pais, ciudad: p.ciudad })),
    paises: sitiosDelViaje(g.id, camino, gastos, cuanto, destinos).filter((s) => s.pais).map((s) => ({ pais: s.pais, mio: s.mio })),
  });
}

/** Lo que un recuerdo pone en cada país, con la misma forma que `sitiosDelViaje`. Uno antiguo, todo en su único país. */
export function sitiosDelRecuerdo(r) {
  if (!r.paises) return [{ id: r.id, pais: r.pais, ciudades: r.ciudad ? [r.ciudad] : [], mio: r.mio }];
  const sitios = r.paises.map((p) => ({ id: r.id, pais: p.pais, ciudades: (r.paradas ?? []).filter((x) => x.pais === p.pais).map((x) => x.ciudad), mio: p.mio }));
  const resto = r.mio - r.paises.reduce((t, p) => t + p.mio, 0);
  return resto > 0 ? [...sitios, { id: r.id, pais: null, ciudades: [], mio: resto, todo: true }] : sitios;
}

/** Lo de antes de guardar el camino: por si el servidor aún no admite un recuerdo más grande. */
export const recuerdoCorto = ({ paradas, paises, ...r }) => r;

// ---------- Países y viajes en el mismo mapa (SPEC 3.43) ----------

/**
 * Una estancia es un país dentro de un viaje: «Kenia, en la luna de miel». Es la pieza que comparten las dos formas de mirar el mapa:
 * un país es la suma de sus estancias (una por viaje) y un viaje es la suma de las suyas (una por país) más lo que no es de ningún país.
 * @typedef {{ ciudad: string, mio: number|null, suyo: number|null, desde?: string|null, hasta?: string|null }} ParadaMapa sin gastos, sin cifra
 * @typedef {{ id: string, pais: string, mio: number, suyo: number, paradas: ParadaMapa[], suelto: number, sueltoSuyo: number }} Estancia
 *   `mio`: lo gastado, en mi moneda; `suyo`: lo mismo, en la del viaje; `suelto`: lo gastado en el país sin ciudad
 * @typedef {{ id: string, total: number, suyo: number, sinPais: number, sinPaisSuyo: number, paises: string[] }} ViajeMapa
 */

/**
 * Junta lo que cada viaje pone en el mapa. No reparte ni inventa nada: las sumas por país y por viaje salen de las mismas estancias.
 * @param {(Sitio & { suyo?: number, todo?: true })[]} sitios los de `sitiosDelViaje`, en mi moneda (`mio`) y en la del viaje (`suyo`)
 * @param {{ id: string, paradas: (ParadaMapa & { pais: string })[] }[]} caminos un tramo por viaje y país
 * @returns {{ estancias: Estancia[], viajes: Map<string, ViajeMapa> } & ReturnType<typeof porPais>}
 */
export function atlas(sitios, caminos) {
  const tramo = new Map(caminos.map((c) => [`${c.id}|${c.paradas[0]?.pais}`, c.paradas]));
  const viajes = new Map();
  const estancias = [];
  for (const s of sitios) {
    const suyo = s.suyo ?? s.mio;
    if (!s.pais && !s.todo) continue;
    if (!viajes.has(s.id)) viajes.set(s.id, { id: s.id, total: 0, suyo: 0, sinPais: 0, sinPaisSuyo: 0, paises: [] });
    const v = viajes.get(s.id);
    v.total += s.mio;
    v.suyo += suyo;
    if (!s.pais) { v.sinPais += s.mio; v.sinPaisSuyo += suyo; continue; }
    v.paises.push(s.pais);
    const paradas = (tramo.get(`${s.id}|${s.pais}`) ?? (s.ciudades ?? []).map((ciudad) => ({ ciudad })))
      .map((p) => ({ ciudad: p.ciudad, mio: p.mio ?? null, suyo: p.suyo ?? p.mio ?? null, desde: p.desde ?? null, hasta: p.hasta ?? null }));
    // Lo que falta se mira en la moneda del viaje, sin redondeos del cambio, y después se pasa a la mía.
    const sueltoSuyo = Math.max(0, suyo - paradas.reduce((t, p) => t + (p.suyo ?? 0), 0));
    estancias.push({ id: s.id, pais: s.pais, mio: s.mio, suyo, paradas, suelto: suyo ? Math.round((sueltoSuyo * s.mio) / suyo) : 0, sueltoSuyo });
  }
  return { ...porPais(sitios), estancias, viajes };
}

/**
 * Lo que se ve al entrar en un país, en un viaje o en un país de un viaje.
 * Con una sola estancia da igual por dónde se entre: se ve esa, con sus ciudades. Con varias, se ven juntas para elegir una.
 * @param {ReturnType<typeof atlas>} a
 * @param {{ id?: string|null, pais?: string|null }} que
 * @returns {{ tipo: 'estancia'|'pais'|'viaje', id: string|null, pais: string|null, total: number, partes: Estancia[] }|null} null si no hay nada
 */
export function vistaDe(a, { id = null, pais = null }) {
  const partes = a.estancias.filter((e) => (!id || e.id === id) && (!pais || e.pais === pais));
  if (!partes.length || (!id && !pais)) return null;
  if (partes.length === 1) return { tipo: 'estancia', id: partes[0].id, pais: partes[0].pais, total: partes[0].mio, partes };
  return id ? { tipo: 'viaje', id, pais: null, total: a.viajes.get(id).total, partes } : { tipo: 'pais', id: null, pais, total: partes.reduce((t, e) => t + e.mio, 0), partes };
}
