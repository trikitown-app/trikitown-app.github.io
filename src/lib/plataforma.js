// ¿Se está usando dentro de la app? En iPhone la web se sirve como trikitown://app/ (docs/STACK.md, sección 9) y en Android desde una
// dirección que solo existe dentro (android/, Web.kt), así que los enlaces que salen de la app (invitar, correos, política) apuntan a
// la web publicada. Lo que se le pide al teléfono va por `webkit.messageHandlers`: es de iPhone, y la app de Android lo ofrece igual.
import { txt } from './idioma.js?v=0.9.59';

/** Dirección pública de la web. */
export const WEB = 'https://trikitown-app.github.io/';
/** Página de la app en la App Store. Sin país: Apple abre la tienda de cada uno. */
export const TIENDA = 'https://apps.apple.com/app/id6847200943';

/** @param {string} protocolo el de `location`, para poder probarlo */
export const esProtocoloApp = (protocolo) => protocolo === 'trikitown:';

/** Desde dónde sirve la web la app de Android: el mismo SITIO de Web.kt. */
export const SITIO_ANDROID = 'appassets.androidplatform.net';
/** @param {{ protocol: string, hostname?: string }} l */
const esDireccionApp = (l) => esProtocoloApp(l.protocol) || l.hostname === SITIO_ANDROID;

/** Cierto dentro de la app de Android. */
export const esAppAndroid = typeof location !== 'undefined' && location.hostname === SITIO_ANDROID;
/** Cierto dentro de la app, de iPhone o de Android. */
export const esApp = typeof location !== 'undefined' && esDireccionApp(location);

/**
 * Pide a la app de iPhone el acceso con Apple o Google (ios/TrikiTown/Acceso.swift). La app abre la hoja de Apple
 * o la ventana de Google y devuelve el comprobante firmado, con el número de un solo uso que ella misma generó.
 * @param {'apple'|'google'} proveedor
 * @param {{ postMessage: (m: object) => Promise<any> }} [puente] el de la app, para poder probarlo
 * @returns {Promise<{ cancelado: true } | { error: string } | { token: string, nonce: string, acceso?: string, nombre?: string }>}
 */
export async function pideAccesoNativo(proveedor, puente = globalThis.webkit?.messageHandlers?.acceso) {
  if (!puente) return { error: txt('Actualiza la app para entrar así') };
  try {
    const r = await puente.postMessage({ proveedor });
    if (r?.cancelado) return { cancelado: true };
    return typeof r?.token === 'string' && r.token && typeof r.nonce === 'string' ? r : { error: txt('No se ha podido. Prueba otra vez') };
  } catch {
    return { error: txt('No se ha podido. Prueba otra vez') };
  }
}

/** ¿Puede este dispositivo leer la foto de un ticket? Solo la app, desde la versión que trae el lector. */
export const hayLector = () => !!globalThis.webkit?.messageHandlers?.lector;

/** ¿Se puede abrir la cámara con las marcas del ticket (SPEC 3.3)? Solo donde se lee: en la web, el selector del móvil. */
export const hayCamara = () => hayLector() && typeof globalThis.navigator?.mediaDevices?.getUserMedia === 'function';

/**
 * Pide a la app los textos de una foto (ios/TrikiTown/Lector.swift, android/…/Lector.kt). Se leen en el propio teléfono.
 * @param {string} foto JPEG en base64, sin la cabecera `data:`
 * @param {{ postMessage: (m: object) => Promise<any> }} [puente] el de la app, para poder probarlo
 * @returns {Promise<import('../domain/ticket-lector.js').Trozo[]>} vacío si no se puede leer
 */
export async function leeTextosNativo(foto, puente = globalThis.webkit?.messageHandlers?.lector) {
  const punto = (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite);
  try {
    const r = await puente?.postMessage({ foto });
    return Array.isArray(r) ? r.filter((x) => typeof x?.t === 'string' && [x.tl, x.tr, x.bl, x.br].every(punto)) : [];
  } catch {
    return [];
  }
}

/** ¿Se puede apagar que la app se actualice sola? Solo la app de iPhone que lo trae (SPEC 3.33, Actualizador.swift). */
export const hayActualizaciones = () => !!globalThis.webkit?.messageHandlers?.actualizaciones;

/**
 * Pasa a la app de iPhone si debe actualizarse sola. La app lo guarda y lo usa desde el siguiente arranque.
 * @param {boolean} activas
 * @param {{ postMessage: (m: object) => unknown }} [puente] el de la app, para poder probarlo
 */
export function ponActualizaciones(activas, puente = globalThis.webkit?.messageHandlers?.actualizaciones) {
  try {
    puente?.postMessage({ activas: activas === true });
  } catch {
    /* app anterior, sin el puente */
  }
}

/** ¿Puede este dispositivo traer un grupo de Tricount? Solo la app de iPhone: Tricount no deja entrar desde servidores ni navegadores. */
export const hayTricount = () => !!globalThis.webkit?.messageHandlers?.tricount;

/**
 * Pide a la app el grupo de Tricount de una clave (ios/TrikiTown/Tricount.swift). La llamada sale del propio teléfono.
 * @param {string} clave la del enlace (tricount.com/<clave>)
 * @param {{ postMessage: (m: object) => Promise<any> }} [puente] el de la app, para poder probarlo
 * @returns {Promise<{ Registry: object } | { error: 'no-existe'|'tricount'|'red'|'clave' }>}
 */
export async function leeTricountNativo(clave, puente = globalThis.webkit?.messageHandlers?.tricount) {
  if (!puente) return { error: 'tricount' };
  try {
    const r = await puente.postMessage({ clave });
    return r?.Registry ? r : { error: 'tricount' };
  } catch (e) {
    const m = String(e?.message ?? e);
    return { error: ['no-existe', 'red', 'clave'].find((k) => m.includes(k)) ?? 'tricount' };
  }
}

/**
 * Dirección de la web para enlaces que se comparten o a los que se vuelve: dentro de la app, la publicada;
 * en el navegador, la de la página actual, sin `index.html`.
 * @param {{ protocol: string, hostname?: string, origin: string, pathname: string }} [l]
 */
export const baseWeb = (l = location) => (esDireccionApp(l) ? WEB : `${l.origin}${l.pathname.replace(/index\.html$/, '')}`);

/** Enlace de invitación a un grupo. En inglés pasa por src/en/, que tiene la vista previa de WhatsApp en inglés y lleva al mismo grupo. */
export const enlaceGrupo = (codigo, ingles = false, base = baseWeb()) => `${base}${ingles ? 'src/en/' : ''}?g=${codigo}`;

/**
 * La invitación tal como la recibe la web dentro de la app de iPhone (SPEC 3.47): `?g=<código>`, con `&mapa=1` si es la del informe.
 * Llega por el camino de los widgets, que reparte identificadores de Triki: el `?g=` del principio la distingue de uno de ellos.
 */
const invitacionApp = (codigo, mapa = false) => `?g=${encodeURIComponent(codigo)}${mapa ? '&mapa=1' : ''}`;

/** Dirección que abre la app instalada en una invitación, desde el navegador del iPhone. La entiende desde la 1.0 (ios/TrikiTown/Widgets.swift). */
export const enlaceApp = (codigo, mapa = false) => `trikitown-widget://abre?accion=grupo&grupo=${encodeURIComponent(invitacionApp(codigo, mapa))}`;

/**
 * Lo contrario: qué invitación trae lo que ha entregado la app, o null si no es una invitación.
 * @param {string} texto
 * @returns {{ codigo: string, mapa: boolean } | null}
 */
export function leeInvitacion(texto) {
  if (!String(texto).startsWith('?g=')) return null;
  const p = new URLSearchParams(texto), codigo = p.get('g') ?? '';
  return /^[\w-]{6,64}$/.test(codigo) ? { codigo, mapa: p.has('mapa') } : null;
}
