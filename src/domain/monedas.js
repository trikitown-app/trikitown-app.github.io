// Monedas (SPEC 3.25 y 3.26): las 30 que publica el Banco Central Europeo, sus símbolos,
// la moneda de cada país y la conversión al cambio. Cálculo puro; los importes, en céntimos enteros.

import { txt, enIngles } from '../lib/idioma.js?v=0.9.58';
import { importeEscrito, CIFRAS } from './importe.js?v=0.9.58';

/** Código → [nombre en español, símbolo]. Sin símbolo propio, el código. */
export const MONEDAS = {
  EUR: [txt('euro'), '€'],
  // En inglés, «$» a secas, como se escribe allí; los demás dólares llevan su letra delante (C$, A$).
  USD: [txt('dólar estadounidense'), enIngles() ? '$' : 'US$'],
  GBP: [txt('libra esterlina'), '£'],
  CHF: [txt('franco suizo'), 'CHF'],
  MXN: [txt('peso mexicano'), 'MX$'],
  BRL: [txt('real brasileño'), 'R$'],
  JPY: [txt('yen japonés'), '¥'],
  CNY: [txt('yuan chino'), '¥'],
  CAD: [txt('dólar canadiense'), 'C$'],
  AUD: [txt('dólar australiano'), 'A$'],
  NZD: [txt('dólar neozelandés'), 'NZD'],
  DKK: [txt('corona danesa'), 'DKK'],
  SEK: [txt('corona sueca'), 'SEK'],
  NOK: [txt('corona noruega'), 'NOK'],
  ISK: [txt('corona islandesa'), 'ISK'],
  CZK: [txt('corona checa'), 'CZK'],
  PLN: [txt('esloti polaco'), 'PLN'],
  HUF: [txt('forinto húngaro'), 'HUF'],
  RON: [txt('leu rumano'), 'RON'],
  BGN: [txt('lev búlgaro'), 'BGN'],
  TRY: [txt('lira turca'), 'TRY'],
  ILS: [txt('nuevo séquel israelí'), 'ILS'],
  ZAR: [txt('rand sudafricano'), 'ZAR'],
  INR: [txt('rupia india'), 'INR'],
  IDR: [txt('rupia indonesia'), 'IDR'],
  THB: [txt('baht tailandés'), 'THB'],
  MYR: [txt('ringit malasio'), 'MYR'],
  PHP: [txt('peso filipino'), 'PHP'],
  SGD: [txt('dólar de Singapur'), 'SGD'],
  HKD: [txt('dólar de Hong Kong'), 'HKD'],
  KRW: [txt('won surcoreano'), 'KRW'],
};

/** País (ISO de dos letras) → moneda, solo para las de la lista. */
const ZONA_EURO = 'AT BE BG HR CY EE FI FR DE GR IE IT LV LT LU MT NL PT SK SI ES AD MC SM VA ME XK'.split(' ');
const PAISES = {
  US: 'USD', PR: 'USD', EC: 'USD', SV: 'USD', PA: 'USD', GB: 'GBP', CH: 'CHF', LI: 'CHF', MX: 'MXN', BR: 'BRL',
  JP: 'JPY', CN: 'CNY', CA: 'CAD', AU: 'AUD', NZ: 'NZD', DK: 'DKK', GL: 'DKK', FO: 'DKK', SE: 'SEK', NO: 'NOK',
  IS: 'ISK', CZ: 'CZK', PL: 'PLN', HU: 'HUF', RO: 'RON', TR: 'TRY', IL: 'ILS', ZA: 'ZAR', IN: 'INR',
  ID: 'IDR', TH: 'THB', MY: 'MYR', PH: 'PHP', SG: 'SGD', HK: 'HKD', KR: 'KRW',
};

/** Una moneda válida o el euro. */
export const monedaValida = (m) => (m && MONEDAS[m] ? m : 'EUR');

/** Moneda de un país, o el euro si no tiene una de la lista. */
export function monedaDePais(iso) {
  const p = String(iso ?? '').toUpperCase();
  return ZONA_EURO.includes(p) ? 'EUR' : PAISES[p] ?? 'EUR';
}

/** Las que no usan céntimos en los precios: en un ticket «1.200» son mil doscientos. */
const SIN_CENTIMOS = new Set(['JPY', 'KRW', 'IDR', 'HUF', 'ISK']);
export const usaCentimos = (m) => !SIN_CENTIMOS.has(m);

/** Las cifras enteras que caben en un importe (SPEC 3.3). En las que no usan céntimos, más: 999.999 rupias indonesias son 51 €. */
const MAS_CIFRAS = { IDR: 9, KRW: 8, HUF: 8, JPY: 8, ISK: 8 };
export const cifrasImporte = (m) => MAS_CIFRAS[m] ?? CIFRAS;
/** Lo más que se puede escribir como importe en esa moneda, en céntimos: 999.999,99 €, 999.999.999,99 IDR. */
export const importeMaximo = (m) => 10 ** (cifrasImporte(m) + 2) - 1;
/** Lo que ocupa ese importe escrito con sus puntos y sus céntimos («999.999,99» son 10): el largo de las casillas. */
export const largoMaximo = (m) => cifrasImporte(m) + Math.floor((cifrasImporte(m) - 1) / 3) + 3;

export const simbolo = (m) => MONEDAS[monedaValida(m)][1];
export const nombreMoneda = (m) => MONEDAS[monedaValida(m)][0];
/** «euro (€)», «franco suizo (CHF)». */
export const etiquetaMoneda = (m) => `${nombreMoneda(m)} (${simbolo(m)})`;

/** Busca por código, nombre o símbolo, sin tildes ni mayúsculas. */
export function buscaMonedas(q) {
  const n = (t) => String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const b = n(q ?? '').trim();
  return Object.keys(MONEDAS).filter((m) => !b || n(m).includes(b) || n(MONEDAS[m][0]).includes(b) || n(MONEDAS[m][1]).includes(b));
}

/**
 * Pasa un importe de otra moneda a la del grupo. `cambio`: unidades de la moneda del grupo por cada una
 * de la otra (1 USD = 0,9317 EUR → 0.9317). Redondea al céntimo.
 */
export function convierte(centimos, cambio) {
  if (!(cambio > 0) || !Number.isFinite(cambio)) return 0;
  return Math.round(centimos * cambio);
}

/** El cambio como texto español: cuatro cifras decimales significativas como mínimo, sin ceros de más («0,9317», «165,3»). */
export function textoCambio(c) {
  if (!(c > 0)) return '';
  const dec = c >= 1 ? 4 : Math.min(10, 3 - Math.floor(Math.log10(c)));
  const t = c.toFixed(dec).replace(/0+$/, '').replace(/\.$/, '');
  return enIngles() ? t : t.replace('.', ',');
}

/**
 * Lo que escribe la persona como cambio («0,93», «1.234,5») → número, o 0 si no vale.
 * «1.085» puede ser 1,085 o mil ochenta y cinco: se toma lo que más se parece a `ref`, el último cambio conocido entre
 * esas monedas. Sin él, manda el signo de miles del idioma.
 * @param {any} texto @param {number} [ref]
 */
export function leeCambio(texto, ref = 0) {
  const t = importeEscrito(texto).replace(',', '.');
  if (!/^\d+(\.\d+)?$/.test(t)) return 0;
  let n = Number(t);
  if (ref > 0 && /^\s*[1-9]\d{0,2}[.,]\d{3}\s*$/.test(String(texto))) {
    const decimal = Number(String(texto).trim().replace(',', '.'));
    const lejos = (x) => Math.abs(Math.log(x / ref));
    n = lejos(decimal) <= lejos(decimal * 1000) ? decimal : Math.round(decimal * 1000);
  }
  return n > 0 && n < 1e7 ? n : 0;
}

/**
 * Cambio entre dos monedas con una tabla de cambios contra el euro (como la publica el BCE: 1 € = x unidades).
 * Devuelve cuántas unidades de `a` vale una de `de`, o 0 si falta alguna.
 */
export function cambioEntre(de, a, tabla) {
  if (de === a) return 1;
  const x = de === 'EUR' ? 1 : tabla?.[de];
  const y = a === 'EUR' ? 1 : tabla?.[a];
  return x > 0 && y > 0 ? y / x : 0;
}

/**
 * Los importes a mano, escritos en la moneda del gasto, pasados a la del grupo (SPEC 3.26). Cada uno se redondea
 * al céntimo; si entre todos cubren el gasto (`todos`), los céntimos se reparten para que sumen justo `total`
 * (el importe ya convertido), dando o quitando uno a los que más se acercaron al redondear.
 * @param {Record<string, number>} fijos céntimos en la moneda del gasto
 * @param {number} cambio @param {number} total @param {boolean} todos
 * @returns {Record<string, number>}
 */
export function convierteFijos(fijos, cambio, total, todos) {
  const ids = Object.keys(fijos);
  const exacto = Object.fromEntries(ids.map((id) => [id, fijos[id] * cambio]));
  const r = Object.fromEntries(ids.map((id) => [id, Math.round(exacto[id])]));
  const suma = ids.reduce((a, id) => a + r[id], 0);
  let falta = todos ? total - suma : Math.min(0, total - suma); // sin cubrirlo todo, solo se corrige si se pasan
  if (!falta) return r;
  const paso = Math.sign(falta);
  // Primero, a quien el redondeo más perjudicó (si falta) o más favoreció (si sobra).
  const orden = [...ids].sort((a, b) => paso * ((exacto[b] - r[b]) - (exacto[a] - r[a])) || ids.indexOf(a) - ids.indexOf(b));
  for (let i = 0; falta && orden.length; i = (i + 1) % orden.length) {
    if (paso < 0 && r[orden[i]] === 0) continue;
    r[orden[i]] += paso;
    falta -= paso;
  }
  return r;
}

/** La bandera de una moneda: las dos primeras letras de su código son el país (EUR → la de la UE). */
export const banderaMoneda = (m) => String(m).slice(0, 2).toUpperCase().replace(/[A-Z]/g, (l) => String.fromCodePoint(0x1f1a5 + l.charCodeAt(0)));
