// Recibe los datos de la dirección antigua (luiszaorzoso98-max.github.io/trikitown), que el 14/12/2026
// pasó a trikitown-app.github.io. Para el navegador son dos webs distintas que no comparten datos:
// la página de reenvío de la antigua manda aquí, una sola vez, la sesión y los datos del dispositivo
// en la dirección (#traspaso=…), y este script los guarda antes de que arranque la app.
// Script clásico y no módulo: corre en la cabecera, antes que tema.js, Supabase y la app.
// Solo se acepta si se llega desde la dirección antigua, y nunca pisa lo que ya hay aquí. DECISIONS «Dirección sin el nombre de Luis».
(() => {
  const ORIGEN = 'https://luiszaorzoso98-max.github.io/';
  const MARCA = '#traspaso=';
  if (!location.hash.startsWith(MARCA)) return;
  const valor = location.hash.slice(MARCA.length);
  history.replaceState(history.state, '', location.pathname + location.search);
  if (!document.referrer.startsWith(ORIGEN)) return;
  try {
    const b64 = valor.replace(/-/g, '+').replace(/_/g, '/');
    const texto = decodeURIComponent(escape(atob(b64)));
    const datos = JSON.parse(texto);
    if (!datos || typeof datos !== 'object') return;
    const valida = (k) => k === 'trikitown-v1' || /^sb-[a-z0-9]+-auth-token$/.test(k);
    for (const [k, v] of Object.entries(datos)) {
      if (valida(k) && typeof v === 'string' && localStorage.getItem(k) === null) localStorage.setItem(k, v);
    }
  } catch {
    // Si algo falla, la app arranca como la primera vez; los datos siguen en la dirección antigua.
  }
})();
