// Piezas comunes de las imágenes para recordar (SPEC 3.32): papel, luz, sombra, grano, sellos y texto que cabe,
// en un lienzo de 1080 × 1080. Los colores son los de la marca, iguales en los dos temas: son piezas para enviar.
// Sin ctx.filter: el motor del iPhone no lo tiene.
import { txt, locale } from '../../../lib/idioma.js?v=0.9.54';

export const LADO = 1080;
export const C = { noche: '#0B0C0F', papel: '#F2F1EC', lila: '#8C9EFF', tinta: '#4F62DB', coral: '#FF6E6E', rojo: '#C93535', verde: '#5FD4A8' };
export const SORA = 'Sora, system-ui, sans-serif';
export const SIS = '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, "Roboto Mono", "Droid Sans Mono", monospace';
export const SERIF = 'ui-serif, "New York", Georgia, "Noto Serif", serif';

/** En mayúsculas, en el idioma de la app. */
export const may = (s) => s.toLocaleUpperCase(locale());

/** Azar con semilla: la misma escena sale siempre igual. */
export function azar(s) {
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function lienzo(w, h) {
  const c = document.createElement('canvas');
  c.width = Math.ceil(w);
  c.height = Math.ceil(h);
  return c;
}
let losa = null;
/** Un cuadrado de ruido gris, para el grano y las manchas del papel. */
function ruido() {
  if (losa) return losa;
  losa = lienzo(256, 256);
  const x = losa.getContext('2d'), d = x.createImageData(256, 256), r = azar(7);
  for (let i = 0; i < d.data.length; i += 4) {
    const v = 128 + (r() + r() + r() - 1.5) * 120;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = v;
    d.data[i + 3] = 255;
  }
  x.putImageData(d, 0, 0);
  return losa;
}
/** Grano sobre lo que haya en la zona. `escala` grande = manchas; 1 = grano de foto. */
export function grano(ctx, fuerza = 0.1, x = 0, y = 0, w = LADO, h = LADO, escala = 1, modo = 'overlay') {
  ctx.save();
  ctx.globalAlpha = fuerza;
  ctx.globalCompositeOperation = modo;
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.translate(x, y);
  ctx.scale(escala, escala);
  ctx.fillStyle = ctx.createPattern(ruido(), 'repeat');
  ctx.fillRect(0, 0, w / escala, h / escala);
  ctx.restore();
}
/** Degradado con muchas paradas y curva suave, para que no se vean escalones. */
export function luz(ctx, colores, x0, y0, x1, y1) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  colores.forEach((c, i) => g.addColorStop(i / (colores.length - 1), c));
  return g;
}
export function foco(ctx, x, y, r, dentro, fuera = 'transparent', medio = null) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, dentro);
  if (medio) g.addColorStop(0.5, medio);
  g.addColorStop(1, fuera);
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}
export function rect(w, h, r = 0) {
  const p = new Path2D();
  r ? p.roundRect(-w / 2, -h / 2, w, h, r) : p.rect(-w / 2, -h / 2, w, h);
  return p;
}
/**
 * Una hoja de papel centrada en (x, y): dos sombras, textura y luz. `dibuja` pinta lo impreso con el origen en su centro.
 * @param {{ x: number, y: number, w: number, h: number, giro?: number, color?: string, forma?: Path2D, sombra?: number, arruga?: number }} o
 */
export function hoja(ctx, o, dibuja) {
  const { x, y, w, h, giro = 0, color = '#FBFAF6', forma = rect(w, h, 3), sombra = 1, arruga = 0.5 } = o;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((giro * Math.PI) / 180);
  for (const [dy, b, a] of [[34, 60, 0.38], [6, 12, 0.3]]) {
    ctx.save();
    ctx.shadowColor = `rgb(0 0 0 / ${a * sombra})`;
    ctx.shadowBlur = b;
    ctx.shadowOffsetX = dy * 0.35;
    ctx.shadowOffsetY = dy;
    ctx.fillStyle = color;
    ctx.fill(forma);
    ctx.restore();
  }
  ctx.save();
  ctx.clip(forma);
  ctx.fillStyle = color;
  ctx.fillRect(-w / 2 - 40, -h / 2 - 40, w + 80, h + 80);
  grano(ctx, 0.1 * arruga, -w / 2, -h / 2, w, h, 2.6, 'multiply');
  grano(ctx, 0.22 * arruga, -w / 2, -h / 2, w, h, 70, 'soft-light');
  grano(ctx, 0.26, -w / 2, -h / 2, w, h, 1, 'soft-light');
  dibuja?.(ctx);
  ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .20)', 'rgb(255 255 255 / 0)', 'rgb(0 0 0 / .10)'], -w / 2, -h / 2, w / 2, h / 2);
  ctx.fillRect(-w / 2 - 40, -h / 2 - 40, w + 80, h + 80);
  ctx.restore();
  ctx.restore();
}
/** Una doblez: sombra a un lado y luz al otro. */
export function doblez(ctx, x0, y0, x1, y1, fuerza = 1) {
  const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy), nx = -dy / l, ny = dx / l, k = 34;
  const g = ctx.createLinearGradient(x0 - nx * k, y0 - ny * k, x0 + nx * k, y0 + ny * k);
  g.addColorStop(0, 'rgb(0 0 0 / 0)');
  g.addColorStop(0.49, `rgb(0 0 0 / ${0.13 * fuerza})`);
  g.addColorStop(0.51, `rgb(255 255 255 / ${0.55 * fuerza})`);
  g.addColorStop(1, 'rgb(255 255 255 / 0)');
  ctx.save();
  ctx.strokeStyle = g;
  ctx.lineWidth = 2 * k;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.restore();
}
export const fuente = (peso, tam, familia) => `${peso} ${tam}px ${familia}`;
/** Escribe una línea que cabe siempre: encoge la letra antes que cortar. Devuelve el tamaño usado. */
export function pon(ctx, s, x, y, { peso = 600, tam = 40, familia = SORA, ancho = 900, color = C.noche, lado = 'center', aire = 0, min = 0.34 } = {}) {
  let t = tam;
  const mide = () => {
    ctx.font = fuente(peso, t, familia);
    ctx.letterSpacing = `${aire * t}px`;
    return ctx.measureText(s).width;
  };
  while (mide() > ancho && t > tam * min) t -= Math.max(1, tam * 0.02);
  let u = s;
  while (u && ctx.measureText(u === s ? s : `${u}…`).width > ancho) u = u.slice(0, -1);
  ctx.textAlign = lado;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  ctx.fillText(u === s ? s : `${u.trimEnd()}…`, x + (lado === 'center' ? (aire * t) / 2 : 0), y);
  ctx.letterSpacing = '0px';
  return t;
}
/** Varias líneas. Encoge hasta que entra en `max` líneas. Devuelve la y de la última línea. */
export function parrafo(ctx, s, x, y, { peso = 500, tam = 30, familia = SIS, ancho = 800, color = C.noche, lado = 'left', alto = 1.3, max = 3 } = {}) {
  let t = tam, l;
  const parte = () => {
    ctx.font = fuente(peso, t, familia);
    ctx.letterSpacing = '0px';
    const out = [];
    let linea = '';
    for (const p of s.split(' ')) {
      const q = linea ? `${linea} ${p}` : p;
      if (ctx.measureText(q).width <= ancho || !linea) linea = q;
      else {
        out.push(linea);
        linea = p;
      }
    }
    out.push(linea);
    return out;
  };
  while ((l = parte()), (l.length > max || l.some((q) => ctx.measureText(q).width > ancho)) && t > tam * 0.5) t -= 1;
  ctx.textAlign = lado;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  l.forEach((q, i) => ctx.fillText(q, x, y + i * t * alto));
  return y + (l.length - 1) * t * alto;
}
/** El logotipo, con «Town» siempre en lila. */
export function logo(ctx, x, y, tam, { claro = false, lado = 'left', solo = null } = {}) {
  ctx.font = fuente(700, tam, SORA);
  ctx.letterSpacing = `${-0.032 * tam}px`;
  const triki = txt('Triki'), town = txt('Town');
  const a = ctx.measureText(triki).width, b = ctx.measureText(town).width;
  const x0 = lado === 'left' ? x : lado === 'right' ? x - a - b : x - (a + b) / 2;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = solo ?? (claro ? '#fff' : C.noche);
  ctx.fillText(triki, x0, y);
  ctx.fillStyle = claro ? C.lila : C.tinta;
  ctx.fillText(town, x0 + a, y);
  ctx.letterSpacing = '0px';
}
/** Tinta de sello: lo que pinta `dibuja` sale gastado, con calvas. */
export function sello(ctx, w, h, fuerza, dibuja) {
  const c = lienzo(w, h), x = c.getContext('2d');
  x.translate(w / 2, h / 2);
  dibuja(x);
  x.setTransform(1, 0, 0, 1, 0, 0);
  const d = x.getImageData(0, 0, c.width, c.height), r = azar(91), k = 7, n = Math.ceil(c.width / k) + 2, m = Math.ceil(c.height / k) + 2;
  const q = Array.from({ length: n * m }, r);
  for (let i = 0, p = 3; i < c.width * c.height; i++, p += 4) {
    if (!d.data[p]) continue;
    const u = (i % c.width) / k, v = Math.floor(i / c.width) / k, a = u | 0, b = v | 0, fu = u - a, fv = v - b;
    const s = (q[b * n + a] * (1 - fu) + q[b * n + a + 1] * fu) * (1 - fv) + (q[(b + 1) * n + a] * (1 - fu) + q[(b + 1) * n + a + 1] * fu) * fv;
    const e = s * 0.75 + r() * 0.25;
    if (e < fuerza) d.data[p] *= Math.max(0, (e / fuerza) ** 3);
  }
  x.putImageData(d, 0, 0);
  ctx.drawImage(c, -w / 2, -h / 2);
}
export function barras(ctx, x, y, w, h, semilla = 3, color = C.noche) {
  const r = azar(semilla);
  ctx.fillStyle = color;
  for (let u = 0; u < w;) {
    const a = 2 + Math.floor(r() * 4) * 2, b = 2 + Math.floor(r() * 3) * 2;
    ctx.fillRect(x + u, y, Math.min(a, w - u), h);
    u += a + b;
  }
}
/**
 * La foto de perfil cubriendo un rectángulo; sin foto, su color con el emoji o la inicial.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ nombre: string, avatar?: string|null, foto?: HTMLImageElement|null, color: string }} q
 */
export function retrato(ctx, q, x, y, w, h) {
  if (q.foto) {
    const iw = q.foto.naturalWidth || q.foto.width, ih = q.foto.naturalHeight || q.foto.height, k = Math.min(iw / w, ih / h);
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(q.foto, (iw - w * k) / 2, (ih - h * k) / 2, w * k, h * k, x, y, w, h);
    return;
  }
  ctx.fillStyle = q.color;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .28)', 'rgb(255 255 255 / 0)', 'rgb(0 0 0 / .28)'], x, y, x + w * 0.3, y + h);
  ctx.fillRect(x, y, w, h);
  ctx.save();
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgb(11 12 15 / .86)';
  const t = Math.min(w, h) * 0.62;
  ctx.font = fuente(800, t, SORA);
  ctx.fillText(q.avatar || ([...q.nombre][0] ?? '?').toUpperCase(), x + w / 2, y + h / 2 + t * 0.05);
  ctx.restore();
}
/** Cinta adhesiva translúcida. */
export function cinta(ctx, x, y, w, h, giro, color = 'rgb(236 226 190 / .72)') {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((giro * Math.PI) / 180);
  ctx.shadowColor = 'rgb(0 0 0 / .25)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetY = 3;
  const p = new Path2D(), r = azar(w + h);
  p.moveTo(-w / 2, -h / 2);
  p.lineTo(w / 2, -h / 2);
  for (let i = 1; i <= 8; i++) p.lineTo(w / 2 + (i % 2 ? -5 : 0) - r() * 2, -h / 2 + (h * i) / 8);
  p.lineTo(-w / 2, h / 2);
  for (let i = 7; i >= 0; i--) p.lineTo(-w / 2 + (i % 2 ? 5 : 0) + r() * 2, -h / 2 + (h * i) / 8);
  ctx.fillStyle = color;
  ctx.fill(p);
  ctx.shadowColor = 'transparent';
  ctx.clip(p);
  ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .35)', 'rgb(255 255 255 / 0)', 'rgb(255 255 255 / .18)'], 0, -h / 2, 0, h / 2);
  ctx.fillRect(-w / 2, -h / 2, w, h);
  ctx.restore();
}
