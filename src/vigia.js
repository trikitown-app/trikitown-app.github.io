// Si la app no llega a arrancar, lo dice en vez de quedarse en negro (SPEC 6, 14/12/2026).
// Pasa si el móvil no consigue descargar alguna pieza (sin conexión, o justo mientras se publica una versión).
// Script clásico y no módulo: tiene que funcionar aunque fallen los módulos de la app.
(() => {
  let puesto = false;
  const avisa = () => {
    if (puesto || window.trikiArrancada) return;
    puesto = true;
    const caja = document.createElement('div');
    caja.className = 'fallo-carga';
    caja.setAttribute('role', 'alert');
    // Mismo idioma que la app (lib/idioma.js), sin poder importarlo: si la app no carga, idioma.js tampoco.
    let guardado = null; try { guardado = localStorage.getItem('trikitown.idioma'); } catch {}
    const en = !/^(es|ca|gl|eu)/i.test(/[?&]lang=(\w\w)/.exec(location.search)?.[1] || guardado || navigator.language || 'es');
    caja.innerHTML = en
      ? '<p><b>TrikiTown couldn’t load</b></p><p>Check your connection and try again.</p><button type="button">Try again</button>'
      : '<p><b>No se ha podido cargar TrikiTown</b></p><p>Revisa la conexión y vuelve a intentarlo.</p><button type="button">Reintentar</button>';
    caja.querySelector('button').addEventListener('click', () => location.reload());
    document.body.append(caja);
  };
  // Un módulo que no se descarga avisa en su etiqueta <script>; el error no sube, así que se escucha en la captura.
  addEventListener('error', (ev) => { if (ev.target instanceof HTMLScriptElement) avisa(); }, true);
  // Y si a los 15 segundos no ha arrancado (por ejemplo, un fallo al ejecutarse), también.
  addEventListener('load', () => setTimeout(avisa, 15000));
})();
