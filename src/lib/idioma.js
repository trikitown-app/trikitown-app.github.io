// Idioma de la app: español (el de siempre) o inglés.
// El propio texto en español es la clave: txt('Nuevo gasto') da «New expense» en inglés y, si falta
// la traducción, el español tal cual, así nunca sale una clave rara en pantalla.
// Quién manda: ?lang=en en la dirección > lo elegido en Ajustes > idioma del móvil > español.
// Se decide al cargar este módulo, antes que ninguna pantalla, para que las listas fijas
// (categorías, días de la semana…) ya nazcan en su idioma. Cambiarlo en Ajustes recarga la app.

import en from '../idiomas/en.js?v=0.9.26';

export const IDIOMAS = ['es', 'en'];
const DICCIONARIOS = { en };
const CLAVE = 'trikitown.idioma';

/** Las otras lenguas de España: quien tiene el móvil en ellas lee mejor el español que el inglés (Luis, 19/12/2026). */
const COMO_ESPANOL = ['ca', 'gl', 'eu'];

/** 'en-GB' → 'en'; catalán, gallego y euskera → 'es'; lo que no tengamos → null. */
export const soportado = (codigo) => {
  const base = String(codigo ?? '').toLowerCase().slice(0, 2);
  if (COMO_ESPANOL.includes(base)) return 'es';
  return IDIOMAS.includes(base) ? base : null;
};

/**
 * Decide el idioma con lo que haya: la dirección, lo guardado y los idiomas del móvil, por ese orden.
 * Un móvil en un idioma que no tenemos (alemán, francés…) va en inglés: lo entiende más gente que el español.
 */
export function elige({ url = '', guardado = null, delMovil = [] } = {}) {
  const deUrl = /[?&]lang=([a-z-]+)/i.exec(url)?.[1];
  for (const c of [deUrl, guardado, ...delMovil]) {
    const s = soportado(c);
    if (s) return s;
  }
  return delMovil.length ? 'en' : 'es';
}

const enNavegador = typeof window !== 'undefined' && typeof document !== 'undefined';
const leeGuardado = () => { try { return localStorage.getItem(CLAVE); } catch { return null; } };

/** Los idiomas del móvil. En la app de iPhone los pasa VistaWeb.swift: navigator.languages solo da los de la app. */
const idiomasDelMovil = () => (Array.isArray(window.trikiIdiomasMovil) && window.trikiIdiomasMovil.length
  ? window.trikiIdiomasMovil
  : navigator.languages?.length ? navigator.languages : [navigator.language]);

let activo = enNavegador
  ? elige({ url: location.search, guardado: leeGuardado(), delMovil: idiomasDelMovil() })
  : 'es'; // en las pruebas (Node), siempre español
if (enNavegador) document.documentElement.lang = activo;

export const idioma = () => activo;
export const enIngles = () => activo === 'en';
/** Locale para Intl: números, fechas y nombres de países. */
export const locale = () => (activo === 'en' ? 'en-US' : 'es-ES');

/** Lo elegido en Ajustes: null = el del móvil. */
export const elegido = () => soportado(leeGuardado());

/** Cambia el idioma desde Ajustes (null vuelve al del móvil). Quien llama recarga la app. */
export function eligeIdioma(codigo) {
  try { codigo ? localStorage.setItem(CLAVE, codigo) : localStorage.removeItem(CLAVE); } catch {}
}

/** Solo para las pruebas: cambia el idioma sin tocar nada más. */
export const ponIdioma = (codigo) => (activo = soportado(codigo) ?? 'es');

const rellena = (s, vars) => s.replace(/\{(\w+)\}/g, (m, k) => (k in vars ? String(vars[k]) : m));

/**
 * Texto en el idioma activo. Admite huecos: txt('Debes a {nombre}', { nombre }).
 * @param {string} es el texto en español, que es a la vez la clave
 * @param {Record<string, string|number>} [vars]
 */
export function txt(es, vars = {}) {
  const v = activo === 'es' ? es : DICCIONARIOS[activo][es] ?? es;
  return rellena(v, vars);
}

/** Singular o plural según n: txtN(n, 'Te debe 1 persona', 'Te deben {n} personas'). */
export const txtN = (n, uno, varios, vars = {}) => txt(n === 1 ? uno : varios, { n, ...vars });

/** La misma frase en tercera persona o, si la hice yo, en segunda: txtYo(yo, 'añadió {c}', 'añadiste {c}', { c }). */
export const txtYo = (yo, el, tu, vars = {}) => txt(yo ? tu : el, vars);
