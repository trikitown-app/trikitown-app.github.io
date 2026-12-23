// Volver a la pantalla anterior deslizando desde el borde izquierdo, además del botón de arriba (22/12/2026).
// La pantalla va pegada al dedo y la de detrás asoma debajo; al soltar, o se va del todo o vuelve a su sitio.
// Hace falta porque la app del iPhone no tiene el gesto del navegador (VistaWeb.swift lo apaga: la app lleva su historial).
// Donde sí lo hay (Safari, Android) manda él: al empezar corta el toque (touchcancel) y este se retira.

import { variosDedos } from './dedos.js?v=0.9.42';

export const BORDE = 30; // px desde la izquierda en los que puede empezar
const PARTE = 0.35; // de la pantalla: soltando más allá, vuelve
const RAPIDO = 0.25; // px/ms: un gesto corto y con ganas también vuelve
const RATO = 100; // ms del final con los que se mide la velocidad: con el dedo parado al soltar, no hay
const ASOMA = 22; // % que la pantalla de detrás está metida a la izquierda (.view.back)
const TENUE = 0.4; // y lo apagada que está

/** Lo que es el toque según lo que lleva movido: `null`, aún no se sabe; `false`, otra cosa (scroll, hacia la izquierda). */
export function esVolver(dx, dy) {
  if (Math.hypot(dx, dy) < 6) return null;
  return dx > 0 && dx > 1.2 * Math.abs(dy);
}

/** La velocidad al soltar, en px/ms, con los últimos `pasos` del dedo: `[hora, dx]`. */
export function velocidad(pasos, ahora) {
  const ultimos = pasos.filter(([h]) => ahora - h <= RATO);
  const [h, dx] = ultimos[0] ?? [];
  return ultimos.length > 1 ? (ultimos.at(-1)[1] - dx) / Math.max(1, ahora - h) : 0;
}

/** Si al soltar se vuelve. `v`, en px/ms, es negativa si el dedo ya iba de regreso al borde. */
export function seVuelve(dx, v, ancho) {
  if (v < -0.1) return false;
  return dx > ancho * PARTE || (v > RAPIDO && dx > 24);
}

/**
 * @param {HTMLElement} app
 * @param {{ detras: () => HTMLElement|null, vuelve: () => void }} o `detras` da la pantalla a la que se vuelve, o
 * `null` si ahora no se puede (sin botón de volver, con un panel o la guía delante); `vuelve` hace lo que el botón.
 */
export function enciendeVolver(app, { detras, vuelve }) {
  const quieta = matchMedia('(prefers-reduced-motion: reduce)');
  const pantallas = [...app.querySelectorAll('.view')];
  let t = null; // el toque que ha empezado en el borde
  let yendo = false; // ya se ha soltado y falta que llegue el cambio de pantalla
  let seguro = 0;

  const enBorde = (x) => x < app.getBoundingClientRect().left + BORDE;

  /** Quita lo puesto a mano: cada pantalla va, con su transición, a donde dice su clase. */
  function coloca() {
    if (!t?.activo && !yendo) return;
    clearTimeout(seguro);
    yendo = false;
    if (t) t.activo = false;
    for (const p of pantallas) for (const x of ['transition', 'transform', 'opacity', 'willChange']) p.style[x] = '';
    // Las de más atrás siguen tapadas hasta que acabe: si no, se verían a través de la que llega.
    setTimeout(() => !t?.activo && pantallas.forEach((p) => (p.style.visibility = '')), 450);
  }

  function pon(k) {
    const { actual, otra } = t;
    if (quieta.matches) {
      // Con «reducir movimiento» las pantallas se funden en el sitio (final de app.css).
      actual.style.opacity = String(1 - k);
      otra.style.opacity = '1';
      return;
    }
    actual.style.transform = `translateX(${k * 100}%)`;
    otra.style.transform = k < 1 ? `translateX(${(k - 1) * ASOMA}%)` : 'none';
    otra.style.opacity = String(TENUE + (1 - TENUE) * k);
  }

  function empieza() {
    t.activo = true;
    t.ancho = t.actual.offsetWidth || 1;
    for (const p of pantallas) p.style.visibility = p === t.actual || p === t.otra ? '' : 'hidden';
    for (const p of [t.actual, t.otra]) {
      p.style.transition = 'none';
      p.style.willChange = 'transform, opacity';
    }
  }

  function mueve(ev) {
    if (!t) return;
    if (ev.touches.length > 1 || variosDedos()) return deja(); // con dos dedos no se desliza nada
    const d = ev.touches[0];
    const dx = d.clientX - t.x;
    if (!t.activo) {
      const si = esVolver(dx, d.clientY - t.y);
      if (si === null) return;
      if (!si || !ev.cancelable || detras() !== t.otra) return deja();
      empieza();
    }
    ev.preventDefault(); // ni scroll ni clic al levantar
    t.dx = dx;
    t.pasos.push([ev.timeStamp, dx]);
    if (t.pasos.length > 24) t.pasos.shift();
    pon(Math.min(1, Math.max(0, dx / t.ancho)));
  }

  function suelta(ev) {
    if (!t) return;
    if (!t.activo) return deja();
    if (!seVuelve(t.dx, velocidad(t.pasos, ev.timeStamp), t.ancho)) return deja();
    // Acaba de irse ya, sin esperar al historial: cuando llega el cambio, cada una está yendo a su sitio definitivo.
    for (const p of [t.actual, t.otra]) p.style.transition = '';
    pon(1);
    const { actual } = t;
    olvida();
    yendo = true;
    vuelve();
    if (actual.classList.contains('on')) seguro = setTimeout(coloca, 700); // aún no ha cambiado: lo hará popstate
    else coloca();
  }

  /** Deja el toque: si la pantalla se había movido, vuelve a su sitio. */
  function deja() {
    coloca();
    olvida();
  }
  function olvida() {
    if (!t) return;
    t.donde.removeEventListener('touchmove', mueve);
    t.donde.removeEventListener('touchend', suelta);
    t.donde.removeEventListener('touchcancel', deja);
    t = null;
  }

  document.addEventListener('touchstart', (ev) => {
    if (t) return deja(); // otro dedo
    const d = ev.touches[0];
    if (yendo || ev.touches.length > 1 || !enBorde(d.clientX)) return;
    const otra = detras();
    const actual = app.querySelector('.view.on');
    // En la pantalla o, en una tableta, en el margen que queda a su izquierda.
    if (!otra || !actual || (app.contains(ev.target) && !actual.contains(ev.target))) return;
    t = { x: d.clientX, y: d.clientY, dx: 0, pasos: [[ev.timeStamp, 0]], actual, otra, activo: false, donde: ev.target };
    // En lo que se ha tocado, y no en la pantalla: si llega un cambio y se repinta con el dedo puesto, solo eso se entera.
    t.donde.addEventListener('touchmove', mueve, { passive: false });
    t.donde.addEventListener('touchend', suelta);
    t.donde.addEventListener('touchcancel', deja);
  }, { passive: true });
  // iOS decide al apoyar el dedo si el gesto se podrá parar, y solo mira lo que ya escuchaba: esto se lo dice. En Inicio no hace falta.
  for (const p of pantallas) if (p.id !== 'v-inicio') p.addEventListener('touchmove', () => {}, { passive: false });

  return {
    /** Si un toque en esa `x` es para volver: las filas que se deslizan se lo dejan. */
    suyo: (x) => enBorde(x) && !!detras(),
    /** Si el cambio de pantalla que llega es el de este gesto. */
    yendo: () => yendo,
    coloca,
  };
}
