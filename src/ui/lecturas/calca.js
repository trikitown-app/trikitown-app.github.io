// Calca en un lienzo lo que se ve en la pantalla: texto letra a letra, fondos, líneas e iconos. Así las animaciones del ticket
// construyen la pantalla siguiente con las piezas de la foto y, al acabar, la de verdad está debajo en el mismo sitio.
import { nada } from './comun.js?v=0.9.57';

export const lienzo = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.round(w);
  c.height = Math.round(h);
  return c;
};

const cortador = typeof Intl !== 'undefined' && Intl.Segmenter ? new Intl.Segmenter('es', { granularity: 'grapheme' }) : null;
/** Las letras de un texto con dónde empieza cada una. Un emoji cuenta como una. */
const letras = (t) => (/^[\u0020-\u024F€·−–]*$/.test(t) || !cortador ? [...t].map((ch, i, a) => [ch, a.slice(0, i).join('').length]) : [...cortador.segment(t)].map((x) => [x.segment, x.index]));

/** Si el texto de `e` no cabe y acaba en puntos suspensivos, hasta dónde llega. */
function limite(e, s, ancho) {
  if (s.textOverflow !== 'ellipsis' || e.scrollWidth <= e.clientWidth) return Infinity;
  return e.getBoundingClientRect().right - parseFloat(s.paddingRight) - ancho;
}

const pluma = lienzo(1, 1).getContext('2d');
const letra = (s, esc = 1) => `${s.fontStyle} ${s.fontWeight} ${parseFloat(s.fontSize) * esc}px ${s.fontFamily}`;

/**
 * Cada letra de un texto con su sitio, en puntos de la pantalla.
 * @param {Element} nodo
 * @param {DOMRect} R el sitio de la app
 */
export function letrasDe(nodo, R) {
  const sale = [], w = document.createTreeWalker(nodo, NodeFilter.SHOW_TEXT), g = document.createRange();
  for (let n = w.nextNode(); n; n = w.nextNode()) {
    const s = getComputedStyle(n.parentElement);
    pluma.font = letra(s);
    const fin = limite(n.parentElement, s, pluma.measureText('…').width);
    for (const [ch, i] of letras(n.data)) {
      if (!ch.trim()) continue;
      g.setStart(n, i);
      g.setEnd(n, i + ch.length);
      const r = g.getBoundingClientRect();
      if (r.width && r.right <= fin) sale.push({ ch, x: r.left - R.left, y: r.top - R.top, w: r.width, h: r.height });
    }
  }
  return sale;
}

const ESQUINAS = ['TopLeft', 'TopRight', 'BottomRight', 'BottomLeft'];
const num = (e, a) => Number(e.getAttribute(a)) || 0;
/** El trazo de una pieza de un icono. */
function trazo(e) {
  const p = new Path2D();
  switch (e.tagName) {
    case 'path': return new Path2D(e.getAttribute('d'));
    case 'circle': p.arc(num(e, 'cx'), num(e, 'cy'), num(e, 'r'), 0, 7); return p;
    case 'ellipse': p.ellipse(num(e, 'cx'), num(e, 'cy'), num(e, 'rx'), num(e, 'ry'), 0, 0, 7); return p;
    case 'rect': p.roundRect(num(e, 'x'), num(e, 'y'), num(e, 'width'), num(e, 'height'), num(e, 'rx')); return p;
    case 'line': p.moveTo(num(e, 'x1'), num(e, 'y1')); p.lineTo(num(e, 'x2'), num(e, 'y2')); return p;
    default: return null;
  }
}

/** Un degradado de CSS hecho con el lienzo: el del cielo de la cabecera, lo único que asoma por encima del panel sin ser de un solo color. */
function degradado(x, css, w, h) {
  const m = /^(radial|linear)-gradient\((?:([\d.]+)% ([\d.]+)% at ([\d.]+)% ([\d.]+)%, )?(.+)\)$/.exec(css);
  const paradas = m?.[6].match(/(?:rgba?|color)\([^)]*\)(?: [\d.]+%)?/g);
  if (!paradas || (m[1] === 'radial') !== !!m[2]) return;
  const [rx, ry, cx, cy] = m.slice(2, 6).map((v, i) => (Number(v) / 100) * (i % 2 ? h : w));
  const g = m[1] === 'radial' ? x.createRadialGradient(0, 0, 0, 0, 0, 1) : x.createLinearGradient(0, 0, 0, 1);
  paradas.forEach((p, i) => { const en = / ([\d.]+)%$/.exec(p); g.addColorStop(en ? Number(en[1]) / 100 : i / (paradas.length - 1), en ? p.slice(0, en.index) : p); });
  x.save();
  x.beginPath();
  x.rect(0, 0, w, h);
  x.clip();
  if (m[1] === 'radial') { x.translate(cx, cy); x.scale(rx, ry); } else x.scale(1, h);
  x.fillStyle = g;
  x.fillRect(-1e3, -1e3, 2e3, 2e3);
  x.restore();
}

/**
 * @param {HTMLElement} raiz la app entera
 * @param {number} dpr
 * @param {object} [o]
 * @param {number} [o.techo] hasta qué altura asoma la pantalla de detrás; más abajo la tapa el panel
 * @param {(e: Element) => boolean} [o.solo] qué elementos se calcan
 * @param {Element|null} [o.sin] elemento cuyo fondo no se pinta, para quedarse solo con el contenido
 * @returns {HTMLCanvasElement}
 */
export function calca(raiz, dpr, { techo = 0, solo = () => true, sin = null } = {}) {
  const R = raiz.getBoundingClientRect(), c = lienzo(R.width * dpr, R.height * dpr), x = c.getContext('2d', { willReadFrequently: true });
  x.scale(dpr, dpr);
  x.textBaseline = 'alphabetic';

  const redondo = (r, s) => {
    const v = ESQUINAS.map((k) => {
      const b = s[`border${k}Radius`];
      return Math.min(parseFloat(b) * (b.includes('%') ? r.width / 100 : 1) || 0, r.width / 2, r.height / 2);
    });
    x.beginPath();
    x.roundRect(r.left - R.left, r.top - R.top, r.width, r.height, v);
  };

  const escribe = (n, e, s, esc) => {
    const g = document.createRange();
    x.font = letra(s, esc);
    x.fillStyle = s.color;
    const { fontBoundingBoxAscent: a, fontBoundingBoxDescent: d } = x.measureText('Hg');
    const puntos = x.measureText('…').width, fin = limite(e, s, puntos);
    const alto = (r) => r.top - R.top + (r.height - a - d) / 2 + a;
    let ultima = null, cortado = false;
    for (const [ch, i] of letras(n.data)) {
      if (!ch.trim()) continue;
      g.setStart(n, i);
      g.setEnd(n, i + ch.length);
      const r = g.getBoundingClientRect();
      if (!r.width) continue;
      if (r.right > fin) { cortado = true; break; }
      // Las cifras tabulares se centran en su hueco: el lienzo no sabe ponerlas todas del mismo ancho.
      x.fillText(ch, r.left - R.left + (/\d/.test(ch) ? (r.width - x.measureText(ch).width) / 2 : 0), alto(r));
      ultima = r;
    }
    if (cortado && ultima) x.fillText('…', ultima.right - R.left, alto(ultima));
  };

  const pieza = (e, s) => {
    const m = e.getScreenCTM?.(), p = m && trazo(e);
    if (!p) return;
    x.save();
    x.transform(m.a, m.b, m.c, m.d, m.e - R.left, m.f - R.top);
    if (s.fill !== 'none') { x.fillStyle = s.fill; x.fill(p); }
    if (s.stroke !== 'none') {
      Object.assign(x, { strokeStyle: s.stroke, lineWidth: parseFloat(s.strokeWidth), lineCap: s.strokeLinecap, lineJoin: s.strokeLinejoin });
      x.stroke(p);
    }
    x.restore();
  };

  const raya = (r, s, lado) => {
    const g = parseFloat(s[`border${lado}Width`]), estilo = s[`border${lado}Style`], color = s[`border${lado}Color`];
    if (!g || estilo === 'none' || nada(color)) return;
    const y = lado === 'Top' ? r.top - R.top + g / 2 : r.bottom - R.top - g / 2;
    x.beginPath();
    x.strokeStyle = color;
    x.lineWidth = g;
    x.setLineDash(estilo === 'dotted' ? [g, g] : estilo === 'dashed' ? [g * 3, g * 2] : []);
    x.moveTo(r.left - R.left, y);
    x.lineTo(r.right - R.left, y);
    x.stroke();
  };

  /** Una foto o un lienzo, recortado como lo recorta la pantalla (`object-fit: cover`). */
  const imagen = (e, r, s, w, h) => {
    if (!w || !h) return;
    x.save();
    redondo(r, s);
    x.clip();
    const k = s.objectFit === 'cover' ? Math.max(r.width / w, r.height / h) : 0, dw = k ? w * k : r.width, dh = k ? h * k : r.height;
    x.drawImage(e, r.left - R.left + (r.width - dw) / 2, r.top - R.top + (r.height - dh) / 2, dw, dh);
    x.restore();
  };

  const campo = (e, r, s, esc) => {
    x.font = letra(s, esc);
    x.fillStyle = s.color;
    x.textBaseline = 'middle';
    x.textAlign = ['center', 'right'].includes(s.textAlign) ? s.textAlign : 'left';
    const a = { left: r.left + parseFloat(s.paddingLeft), center: r.left + r.width / 2, right: r.right - parseFloat(s.paddingRight) }[x.textAlign];
    x.fillText(e.value || e.placeholder, a - R.left, r.top - R.top + r.height / 2);
  };

  let detras = false; // ¿se está calcando la pantalla de detrás del panel?
  (function anda(e, op, esc) {
    if (e.classList.contains('view')) detras = true;
    else if (e.parentElement === raiz) detras = false;
    const s = getComputedStyle(e), o = op * parseFloat(s.opacity);
    if (s.display === 'none' || o < 0.01) return;
    const ve = s.visibility !== 'hidden', r = e.getBoundingClientRect();
    if (detras && r.height && r.top - R.top > techo) return;
    if (e.offsetWidth) esc = r.width / e.offsetWidth; // la pantalla de detrás de un panel está encogida
    x.save();
    if (detras) { x.beginPath(); x.rect(0, 0, R.width, techo); x.clip(); }
    x.globalAlpha = o;
    if (ve && e === raiz && !sin) {
      x.fillStyle = s.backgroundColor;
      x.fillRect(0, 0, R.width, R.height);
    } else if (ve && e !== sin && e !== raiz) {
      if (!nada(s.backgroundColor)) { redondo(r, s); x.fillStyle = s.backgroundColor; x.fill(); }
      if (s.backgroundImage !== 'none' && e.matches('.cielo')) {
        x.save();
        x.translate(r.left - R.left, r.top - R.top);
        degradado(x, s.backgroundImage, r.width, r.height);
        x.restore();
      }
      raya(r, s, 'Top');
      raya(r, s, 'Bottom');
    }
    if (/hidden|auto|clip|scroll/.test(s.overflowX + s.overflowY)) { redondo(r, s); x.clip(); }
    if (ve && e !== raiz) for (const k of ['::before', '::after']) {
      const a = getComputedStyle(e, k);
      if (['none', 'normal'].includes(a.content) || a.position !== 'absolute' || nada(a.backgroundColor) || parseFloat(a.opacity) < 0.01 || a.visibility === 'hidden') continue;
      x.fillStyle = a.backgroundColor;
      x.fillRect(r.left - R.left + parseFloat(a.left), r.top - R.top + parseFloat(a.top), parseFloat(a.width), parseFloat(a.height));
    }
    if (e.tagName === 'IMG') { if (ve) imagen(e, r, s, e.naturalWidth, e.naturalHeight); }
    else if (e.tagName === 'CANVAS') { if (ve) imagen(e, r, s, e.width, e.height); }
    else if (e.tagName === 'INPUT') { if (ve) campo(e, r, s, esc); }
    else if (e.namespaceURI?.endsWith('svg')) {
      if (e.tagName !== 'svg') pieza(e, s);
      for (const h of e.children) anda(h, o, esc);
    } else for (const h of e.childNodes) {
      if (h.nodeType === 3) { if (ve && h.data.trim()) escribe(h, e, s, esc); }
      else if (h.nodeType === 1 && solo(h)) anda(h, o, esc);
    }
    x.restore();
  })(raiz, 1, 1);
  return c;
}
