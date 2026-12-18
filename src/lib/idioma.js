// Idioma de la app (español o inglés). Sin librerías: t('clave', { n: 3 }) busca el texto en el
// diccionario del idioma activo y, si falta, cae al español para que nunca salga una clave a la vista.
// Elige solo: ?lang=en en la dirección > lo guardado en Ajustes > idioma del móvil > español.

import es from '../idiomas/es.js?v=0.9.16';
import en from '../idiomas/en.js?v=0.9.16';

export const IDIOMAS = { es, en };
const CLAVE = 'trikitown.idioma';

/** 'en-GB' → 'en'; lo que no tengamos → null. */
export const soportado = (codigo) => {
  const base = String(codigo ?? '').toLowerCase().slice(0, 2);
  return base in IDIOMAS ? base : null;
};

/** Decide el idioma con lo que haya: la dirección, lo guardado y los idiomas del móvil, por ese orden. */
export function elige({ url = '', guardado = null, delMovil = [] } = {}) {
  const deUrl = /[?&]lang=([a-z-]+)/i.exec(url)?.[1];
  for (const c of [deUrl, guardado, ...delMovil]) {
    const s = soportado(c);
    if (s) return s;
  }
  return 'es';
}

let activo = 'es';
export const idioma = () => activo;
/** Locale para Intl: números, fechas y nombres de países. */
export const locale = () => (activo === 'en' ? 'en-US' : 'es-ES');

/** Pone el idioma (y lo recuerda si viene de Ajustes). También cambia <html lang>. */
export function ponIdioma(codigo, { recordar = false } = {}) {
  activo = soportado(codigo) ?? 'es';
  if (recordar) try { localStorage.setItem(CLAVE, activo); } catch {}
  if (typeof document !== 'undefined') document.documentElement.lang = activo;
  return activo;
}

/** Arranque: lo llama app.js antes de pintar nada. */
export function arranca() {
  let guardado = null;
  try { guardado = localStorage.getItem(CLAVE); } catch {}
  const nav = typeof navigator !== 'undefined' ? navigator.languages ?? [navigator.language] : [];
  return ponIdioma(elige({ url: typeof location !== 'undefined' ? location.search : '', guardado, delMovil: nav }));
}

/**
 * Texto traducido. Admite huecos {nombre} y plurales: un valor { uno: '…', otros: '…' } elige con vars.n.
 * @param {string} clave p. ej. 'saldos.enPaz'
 * @param {Record<string, string|number>} [vars]
 */
export function t(clave, vars = {}) {
  let v = IDIOMAS[activo][clave] ?? es[clave] ?? clave;
  if (typeof v === 'object') v = vars.n === 1 ? v.uno : v.otros;
  return v.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));
}

/** Claves que tiene el español y le faltan a otro idioma (para el test y para saber cuánto queda). */
export const faltan = (codigo) => Object.keys(es).filter((k) => !(k in IDIOMAS[codigo]));
