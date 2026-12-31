// Piezas que usan todas las animaciones al leer un ticket (SPEC 3.49).
export { q, qa, espera, an, pon, OUT, MUEVE, MUELLE } from '../movimiento.js?v=0.9.58';

/** Lo que se cae: arranca despacio y coge velocidad. */
export const CAE = 'cubic-bezier(.55,0,.9,.5)';
export const azar = (a, b) => a + Math.random() * (b - a);
export const tope = (v, a, b) => Math.min(b, Math.max(a, v));
export const mezcla = (a, b, p) => a + (b - a) * p;
export const suave = (p) => { const x = tope(p, 0, 1); return x * x * (3 - 2 * x); };
/** ¿Es un color que no se ve? */
export const nada = (c) => !c || c === 'transparent' || /^rgba\(.*,\s*0\)$|\/\s*0\)$/.test(c);

/**
 * Dónde está cada línea del ticket, en puntos de la pantalla: su caja sin girar y el ángulo de la letra.
 * @typedef {{ x: number, w: number, cx: number, cy: number, h: number, ang: number }} Renglon
 * @param {import('../../domain/ticket-lector.js').Marca[]} lineas
 * @param {{ x?: number, y?: number, w: number, h: number }} P el sitio de la foto
 * @param {number} aire cuánto más alta que la letra es la caja
 * @returns {Renglon[]}
 */
export const enPantalla = (lineas, { x: X = 0, y: Y = 0, w: W, h: H }, aire) => lineas.map((l) => {
  const w = (l.x1 - l.x0) * W, x = X + l.x0 * W;
  return { x, w, cx: x + w / 2, cy: Y + ((l.yi + l.yd) / 2) * H, h: l.h * H * aire, ang: Math.atan2((l.yd - l.yi) * H, w) };
});

// Curvas para lo que se pinta fotograma a fotograma, iguales que las de los programas de motor.js. De 0 a 1.
export const io = (v) => { const x = tope(v, 0, 1); return x * x * x * (x * (x * 6 - 15) + 10); };
export const sale = (v) => 1 - (1 - tope(v, 0, 1)) ** 3;
export const muelle = (x) => (x <= 0 ? 0 : x >= 1 ? 1 : 1 - Math.exp(-6.5 * x) * Math.cos(8 * x) * (1 - x));
/** Lo claro que es un color, en la misma escala en que venga. */
export const luzDe = (c, i = 0) => c[i] * 0.3 + c[i + 1] * 0.59 + c[i + 2] * 0.11;
