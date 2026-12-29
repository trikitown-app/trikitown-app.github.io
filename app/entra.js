// Enlace único de descarga: decide a dónde va cada uno antes de pintar la página.
// - iPhone y iPad: a la App Store.
// - Android y ordenador: a la web, conservando lo que lleve la dirección (?lang=en).
// - Dentro de otra app (Instagram, TikTok…): se queda en la página, con los botones. En el iPhone esos navegadores pueden
//   dejar la App Store en blanco; en Android abren la web, pero desde ahí no se puede instalar.
{
  const ua = navigator.userAgent;
  const android = /Android/.test(ua);
  // El iPad se presenta como un Mac con pantalla táctil (igual que en features/instalar/instalar.js).
  const ios = !android && (/iPhone|iPad|iPod/.test(ua) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1));
  // Los navegadores de verdad del iPhone llevan «Safari/»; los de dentro de otra app, casi nunca. En Android los delata
  // «; wv)». Por si acaso, también por nombre.
  const sinNavegador = (ios && !/Safari\//.test(ua)) || (android && /; wv\)/.test(ua));
  const conNombre = /Instagram|FBAN|FBAV|musical_ly|TikTok|Bytedance|trill_|LinkedInApp|Snapchat/i.test(ua);
  const enOtraApp = (ios || android) && (sinNavegador || conNombre);

  // Mismas lenguas que lib/idioma.js: español, catalán, gallego y euskera en español; el resto, en inglés.
  const pedido = /[?&]lang=([a-z]{2})/i.exec(location.search)?.[1] ?? navigator.language ?? 'es';
  const raiz = document.documentElement;
  raiz.lang = /^(es|ca|gl|eu)/i.test(pedido) ? 'es' : 'en';
  if (android) raiz.classList.add('android');

  const web = `../${location.search}`;
  if (!enOtraApp) {
    raiz.classList.add('salta'); // la página solo se ve si el salto tarda o se vuelve atrás
    // La App Store se abre por encima y esta página se queda detrás: hay que esperar a que haya cargado entera. Saltar antes
    // corta la carga y deja una pantalla negra sin botones (visto en Safari y en Chromium el 29/12/2026).
    if (ios) addEventListener('load', () => location.replace('https://apps.apple.com/app/id6847200943'));
    else location.replace(web);
  } else {
    raiz.classList.add('dentro');
    addEventListener('DOMContentLoaded', () => {
      const pon = (id, a) => { document.getElementById(id).href = a; };
      pon('web', web);
      pon('sigue', web);
      // «intent:» pide a Android abrir la web en Chrome; si no lo tiene, sigue en esta misma app.
      const fuera = new URL(web, location.href);
      pon('chrome', `intent://${fuera.host}${fuera.pathname}${fuera.search}#Intent;scheme=${fuera.protocol.slice(0, -1)};package=com.android.chrome;S.browser_fallback_url=${encodeURIComponent(fuera.href)};end`);
      // Instagram no abre la App Store desde su navegador (visto en 2026). Esta dirección suya, sin documentar, pide abrir
      // el enlace fuera, en Safari, y allí esta misma página ya salta sola. Si deja de valer, queda la ayuda de debajo.
      if (ios && /Instagram/.test(ua)) pon('tienda', `instagram://extbrowser/?url=${encodeURIComponent(location.href)}`);
    });
  }
}
