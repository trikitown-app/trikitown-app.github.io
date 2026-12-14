// Diseño estilo Revolut (14/12/2026, SPEC 3.2): cielo de estrellas detrás del saldo, en la pantalla del grupo.
// Las estrellas derivan hacia la izquierda (velocidad medida en el vídeo de Revolut) y algunas parpadean. Solo en tema oscuro. Con movimiento reducido, quietas.
// La posición de cada estrella sale solo de la hora, así que al repintar la pantalla el cielo sigue donde estaba.

const CUANTAS = 150;
const DERIVA = 0.04;    // fracción del ancho por segundo que recorre la estrella más cercana (medido en el vídeo de Revolut)
const SUBIDA = 0.08;    // cuánto sube respecto a lo que avanza (casi en horizontal)
const PARPADEO = 0.7;   // cuánto baja el brillo de una estrella que parpadea

// Números al azar repetibles: el mismo cielo en cada visita.
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const r = azar(20261214);
const ESTRELLAS = Array.from({ length: CUANTAS }, () => {
  const fondo = r(); // 0 lejos (pequeña, tenue, lenta) … 1 cerca
  return { x: r(), y: r(), fondo, radio: 0.4 + fondo * fondo * 1.1, brillo: 0.25 + fondo * 0.75, fase: r() * Math.PI * 2, ritmo: 1 + r() * 2, parpadea: r() < 0.3 };
});

const sinMovimiento = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
let lienzo = null;
let bucle = 0;

function pinta(t) {
  const c = lienzo;
  const ancho = c.clientWidth;
  const alto = c.clientHeight;
  if (!ancho || !alto) return; // oculto (tema claro)
  const escala = Math.min(3, globalThis.devicePixelRatio || 1);
  if (c.width !== Math.round(ancho * escala) || c.height !== Math.round(alto * escala)) {
    c.width = Math.round(ancho * escala);
    c.height = Math.round(alto * escala);
  }
  const d = c.getContext('2d');
  d.setTransform(escala, 0, 0, escala, 0, 0);
  d.clearRect(0, 0, ancho, alto);
  d.fillStyle = getComputedStyle(c).color; // el color de las estrellas viene de tokens.css (--estrella)
  const s = t / 1000;
  for (const e of ESTRELLAS) {
    const avance = -s * DERIVA * (0.55 + e.fondo * 0.45); // hacia la izquierda
    const x = (((e.x + avance) % 1) + 1) % 1;
    const y = (((e.y - avance * SUBIDA) % 1) + 1) % 1;
    d.globalAlpha = e.brillo * (e.parpadea ? 1 - PARPADEO * (0.5 + 0.5 * Math.sin(s * e.ritmo + e.fase)) : 1);
    d.beginPath();
    d.arc(x * ancho, y * alto, e.radio, 0, Math.PI * 2);
    d.fill();
  }
}

function paso(t) {
  bucle = 0;
  if (!lienzo?.isConnected) return (lienzo = null);
  pinta(t);
  if (!sinMovimiento.matches && !document.hidden) bucle = requestAnimationFrame(paso);
}

/** Enciende el cielo que haya en `raiz` (un `canvas.cielo`). Se llama tras cada repintado de la pantalla. */
export function enciendeCielo(raiz) {
  lienzo = raiz?.querySelector('canvas.cielo') ?? null;
  if (lienzo && !bucle) bucle = requestAnimationFrame(paso);
}

if (typeof document !== 'undefined') {
  // Al volver a la app, o si cambia la opción de movimiento, se retoma (o se deja quieto).
  const retoma = () => lienzo && !bucle && (bucle = requestAnimationFrame(paso));
  document.addEventListener('visibilitychange', retoma);
  sinMovimiento.addEventListener?.('change', retoma);
}
