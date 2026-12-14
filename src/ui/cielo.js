// Diseño estilo Revolut (14/12/2026, SPEC 3.2): cielo de estrellas detrás del saldo, en la pantalla del grupo.
// Las estrellas derivan hacia la izquierda (velocidad medida en el vídeo de Revolut) y algunas parpadean. Solo en tema oscuro. Con movimiento reducido, quietas.
// Como en Revolut, alrededor del saldo queda un hueco ovalado sin estrellas: se apagan poco a poco al entrar, para que el número se lea limpio.
// La posición de cada estrella sale solo de la hora, así que al repintar la pantalla el cielo sigue donde estaba.

const CUANTAS = 220;
const DERIVA = 0.04;    // fracción del ancho por segundo que recorre la estrella más cercana (medido en el vídeo de Revolut)
const SUBIDA = 0.08;    // cuánto sube respecto a lo que avanza (casi en horizontal)
const PARPADEO = 0.7;   // cuánto baja el brillo de una estrella que parpadea
const MARGEN_X = 26;    // px que el hueco sobresale a los lados del texto del saldo
const MARGEN_Y = 18;    // y por arriba y por abajo
const BORDE = [0.85, 1.15]; // las estrellas empiezan a apagarse al 115 % del óvalo y desaparecen al 85 %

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
  // Como en Revolut: unas pocas grandes y claras, muchas diminutas y tenues, casi ninguna a medio brillo.
  const grande = fondo > 0.82;
  return {
    x: r(), y: r(), fondo,
    radio: grande ? 1 + (fondo - 0.82) * 4 : 0.45 + fondo * 0.35,
    brillo: grande ? 1 : 0.32 + fondo * 0.4,
    fase: r() * Math.PI * 2, ritmo: 1 + r() * 2, parpadea: r() < 0.3,
  };
});

const sinMovimiento = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
let lienzo = null;
let bucle = 0;

const suave = (a, b, v) => {
  const q = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

// El óvalo libre: rodea «Tu saldo», la cifra y la línea del total, medido en la pantalla (se adapta al largo del importe).
function hueco(c) {
  const textos = c.parentElement?.querySelectorAll('.heroe > :not(.acciones)');
  if (!textos?.length) return null;
  const base = c.getBoundingClientRect();
  let iz = Infinity, de = -Infinity, ar = Infinity, ab = -Infinity;
  for (const el of textos) {
    const b = el.getBoundingClientRect();
    if (!b.width) continue;
    // El ancho es el del texto, no el de la caja (que ocupa toda la fila).
    const rango = document.createRange();
    rango.selectNodeContents(el);
    const t = rango.getBoundingClientRect();
    iz = Math.min(iz, t.left); de = Math.max(de, t.right); ar = Math.min(ar, b.top); ab = Math.max(ab, b.bottom);
  }
  if (iz === Infinity) return null;
  return { cx: (iz + de) / 2 - base.left, cy: (ar + ab) / 2 - base.top, rx: (de - iz) / 2 + MARGEN_X, ry: (ab - ar) / 2 + MARGEN_Y };
}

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
  const h = hueco(c);
  for (const e of ESTRELLAS) {
    const avance = -s * DERIVA * (0.55 + e.fondo * 0.45); // hacia la izquierda
    const x = (((e.x + avance) % 1) + 1) % 1;
    const y = (((e.y - avance * SUBIDA) % 1) + 1) % 1;
    const px = x * ancho;
    const py = y * alto;
    const libre = h ? suave(BORDE[0], BORDE[1], Math.hypot((px - h.cx) / h.rx, (py - h.cy) / h.ry)) : 1;
    if (!libre) continue;
    d.globalAlpha = libre * e.brillo * (e.parpadea ? 1 - PARPADEO * (0.5 + 0.5 * Math.sin(s * e.ritmo + e.fase)) : 1);
    d.beginPath();
    d.arc(px, py, e.radio, 0, Math.PI * 2);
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
