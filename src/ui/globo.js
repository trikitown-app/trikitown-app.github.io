// El mundo visto de lejos (22/12/2026, lo pide Luis): al alejar más allá del mapa plano, el mapa se enrolla sobre una esfera
// y pasa a ser un globo que se gira con el dedo. Es el mismo dibujo de mundo.js: cada punto va de su sitio en el plano a su sitio
// en la esfera según `g`, de 0 (plano) a 1 (globo). Sin WebGL: unos miles de puntos por fotograma, en el mismo lienzo.
import { aligera } from './mundo.js?v=0.9.46';

const ANCHO_MUNDO = 1000;
/** Unidades del mundo por radián: el mapa es un Mercator de 1000 de ancho con el ecuador en 500. */
export const RAD = ANCHO_MUNDO / (2 * Math.PI);
export const aLat = (y) => 2 * Math.atan(Math.exp((500 - y) / RAD)) - Math.PI / 2;
export const aY = (lat) => 500 - RAD * Math.log(Math.tan(Math.PI / 4 + lat / 2));

/** El mapa plano acaba en el sur de América. En el globo se ve también la Antártida: longitud y latitud, de Natural Earth 1:110m (dominio público). */
const ANTARTIDA = [[-180,-84.7,-170,-83.9,-148.5,-85.6,-142.9,-84.6,-153.6,-83.7,-156.8,-81.1,-150.6,-81.3,-146.8,-79.9,-155.3,-79.1,-158.4,-76.9,-151.3,-77.4,-146.1,-76.5,-146.2,-75.4,-135.2,-74.3,-113.9,-73.7,-112.3,-74.7,-100.6,-75.3,-103.7,-72.6,-96.3,-73.6,-90.1,-73.3,-89.2,-72.6,-81.5,-73.9,-80.3,-73.1,-76.2,-74,-68,-72.8,-67.3,-66.9,-63,-64.6,-57.8,-63.3,-57.6,-63.9,-62,-64.8,-62.1,-66.2,-65.5,-67.6,-61.8,-70.7,-60.8,-73.7,-70.6,-76.6,-77.2,-76.7,-73.7,-77.9,-77.9,-78.4,-78,-79.2,-63.3,-81.7,-58.2,-83.2,-49.8,-81.7,-42.8,-82.1,-40.8,-81.4,-28.6,-80.3,-29.7,-79.3,-35.6,-79.5,-35.8,-78.3,-28.9,-76.7,-17.5,-75.1,-16.1,-73.5,-11,-71.5,-7.4,-71.7,-6.9,-70.9,-0.2,-71.6,7.7,-69.9,10.8,-70.8,13.4,-70,18.2,-69.9,22.6,-70.7,27.1,-70.5,33.9,-68.5,38.6,-69.8,42,-68.6,53.6,-65.9,56.4,-66,61.4,-68,64.1,-67.4,68.9,-67.9,67.9,-71.9,69.9,-72.3,73.9,-69.9,77.6,-69.5,82.8,-67.2,86.8,-67.1,88,-66.2,89.7,-67.1,99.7,-67.2,102.8,-65.6,106.2,-66.9,113.6,-65.9,119.8,-67.3,123.2,-66.5,134.8,-66.2,135.1,-65.3,136.6,-66.8,145.5,-66.9,148.8,-68.4,154.3,-68.6,170.5,-71.4,169.3,-73.7,164.2,-75.5,167,-78.8,161.8,-79.2,159.8,-80.9,-180,-84.7]];

const PASO = 9; // un lado más largo (la frontera de Canadá) se parte, para que siga la curva de la esfera
/** Un contorno como lista de [x, y, ux, uy, uz]: su sitio en el plano y en la esfera de radio 1. */
function enEsfera(p) {
  const q = [];
  const pon = (x, y) => { const lat = aLat(y), lon = (x - 500) / RAD, c = Math.cos(lat); q.push(x, y, c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat)); };
  for (let i = 0; i < p.length; i += 2) {
    const x = p[i], y = p[i + 1], j = (i + 2) % p.length, n = Math.ceil(Math.hypot(p[j] - x, p[j + 1] - y) / PASO) || 1;
    for (let s = 0; s < n; s++) pon(x + ((p[j] - x) * s) / n, y + ((p[j + 1] - y) * s) / n);
  }
  return new Float32Array(q);
}
/** Cada parte, con su centro y lo que abarca: así las que están detrás se saltan enteras. */
function parte(iso, puntos) {
  const n = puntos.length / 5, c = [0, 0, 0];
  let x0 = Infinity, x1 = -Infinity;
  for (let i = 0; i < puntos.length; i += 5) {
    for (let j = 0; j < 3; j++) c[j] += puntos[i + 2 + j] / n;
    x0 = Math.min(x0, puntos[i]); x1 = Math.max(x1, puntos[i]);
  }
  const m = Math.hypot(...c) || 1, [a, b, d] = c.map((v) => v / m);
  let cos = 1;
  for (let i = 0; i < puntos.length; i += 5) cos = Math.min(cos, puntos[i + 2] * a + puntos[i + 3] * b + puntos[i + 4] * d);
  return { iso, puntos, x: (x0 + x1) / 2, a, b, d, radio: Math.acos(Math.max(-1, cos)) };
}

/** Prepara las partes de cada país para la esfera, una sola vez. `m`: lo que da `preparaMundo`. */
export function preparaGlobo(m) {
  if (m.globo) return m.globo;
  const hechas = [[0.7, 0], [1.7, 0.012]].map(([salto, minimo]) => {
    const out = [];
    for (const [iso, p] of m.paises) for (const t of p.partes) {
      if (t.length < 6) continue;
      const q = aligera(t, salto);
      const una = parte(iso, enEsfera(q.length < 6 ? t.slice(0, 6) : q));
      if (una.radio >= minimo || p.partes.length === 1) out.push(una);
    }
    for (const t of ANTARTIDA) {
      const xy = [];
      for (let i = 0; i < t.length; i += 2) xy.push(500 + (t[i] * Math.PI * RAD) / 180, aY((t[i + 1] * Math.PI) / 180));
      out.push({ ...parte('AQ', enEsfera(xy)), solo: true }); // en el plano no está: aparece con el globo
    }
    return out;
  });
  return (m.globo = { fino: hechas[0], ligero: hechas[1] });
}

/**
 * Desde dónde se mira.
 * @param {{ g: number, k: number, cx: number, cy: number, r: number, x: number, y: number }} v
 *   `g`: de plano (0) a globo (1); `k`: píxeles por unidad en el plano; `cx`, `cy`: el punto del mundo que queda en el centro;
 *   `r`: radio del globo; `x`, `y`: dónde está el centro en la pantalla
 */
export function mira(v) {
  const lat = aLat(v.cy), lon = (v.cx - 500) / RAD;
  return { ...v, sf: Math.sin(lat), cf: Math.cos(lat), sl: Math.sin(lon), cl: Math.cos(lon) };
}
/** Cuántas veces hay que dar la vuelta al mundo para que `x` quede cerca del centro. */
const vuelta = (v, x) => Math.round((v.cx - x) / ANCHO_MUNDO) * ANCHO_MUNDO;

/** Dónde cae un punto del mundo: [x, y, z]. Con `z` negativa está al otro lado y se queda en el borde. */
export function proyecta(v, x, y) {
  const lat = aLat(y), lon = (x - 500) / RAD, c = Math.cos(lat);
  return cae(v, x + vuelta(v, x), y, c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat));
}
function cae(v, x, y, ux, uy, uz) {
  const q = ux * v.cl + uy * v.sl;
  let a = uy * v.cl - ux * v.sl, b = v.cf * uz - v.sf * q;
  const z = v.sf * uz + v.cf * q;
  if (z < 0) { const h = Math.hypot(a, b) || 1; a /= h; b /= h; }
  const px = v.x + (x - v.cx) * v.k, py = v.y + (y - v.cy) * v.k;
  return [px + (v.x + a * v.r - px) * v.g, py + (v.y - b * v.r - py) * v.g, z];
}
/** Píxeles por unidad del mundo en el centro. */
export const escala = (v) => v.k + ((v.r * v.cf) / RAD - v.k) * v.g;

/** El punto del mundo que hay en un punto de la pantalla, o null si cae fuera del globo. */
export function desproyecta(v, px, py) {
  if (v.g >= 1) {
    const a = (px - v.x) / v.r, b = (v.y - py) / v.r, d = a * a + b * b;
    if (d > 1) return null;
    const z = Math.sqrt(1 - d), uz = v.sf * z + v.cf * b, q = v.cf * z - v.sf * b;
    return { x: v.cx + Math.atan2(a, q) * RAD, y: aY(Math.asin(Math.max(-0.9999, Math.min(0.9999, uz)))) };
  }
  // A medio enrollar no hay fórmula: se busca desde el centro, corrigiendo lo que falta.
  const p = { x: v.cx + (px - v.x) / v.k, y: v.cy + (py - v.y) / v.k };
  if (v.g <= 0) return p;
  const e = escala(v);
  for (let i = 0; i < 12; i++) {
    const [x, y] = proyecta(v, p.x, p.y);
    p.x += ((px - x) / e) * 0.8; p.y = Math.min(960, Math.max(40, p.y + ((py - y) / e) * 0.8));
  }
  const [x, y, z] = proyecta(v, p.x, p.y);
  return z > 0 && Math.hypot(px - x, py - y) < 24 ? p : null;
}

let cola = new Float32Array(4096), tapado = new Uint8Array(2048); // donde se deja cada contorno antes de pasarlo al trazo
/** Añade una parte al trazo. Lo que está detrás se recoge en el borde. Con `costa`, su línea va aparte y solo por delante:
 *  si no, el borde del globo se repasaría con la costa de lo que asoma. */
function traza(trazo, p, v, mas, costa = null) {
  const { puntos } = p, n = puntos.length / 5;
  if (cola.length < n * 2) { cola = new Float32Array(n * 2); tapado = new Uint8Array(n); }
  const { cl, sl, sf, cf, r, k, g, cx, cy, x: vx, y: vy } = v, llano = 1 - g;
  for (let i = 0, j = 0; j < puntos.length; i += 2, j += 5) {
    const ux = puntos[j + 2], uy = puntos[j + 3], uz = puntos[j + 4], q = ux * cl + uy * sl;
    let a = uy * cl - ux * sl, b = cf * uz - sf * q;
    if (sf * uz + cf * q < 0) { const h = Math.hypot(a, b) || 1; a /= h; b /= h; if (costa) tapado[i >> 1] = 1; } else if (costa) tapado[i >> 1] = 0;
    cola[i] = vx + a * r * g + (llano ? (puntos[j] + mas - cx) * k * llano : 0);
    cola[i + 1] = vy - b * r * g + (llano ? (puntos[j + 1] - cy) * k * llano : 0);
  }
  trazo.moveTo(cola[0], cola[1]);
  for (let i = 2; i < n * 2; i += 2) trazo.lineTo(cola[i], cola[i + 1]);
  trazo.closePath();
  if (costa) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n;
    if (tapado[i] || tapado[j]) continue;
    if (!i || tapado[i - 1]) costa.moveTo(cola[2 * i], cola[2 * i + 1]);
    costa.lineTo(cola[2 * j], cola[2 * j + 1]);
  }
}
/** A qué lado está una parte: 1, entera delante; -1, entera detrás; 0, en el borde. */
function lado(p, v) {
  const a = Math.asin(Math.max(-1, Math.min(1, v.sf * p.d + v.cf * (p.a * v.cl + p.b * v.sl))));
  return a > p.radio ? 1 : a < -p.radio ? -1 : 0;
}

const MERIDIANOS = Array.from({ length: 12 }, (_, i) => i * 30 - 180), PARALELOS = [-60, -30, 0, 30, 60];
let red = null;
/** Meridianos y paralelos, cada 30 grados: lo que hace ver que gira. */
function redEnEsfera() {
  if (red) return red;
  const linea = (n, f) => new Float32Array(Array.from({ length: n + 1 }, (_, i) => { const [lon, lat] = f(i / n).map((x) => (x * Math.PI) / 180), c = Math.cos(lat); return [c * Math.cos(lon), c * Math.sin(lon), Math.sin(lat)]; }).flat());
  return (red = [...MERIDIANOS.map((m) => linea(30, (t) => [m, -80 + 160 * t])), ...PARALELOS.map((p) => linea(72, (t) => [-180 + 360 * t, p]))]);
}

/**
 * Pinta el globo, o el mapa a medio enrollar.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ m: object, v: ReturnType<typeof mira>, dpr: number, c: Record<string, string>, mios: string[], alfa: (iso: string) => number, toca?: string|null, ligero?: boolean }} o
 */
export function pintaGlobo(ctx, { m, v, dpr, c, mios, alfa, toca = null, ligero = false }) {
  const { g, r, x, y } = v, partes = preparaGlobo(m)[ligero ? 'ligero' : 'fino'], suyo = new Set(mios);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.lineJoin = 'round';
  const bola = r * (1 + (1 - g) * 0.5); // mientras se enrolla, el mar llega desde fuera
  const disco = () => { ctx.beginPath(); ctx.arc(x, y, bola, 0, 7); };
  const nada = (color) => color.replace(/rgba?\(([^,)]+),([^,)]+),([^,)]+)(,[^)]+)?\)/, 'rgba($1,$2,$3, 0)'); // el mismo color sin tinta: `transparent` es negro y ensucia el degradado
  const luz = (dentro, fuera, x0, y0, r0, r1) => { const d = ctx.createRadialGradient(x0, y0, r0, x, y, r1); d.addColorStop(0, dentro); d.addColorStop(1, fuera); return d; };
  // El aire que lo rodea y el mar, con la luz arriba a la izquierda.
  ctx.globalAlpha = g * g;
  ctx.fillStyle = luz(c['globo-aire'], nada(c['globo-aire']), x, y, bola * 0.96, bola * 1.16);
  ctx.beginPath(); ctx.arc(x, y, bola * 1.16, 0, 7); ctx.fill();
  ctx.globalCompositeOperation = 'destination-out'; // el aire no se ve a través del mar
  ctx.fillStyle = '#000';
  disco(); ctx.fill();
  ctx.globalCompositeOperation = 'source-over';
  ctx.fillStyle = luz(c['globo-luz'], c['globo-mar'], x - bola * 0.35, y - bola * 0.45, 0, bola);
  disco(); ctx.fill();
  if (g > 0.3) {
    ctx.globalAlpha = (g - 0.3) / 0.7;
    ctx.strokeStyle = c['globo-red'];
    ctx.lineWidth = 0.7;
    ctx.beginPath();
    for (const l of redEnEsfera()) {
      let sigue = false;
      for (let i = 0; i < l.length; i += 3) {
        const q = l[i] * v.cl + l[i + 1] * v.sl;
        if (v.sf * l[i + 2] + v.cf * q < 0) { sigue = false; continue; }
        const px = x + (l[i + 1] * v.cl - l[i] * v.sl) * bola, py = y - (v.cf * l[i + 2] - v.sf * q) * bola;
        if (sigue) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        sigue = true;
      }
    }
    ctx.stroke();
  }
  // La tierra. Lo que mira hacia el otro lado se apaga mientras se enrolla.
  const capa = () => ({ entero: new Path2D(), asoma: new Path2D(), costa: new Path2D() });
  const tierra = capa(), lejos = capa(), sur = capa(), pais = new Map();
  for (const p of partes) {
    const donde = lado(p, v), mas = vuelta(v, p.x);
    if (donde < 0 && g > 0.6) continue;
    const pon = (c) => (donde ? traza(c.entero, p, v, mas) : traza(c.asoma, p, v, mas, c.costa));
    if (p.solo) { if (g > 0.85) pon(sur); continue; }
    pon(donde < 0 ? lejos : tierra);
    if (donde < 0 || !suyo.has(p.iso)) continue;
    if (!pais.has(p.iso)) pais.set(p.iso, capa());
    pon(pais.get(p.iso));
  }
  const rellena = (c) => { ctx.fill(c.entero); ctx.fill(c.asoma); }, repasa = (c) => { ctx.stroke(c.entero); ctx.stroke(c.costa); };
  const pinta = (t, a) => {
    if (a <= 0) return;
    ctx.globalAlpha = a;
    ctx.fillStyle = c.tierra; rellena(t);
    ctx.globalAlpha = a * g; ctx.fillStyle = c['globo-tierra']; rellena(t);
    if (ligero) return;
    ctx.globalAlpha = a; ctx.strokeStyle = c.costa; ctx.lineWidth = 0.6; repasa(t);
  };
  pinta(lejos, 1 - g / 0.6);
  pinta(sur, (g - 0.85) / 0.15);
  pinta(tierra, 1);
  const mio = [...pais].map(([iso, t]) => [iso, t, alfa(iso)]);
  ctx.strokeStyle = c['mio-halo'];
  ctx.lineWidth = 9 - 3 * g;
  for (const [, t, a] of mio) { ctx.globalAlpha = a; repasa(t); }
  ctx.strokeStyle = c['mio-costa'];
  ctx.lineWidth = 0.8;
  for (const [iso, t, a] of mio) {
    ctx.globalAlpha = a;
    ctx.fillStyle = iso === toca ? c['mio-toca'] : c.mio;
    rellena(t);
    repasa(t);
  }
  // La sombra del lado que no recibe luz: es lo que lo hace redondo.
  ctx.globalAlpha = g;
  ctx.fillStyle = luz(nada(c['globo-sombra']), c['globo-sombra'], x - bola * 0.4, y - bola * 0.5, bola * 0.35, bola * 1.02);
  disco(); ctx.fill();
  ctx.globalAlpha = 1;
}
