// ¿Se está usando dentro de la app de iPhone? Allí la web se sirve como trikitown://app/ (docs/STACK.md, sección 9),
// así que los enlaces que salen de la app (invitar, correos, política) apuntan a la web publicada.

/** Dirección pública de la web. */
export const WEB = 'https://luiszaorzoso98-max.github.io/trikitown/';

/** @param {string} protocolo el de `location`, para poder probarlo */
export const esProtocoloApp = (protocolo) => protocolo === 'trikitown:';

/** Cierto dentro de la app de iPhone. */
export const esApp = typeof location !== 'undefined' && esProtocoloApp(location.protocol);

/**
 * Dirección de la web para enlaces que se comparten o a los que se vuelve: dentro de la app, la publicada;
 * en el navegador, la de la página actual, sin `index.html`.
 * @param {{ protocol: string, origin: string, pathname: string }} [l]
 */
export const baseWeb = (l = location) => (esProtocoloApp(l.protocol) ? WEB : `${l.origin}${l.pathname.replace(/index\.html$/, '')}`);
