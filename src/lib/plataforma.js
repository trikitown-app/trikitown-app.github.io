// ¿Se está usando dentro de la app de iPhone? Allí la web se sirve como trikitown://app/ (docs/STACK.md, sección 9),
// así que los enlaces que salen de la app (invitar, correos, política) apuntan a la web publicada.

/** Dirección pública de la web. */
export const WEB = 'https://trikitown-app.github.io/';

/** @param {string} protocolo el de `location`, para poder probarlo */
export const esProtocoloApp = (protocolo) => protocolo === 'trikitown:';

/** Cierto dentro de la app de iPhone. */
export const esApp = typeof location !== 'undefined' && esProtocoloApp(location.protocol);

/**
 * Pide a la app de iPhone el acceso con Apple o Google (ios/TrikiTown/Acceso.swift). La app abre la hoja de Apple
 * o la ventana de Google y devuelve el comprobante firmado, con el número de un solo uso que ella misma generó.
 * @param {'apple'|'google'} proveedor
 * @param {{ postMessage: (m: object) => Promise<any> }} [puente] el de la app, para poder probarlo
 * @returns {Promise<{ cancelado: true } | { error: string } | { token: string, nonce: string, acceso?: string, nombre?: string }>}
 */
export async function pideAccesoNativo(proveedor, puente = globalThis.webkit?.messageHandlers?.acceso) {
  if (!puente) return { error: 'Actualiza la app para entrar así' };
  try {
    const r = await puente.postMessage({ proveedor });
    if (r?.cancelado) return { cancelado: true };
    return typeof r?.token === 'string' && r.token && typeof r.nonce === 'string' ? r : { error: 'No se ha podido. Prueba otra vez' };
  } catch {
    return { error: 'No se ha podido. Prueba otra vez' };
  }
}

/**
 * Dirección de la web para enlaces que se comparten o a los que se vuelve: dentro de la app, la publicada;
 * en el navegador, la de la página actual, sin `index.html`.
 * @param {{ protocol: string, origin: string, pathname: string }} [l]
 */
export const baseWeb = (l = location) => (esProtocoloApp(l.protocol) ? WEB : `${l.origin}${l.pathname.replace(/index\.html$/, '')}`);

/**
 * Alto que hay que forzar a la app cuando la web está puesta en la pantalla de inicio del iPhone, o `null` si no hace falta.
 * Abierta desde su icono, iOS a veces mide la página sin la zona de la hora: la app se queda corta por abajo, con una
 * franja vacía bajo la barra de pestañas (lo vio Luis el 14/12/2026). Allí la app ocupa la pantalla entera.
 * @param {{ instalada: boolean, vertical: boolean, altoPagina: number, altoPantalla: number }} m medidas en px de CSS
 * @returns {number | null}
 */
export const altoInstalada = ({ instalada, vertical, altoPagina, altoPantalla }) =>
  (instalada && vertical && altoPantalla > 0 && altoPagina < altoPantalla - 1 ? altoPantalla : null);
