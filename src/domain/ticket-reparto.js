// Repartir un ticket por líneas (SPEC 3.30): de quién es cada línea, cuánto toca a cada persona y si la lectura es de fiar.
// Puro: sin interfaz ni red. Importes en céntimos enteros. Las funciones que cambian algo lo hacen sobre el reparto que reciben.
import { aCentimos, aDentro } from './dinero.js?v=0.9.17';
import { verificaTicket } from './ticket-lector.js?v=0.9.17';
import { txt } from '../lib/idioma.js?v=0.9.17';

/**
 * @typedef {import('./ticket-lector.js').Lectura} Lectura
 * @typedef {import('./ticket-lector.js').PegaLinea} PegaLinea
 * @typedef {object} LineaReparto
 * @property {number} id
 * @property {string} n nombre
 * @property {number} uds
 * @property {number} cent
 * @property {number|null} uni precio por unidad o por kilo impreso, para comprobar la cuenta
 * @property {number|null} q cantidad impresa
 * @property {string[]} de personas que la pagan; vacío, entre todos
 * @property {PegaLinea[]} pegas lo que hay que mirar
 * @property {boolean} tuya corregida a mano
 * @property {boolean} [fuera] ya pagada aparte (18/12/2026): tachada, cuenta para comprobar el ticket pero no se reparte
 * @typedef {object} Reparto
 * @property {string[]} gente entre quién se reparte, en el orden del grupo
 * @property {LineaReparto[]} lineas
 * @property {number|null} total
 * @property {boolean} deTicket el total se ha leído o se ha escrito mirando el ticket; si sale de la suma, no comprueba nada
 * @property {number|null} articulos los que dice el ticket, mientras no cuadren con los leídos
 * @property {string|null} suelto un importe que no es de ninguna línea
 * @property {boolean} tocado se ha corregido algo a mano
 * @property {number} sig siguiente id
 */

export const MAX_NOMBRE = 40;
export const SIN_NOMBRE = txt('Sin nombre');
const MAX_UDS = 99;

/** «ENTRECOT 300G  10,00%» → «Entrecot 300g»: sin el IVA de detrás y sin gritar. */
export function nombreLegible(texto) {
  const t = texto.replace(/\s+\d{1,2}(?:[.,]\s?\d{1,2})?\s?%.*$/, '').replace(/\s+/g, ' ').replace(/^[^\p{L}\d]+|[\s.,:;*-]+$/gu, '');
  const gritado = t === t.toUpperCase() ? t.toLowerCase() : t;
  return (gritado.charAt(0).toUpperCase() + gritado.slice(1)).slice(0, MAX_NOMBRE).trim();
}

const normales = (r) => r.lineas.filter((l) => l.cent > 0);
export const sumaDe = (lineas) => lineas.reduce((a, l) => a + l.cent, 0);

/**
 * El punto de partida: lo leído, todo entre todos.
 * @param {Lectura} lectura
 * @param {string[]} gente
 * @param {number} [factor] 100 en monedas sin céntimos, que se leen en unidades enteras
 * @returns {Reparto}
 */
export function nuevoReparto(lectura, gente, factor = 1) {
  const v = verificaTicket(lectura);
  const por = (n) => (n === null ? null : n * factor);
  /** @type {LineaReparto[]} */
  const lineas = lectura.lineas.map((l, i) => ({
    id: i + 1, n: nombreLegible(l.n) || SIN_NOMBRE, uds: l.uds, cent: l.cent * factor, uni: por(l.uni), q: l.q, de: [], pegas: v.lineas[i], tuya: false,
  }));
  // El servicio o el descuento de entre el subtotal y el total, solo si con ellos sale la cuenta.
  const extra = sumaDe(lectura.ajustes);
  if (extra && sumaDe(lectura.lineas) + extra === lectura.total) {
    for (const a of lectura.ajustes) lineas.push({ id: lineas.length + 1, n: nombreLegible(a.n) || SIN_NOMBRE, uds: 1, cent: a.cent * factor, uni: null, q: null, de: [], pegas: [], tuya: false });
  }
  return {
    gente: [...gente], lineas, total: por(lectura.total), deTicket: lectura.total !== null,
    articulos: v.pegas.includes('articulos') ? lectura.articulos : null,
    suelto: v.pegas.includes('suelto') ? lectura.sueltos.find((s) => s.por !== 'sin precio').t : null,
    tocado: false, sig: lineas.length + 1,
  };
}

export const lineaDe = (r, id) => r.lineas.find((l) => l.id === Number(id));
/** Las líneas que se reparten: todas menos las ya pagadas aparte. */
export const dentro = (r) => r.lineas.filter((l) => !l.fuera);
/** Las líneas de todos (sin las ya pagadas). */
export const comunes = (r) => dentro(r).filter((l) => !l.de.length);
/** Lo que ya se pagó aparte: las líneas tachadas. */
export const pagadoAparte = (r) => sumaDe(r.lineas.filter((l) => l.fuera));
/** Lo que queda por repartir: el total del ticket menos lo ya pagado; null sin total. */
export const aRepartir = (r) => (r.total === null ? null : r.total - pagadoAparte(r));

// ---------- Cuánto toca a cada persona ----------

const mcd = (a, b) => (b ? mcd(b, a % b) : a);

/**
 * Lo de cada persona, exacto y sin perder ningún céntimo: se suma en fracciones y al final los céntimos que sobran van
 * a quien más cerca se queda del siguiente. Los descuentos de todos se reparten en proporción a lo que paga cada uno.
 * @param {Reparto} r
 * @returns {Record<string, number>} suma siempre lo mismo que las líneas. Negativo: un descuento suyo pasa de lo que paga
 */
export function cadaUno(r) {
  const { gente } = r;
  const n = gente.length;
  if (!n) return {};
  // Todas las partes, sobre un mismo denominador: el mínimo común múltiplo de 1 a n.
  let den = 1n;
  for (let i = 2n; i <= BigInt(n); i++) den = (den * i) / mcd(den, i);
  const x = new Map(gente.map((id) => [id, 0n]));
  let descuento = 0n;
  for (const l of dentro(r)) {
    if (!l.de.length && l.cent < 0) {
      descuento += BigInt(l.cent);
      continue;
    }
    const de = l.de.length ? l.de : gente;
    for (const id of de) x.set(id, x.get(id) + (BigInt(l.cent) * den) / BigInt(de.length));
  }
  const base = [...x.values()].reduce((a, b) => a + b, 0n);
  let partes = [...x.values()];
  if (descuento && base > 0n) {
    partes = partes.map((p) => p * (base + descuento * den));
    den *= base;
  } else if (descuento) partes = partes.map((p) => p + (descuento * den) / BigInt(n));

  const suelo = partes.map((p) => (p >= 0n ? p / den : -((-p + den - 1n) / den)));
  const resto = partes.map((p, i) => p - suelo[i] * den);
  let sobran = sumaDe(dentro(r)) - Number(suelo.reduce((a, b) => a + b, 0n));
  const orden = gente.map((_, i) => i).sort((a, b) => (resto[a] === resto[b] ? a - b : resto[a] > resto[b] ? -1 : 1));
  const cent = suelo.map(Number);
  for (const i of orden) if (sobran-- > 0) cent[i]++;
  return Object.fromEntries(gente.map((id, i) => [id, cent[i]]));
}

/** Quien sale en negativo por un descuento puesto a su nombre, o null. */
export const enNegativo = (r) => Object.entries(cadaUno(r)).find(([, c]) => c < 0)?.[0] ?? null;

// ---------- ¿Es de fiar? ----------

/** Lo que falta (o sobra, en negativo) para que las líneas sumen el total; null sin total. */
export const diferencia = (r) => (r.total === null ? null : r.total - sumaDe(r.lineas));
export const cuadra = (r) => r.total !== null && r.total > 0 && diferencia(r) === 0;

/** ¿Sigue sin coincidir el número de artículos? Deja de contar en cuanto sale, por unidades o por líneas. */
function faltanArticulos(r) {
  if (r.articulos === null) return false;
  const l = normales(r);
  return r.articulos !== l.length && r.articulos !== l.reduce((a, x) => a + x.uds, 0);
}

/**
 * Cómo está la lectura, de lo más grave a lo que no lo es.
 * @param {Reparto} r
 * @returns {'sin-total'|'falta'|'sobra'|'marcadas'|'articulos'|'suelto'|'tuyo'|'bien'}
 */
export function estadoDe(r) {
  if (r.total === null) return 'sin-total';
  const d = diferencia(r);
  if (d) return d > 0 ? 'falta' : 'sobra';
  if (r.lineas.some((l) => l.pegas.length)) return 'marcadas';
  if (faltanArticulos(r)) return 'articulos';
  if (r.suelto !== null) return 'suelto';
  return r.deTicket ? 'bien' : 'tuyo';
}

/** Cantidad por precio, si el ticket los lleva. */
export const cuentaDe = (l) => Math.round((l.q ?? 0) * (l.uni ?? 0)) * Math.sign(l.cent || 1);
/** ¿Lleva tic? Si todo el ticket está comprobado o si su propia cuenta sale. */
export const lineaProbada = (r, l) => !l.pegas.length && !l.tuya && (estadoDe(r) === 'bien' || (!!l.uni && !!l.q && cuentaDe(l) === l.cent));

// ---------- Cambios ----------

/** Un importe escrito a mano, con coma o punto y con o sin miles: «1.234,50», «12.5». Lo que no valga es 0. */
export function leeImporte(texto) {
  const t = aDentro(texto).replace(/[^\d.,]/g, '');
  const miles = t.includes(',') || /^\d{1,3}(\.\d{3})+$/.test(t);
  return aCentimos(miles ? t.replace(/\./g, '') : t.replace('.', ','));
}

/** Se ha corregido algo: un total que salió de la suma la sigue; el del ticket no se mueve. */
function corregido(r) {
  r.tocado = true;
  if (r.total !== null && !r.deTicket) r.total = sumaDe(r.lineas);
}

/** Pone o quita a una persona de una línea; `todos`, o todos marcados, la devuelve a «Entre todos». */
export function alternaPersona(r, l, quien) {
  if (quien === 'todos') l.de = [];
  else {
    const de = r.gente.filter((id) => (id === quien ? !l.de.includes(id) : l.de.includes(id)));
    l.de = de.length === r.gente.length ? [] : de;
  }
}

/** Parte una línea de varias unidades en una por unidad, con los céntimos que sobran en las primeras. */
export function separaLinea(r, l) {
  const signo = Math.sign(l.cent);
  const base = Math.floor(Math.abs(l.cent) / l.uds);
  const sobran = Math.abs(l.cent) % l.uds;
  const nuevas = Array.from({ length: l.uds }, (_, i) => ({ ...l, id: r.sig++, uds: 1, cent: signo * (base + (i < sobran ? 1 : 0)), uni: null, q: null, de: [...l.de] }));
  r.lineas.splice(r.lineas.indexOf(l), 1, ...nuevas);
}

/** Lo escrito en el editor. Solo cuenta como corregida si cambia algo. */
export function corrigeLinea(r, l, { n, uds, cent }) {
  const nombre = n.trim().slice(0, MAX_NOMBRE) || SIN_NOMBRE;
  const u = Math.min(MAX_UDS, Math.max(1, uds || 1));
  if (nombre === l.n && u === l.uds && cent === l.cent) return;
  // Cambiar solo el nombre no toca los números: lo que hubiera que mirar en ellos sigue pendiente.
  const numeros = u !== l.uds || cent !== l.cent;
  l.pegas = numeros ? [] : l.pegas.filter((p) => p !== 'sin-nombre');
  Object.assign(l, { n: nombre, uds: u, cent, tuya: true }, numeros ? { uni: null, q: null } : {});
  corregido(r);
}

/** Deja la línea como está: lo ha mirado la persona. */
export function daPorBuena(r, l) {
  Object.assign(l, { pegas: [], tuya: true });
  r.tocado = true;
}

/** Pone el importe que sale de cantidad por precio. */
export function ponCuenta(r, l) {
  Object.assign(l, { cent: cuentaDe(l), pegas: l.pegas.filter((p) => p !== 'cuenta'), tuya: true });
  corregido(r);
}

/**
 * Tacha una línea ya pagada aparte, o la vuelve a meter como estaba, con sus personas. Tiene que quedar al menos una
 * sin tachar.
 * @returns {boolean} si ha cambiado
 */
export function alternaFuera(r, l) {
  if (!l.fuera && dentro(r).length < 2) return false;
  l.fuera = !l.fuera;
  r.tocado = true;
  return true;
}

export function quitaLinea(r, l) {
  r.lineas.splice(r.lineas.indexOf(l), 1);
  corregido(r);
}

/** @returns {LineaReparto} */
export function anadeLinea(r, n, cent) {
  const l = { id: r.sig++, n, uds: 1, cent, uni: null, q: null, de: [], pegas: [], tuya: true };
  r.lineas.push(l);
  corregido(r);
  return l;
}

/** El total escrito mirando el ticket. */
export function corrigeTotal(r, cent) {
  if (cent === r.total) return;
  Object.assign(r, { total: cent, deTicket: true, tocado: true });
}

/** El total, de sumar las líneas: sirve para seguir, pero no comprueba nada. */
export function usaSuma(r) {
  Object.assign(r, { total: sumaDe(r.lineas), deTicket: false, tocado: true });
}

/** Da por bueno lo que no es de una línea: el número de artículos o el importe suelto. */
export function daPorBuenoElTicket(r) {
  Object.assign(r, estadoDe(r) === 'articulos' ? { articulos: null } : { suelto: null }, { tocado: true });
}

/** Cambia entre quién se reparte; quien ya no está deja de pagar sus líneas. */
export function cambiaGente(r, gente) {
  r.gente = [...gente];
  for (const l of r.lineas) {
    l.de = l.de.filter((id) => gente.includes(id));
    if (l.de.length === gente.length) l.de = [];
  }
}

/**
 * Lo que se lleva al gasto: lo que queda por repartir. Con todo entre todos, un reparto a partes iguales normal
 * (`fijos` null); si no, lo de cada uno. Quien no paga nada queda fuera. Las líneas ya pagadas aparte no cuentan.
 * @param {Reparto} r
 * @returns {{ importe: number, participantes: string[], fijos: Record<string, number>|null }}
 */
export function alGasto(r) {
  const importe = aRepartir(r);
  if (comunes(r).length === dentro(r).length) return { importe, participantes: [...r.gente], fijos: null };
  const fijos = Object.fromEntries(Object.entries(cadaUno(r)).filter(([, c]) => c > 0));
  return { importe, participantes: Object.keys(fijos), fijos };
}

// ---------- Guardar el reparto con el gasto (18/12/2026) ----------

/** Como mucho, líneas que se aceptan de un reparto guardado. */
const MAX_LINEAS = 200;
const PEGAS = ['cuenta', 'pareja', 'sin-nombre', 'cantidad'];

/**
 * Lo que guarda el gasto para poder reabrir el reparto al editarlo (SPEC 3.30). Una copia: no comparte nada con `r`.
 * @param {Reparto} r
 * @returns {Reparto}
 */
export function paraGuardar(r) {
  return {
    gente: [...r.gente], total: r.total, deTicket: r.deTicket, articulos: r.articulos, suelto: r.suelto, tocado: r.tocado, sig: r.sig,
    lineas: r.lineas.map(({ id, n, uds, cent, uni, q, de, pegas, tuya, fuera }) => ({ id, n, uds, cent, uni, q, de: [...de], pegas: [...pegas], tuya, ...(fuera ? { fuera: true } : {}) })),
  };
}

/**
 * Si dos gastos llevan las mismas líneas del ticket. Se comparan en una forma fija: la base de datos devuelve el JSON
 * con las claves en otro orden. Sin líneas, o con unas que no valen, cuenta como sin líneas.
 */
export function mismasLineas(a, b) {
  const sello = (x) => {
    const r = desdeGuardado(x);
    return r ? JSON.stringify(paraGuardar(r)) : null;
  };
  return sello(a) === sello(b);
}

/**
 * Un reparto guardado, comprobado antes de usarlo: lo escriben otros móviles del grupo.
 * @param {any} x
 * @returns {Reparto|null} null si no vale
 */
export function desdeGuardado(x) {
  const ent = (v) => Number.isSafeInteger(v);
  if (!x || typeof x !== 'object' || !Array.isArray(x.gente) || !x.gente.every((id) => typeof id === 'string')) return null;
  if (!Array.isArray(x.lineas) || !x.lineas.length || x.lineas.length > MAX_LINEAS) return null;
  /** @type {LineaReparto[]} */
  const lineas = [];
  for (const l of x.lineas) {
    if (!l || !ent(l.id) || !ent(l.cent) || !ent(l.uds) || l.uds < 1 || l.uds > MAX_UDS || typeof l.n !== 'string') return null;
    if (!Array.isArray(l.de) || !l.de.every((id) => x.gente.includes(id)) || lineas.some((o) => o.id === l.id)) return null;
    lineas.push({
      id: l.id, n: l.n.slice(0, MAX_NOMBRE) || SIN_NOMBRE, uds: l.uds, cent: l.cent, uni: ent(l.uni) ? l.uni : null,
      q: Number.isFinite(l.q) ? l.q : null, de: [...new Set(l.de)], pegas: Array.isArray(l.pegas) ? l.pegas.filter((p) => PEGAS.includes(p)) : [], tuya: !!l.tuya,
      ...(l.fuera === true ? { fuera: true } : {}),
    });
  }
  // Tiene que quedar alguna por repartir: si llegan todas tachadas, ninguna lo está.
  if (lineas.every((l) => l.fuera)) lineas.forEach((l) => delete l.fuera);
  return {
    gente: [...new Set(x.gente)], lineas, total: ent(x.total) ? x.total : null, deTicket: !!x.deTicket,
    articulos: ent(x.articulos) ? x.articulos : null, suelto: typeof x.suelto === 'string' ? x.suelto : null, tocado: !!x.tocado,
    sig: Math.max(ent(x.sig) ? x.sig : 0, ...lineas.map((l) => l.id + 1)),
  };
}
