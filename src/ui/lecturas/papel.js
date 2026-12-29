// Seis de las quince animaciones al leer un ticket (SPEC 3.49): la foto por encima de la pantalla y, al acabar, la lista debajo.
// Cada una recibe la escena `e` y devuelve qué hacer con la lista ya en pantalla. Solo se mueven transform, opacity y clip-path
// (y un lienzo en «Chispas»).
import { q, qa, espera, an, pon, OUT, MUEVE, MUELLE, CAE, azar, tope, mezcla, suave, enPantalla } from './comun.js?v=0.9.53';
import { esc } from '../html.js?v=0.9.53';

/**
 * @typedef {object} Escena
 * @property {HTMLElement} raiz la app
 * @property {HTMLElement} capa lo que tapa la pantalla
 * @property {HTMLElement} papel la caja de la foto
 * @property {HTMLImageElement} img
 * @property {string} url
 * @property {number} W ancho de la foto en pantalla
 * @property {number} H su alto
 * @property {import('./comun.js').Renglon[]} L dónde está cada línea dentro de la foto
 * @property {() => boolean} corta ¿se ha tocado para saltarla?
 * @property {(() => void)|null} alCortar
 */

const TIC = '<svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
/** Lo que dura cada una, de tokens.css. */
const dura = (cual) => parseFloat(getComputedStyle(document.documentElement).getPropertyValue(`--mv-${cual}`));
const suelta = (a, e) => a.finished.then(() => e.remove(), () => e.remove());

/** Con muchas líneas se va por grupos seguidos: así un ticket largo tarda lo mismo que uno corto. */
const tandas = (L, max) => {
  const n = Math.min(max, L.length);
  return Array.from({ length: n }, (_, i) => L.slice(Math.round((i * L.length) / n), Math.round(((i + 1) * L.length) / n)));
};
/** La caja que ocupa una tanda dentro de la foto. */
const cajaDe = (T) => {
  const x0 = Math.min(...T.map((l) => l.x)), x1 = Math.max(...T.map((l) => l.x + l.w));
  const y0 = Math.min(...T.map((l) => l.cy - l.h / 2)), y1 = Math.max(...T.map((l) => l.cy + l.h / 2));
  return { x0, x1, y0, y1, cy: (y0 + y1) / 2, w: x1 - x0 };
};
/** Un recorrido convertido en fotogramas. `f(ms)` da la posición que toca. */
const camino = (f, ms, paso) => {
  const n = Math.ceil(ms / paso);
  return Array.from({ length: n + 1 }, (_, i) => f((i / n) * ms));
};

/** Un trozo de la foto con una línea, enderezado: por dentro la foto gira al revés que el trozo. */
function tira(e, l, clase) {
  const w = l.w + 14, h = l.h + 2;
  const d = pon(`<div class="lt-tira ${clase}"><img alt="" src="${esc(e.url)}"></div>`, e.papel);
  Object.assign(d.style, { left: `${l.cx - w / 2}px`, top: `${l.cy - h / 2}px`, width: `${w}px`, height: `${h}px`, transform: `rotate(${l.ang}rad)` });
  Object.assign(d.firstElementChild.style, {
    width: `${e.W}px`, height: `${e.H}px`, left: `${w / 2 - l.cx}px`, top: `${h / 2 - l.cy}px`,
    transformOrigin: `${l.cx}px ${l.cy}px`, transform: `rotate(${-l.ang}rad)`,
  });
  return d;
}
/** Una marca de color encima de una línea. */
function marca(e, l, color, clase = '') {
  const m = pon(`<i class="lt-marca ${clase}"></i>`, e.papel);
  Object.assign(m.style, { left: `${l.x - 4}px`, top: `${l.cy - l.h / 2}px`, width: `${l.w + 8}px`, height: `${l.h}px`, rotate: `${l.ang}rad` });
  m.style.setProperty('--c', color);
  return m;
}
/** Las filas de la lista que se ven ya en pantalla. */
const filas = (e) => {
  const c = q('.tk-scroll', e.raiz)?.getBoundingClientRect();
  return c ? qa('#hoja .tk-ln', e.raiz).filter((x) => x.getBoundingClientRect().top < c.bottom) : [];
};
const apaga = (e, ms = 280, o = {}) => suelta(an(e.capa, [{ opacity: 1 }, { opacity: 0 }], ms, o), e.capa);
const caen = (e) => filas(e).forEach((x, i) => an(x, [{ opacity: 0, transform: 'translateY(-26px) scale(.96)' }, { opacity: 1, transform: 'none' }], 380, { delay: 120 + Math.min(i, 12) * 55, easing: MUELLE, fill: 'backwards' }));

/** @type {Record<string, (e: Escena) => Promise<(() => void)|undefined>>} */
export const PAPEL = {
  // Una luz baja por la foto y marca cada línea. La de siempre (O1), y la que sale si otra no se puede hacer.
  async luz(e) {
    const ms = dura('luz'), luz = pon('<i class="lt-luz"></i>', e.papel);
    for (const l of e.L) an(marca(e, { ...l, x: e.W * 0.05, w: e.W * 0.9, ang: 0 }, 'var(--acc)'), [{ opacity: 0 }, { opacity: 1 }], 180, { delay: (ms * l.cy) / e.H + 60 });
    await an(luz, [{ transform: 'translateY(-70px)' }, { transform: `translateY(${e.H}px)` }], ms, { easing: 'linear' }).finished;
    return undefined; // la foto se apaga y las líneas caen
  },

  // Un rotulador subraya cada línea con los colores de la gente; el mismo trazo descubre después cada fila.
  async rotulador(e) {
    const G = tandas(e.L, 7), T = G.map(cajaDe), ms = dura('rotulador'), d = ms / T.length, traza = 0.66, TRAZO = 'cubic-bezier(.4,.1,.3,1)';
    const boli = pon('<div class="lt-boli"><svg viewBox="0 0 40 120"><path class="pun" d="M14 104l12 0-3 13-6 3z"/><path class="cue" d="M9 84h22l-3 21H12z"/><path class="tap" d="M7 8a6 6 0 016-6h14a6 6 0 016 6v77H7z"/><path class="bri" d="M12 10v68"/></svg></div>', e.capa);
    const r = e.papel.getBoundingClientRect(), c = e.capa.getBoundingClientRect(), X = r.left - c.left, Y = r.top - c.top;
    const color = (k) => `var(--av-${(k % 6) + 1})`;
    G.forEach((g, k) => g.forEach((l, j) => an(marca(e, l, color(k), 'rotu'), [{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], d * traza, { delay: k * d + j * 22, easing: TRAZO })));
    const paso = [];
    T.forEach((b, k) => {
      const cae = G[k][0].ang * b.w, s = T[k + 1], en = (v) => (k + v) / T.length;
      paso.push(
        { offset: en(0), transform: `translate(${X + b.x0}px,${Y + b.cy - cae / 2}px) rotate(24deg)`, color: color(k), easing: TRAZO },
        { offset: en(traza), transform: `translate(${X + b.x1}px,${Y + b.cy + cae / 2}px) rotate(31deg)`, color: color(k), easing: 'ease-in' },
        s
          ? { offset: en((1 + traza) / 2), transform: `translate(${X + (b.x1 + s.x0) / 2}px,${Y + (b.cy + s.cy) / 2 - 16}px) rotate(27deg)`, color: color(k + 1), easing: 'ease-out' }
          : { offset: 1, transform: `translate(${X + b.x1 + 60}px,${Y + b.cy - 60}px) rotate(44deg)`, color: color(k) },
      );
    });
    an(boli, [{ opacity: 0 }, { opacity: 1 }], 160);
    await an(boli, paso, ms, { easing: 'linear' }).finished;
    return () => {
      an(boli, [{ opacity: 1 }, { opacity: 0 }], 140);
      apaga(e, 240);
      const F = filas(e);
      F.forEach((x, i) => {
        const k = e.L.length > 7 ? Math.floor((i * T.length) / Math.max(F.length, T.length)) : i, delay = 60 + i * 48;
        const s = pon('<i class="lt-trazo"></i>', x);
        s.style.setProperty('--c', color(k));
        an(x, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)' }], 400, { delay, easing: TRAZO, fill: 'backwards' });
        suelta(an(s, [{ transform: 'scaleX(1)', opacity: 0.62 }, { transform: 'scaleX(1)', opacity: 0.62, offset: 0.4 }, { transform: 'scaleX(0)', opacity: 0.62 }], 760, { delay, easing: 'linear' }), s);
      });
    };
  },

  // El recuadro de la cámara salta de línea en línea y, al acabar, hace la foto.
  async enfoque(e) {
    const { W, H } = e, G = tandas(e.L, 7), B = G.map(cajaDe), n = B.length, ms = dura('enfoque'), d = ms / n;
    const esquinas = [0, 1, 2, 3].map((i) => pon(`<i class="lt-esq" style="--gx:${i % 2 ? -1 : 1};--gy:${i > 1 ? -1 : 1}"></i>`, e.papel));
    const pos = (b, m, i) => `translate(${(i % 2 ? b.x1 + m : b.x0 - m) - 8}px,${(i > 1 ? b.y1 + m : b.y0 - m) - 8}px)`;
    const todo = { x0: 12, x1: W - 12, y0: 12, y1: H - 12 };
    esquinas.forEach((c, i) => an(c, [
      { offset: 0, transform: pos(todo, 0, i), color: 'var(--papel)', easing: MUEVE },
      ...B.flatMap((b, j) => [
        { offset: (j + 0.42) / n, transform: pos(b, 9, i), color: 'var(--papel)', easing: OUT },
        { offset: (j + 0.62) / n, transform: pos(b, 1, i), color: 'var(--pos)', easing: 'linear' },
        { offset: (j + 0.98) / n, transform: pos(b, 3, i), color: 'var(--pos)', easing: MUEVE },
      ]),
      { offset: 1, transform: pos(B.at(-1), 3, i), color: 'var(--pos)' },
    ], ms, { easing: 'linear' }));
    const hueco = e.L.length > 1 ? (e.L.at(-1).cy - e.L[0].cy) / (e.L.length - 1) : 20, tam = tope(hueco - 2, 7, 17);
    G.forEach((g, j) => g.forEach((l, i) => {
      const delay = d * (j + 0.6) + i * 30;
      an(marca(e, l, 'var(--pos)', 'fina'), [{ opacity: 0 }, { opacity: 1 }], 140, { delay });
      const t = pon(`<i class="lt-tic">${TIC}</i>`, e.papel);
      Object.assign(t.style, { left: `${W + 9}px`, top: `${l.cy - tam / 2}px`, width: `${tam}px`, height: `${tam}px` });
      an(t, [{ opacity: 0, transform: 'scale(.4)' }, { opacity: 1, transform: 'none' }], 260, { delay: delay + 20, easing: MUELLE });
    }));
    await espera(ms);
    return () => {
      esquinas.forEach((c, i) => an(c, [{ transform: pos(B.at(-1), 3, i) }, { transform: pos(todo, 0, i) }], 200));
      const f = pon('<i class="lt-flash"></i>', e.raiz);
      suelta(an(f, [{ opacity: 0 }, { opacity: 0.85, offset: 0.16 }, { opacity: 0 }], 420, { delay: 150, easing: 'linear' }), f);
      an(e.papel, [{ transform: 'none' }, { transform: 'scale(.9)' }], 260, { delay: 210 });
      apaga(e, 220, { delay: 230 });
      filas(e).forEach((x, i) => an(x, [{ opacity: 0, transform: 'scale(1.06)' }, { opacity: 1, transform: 'none' }], 320, { delay: 250 + i * 32, fill: 'backwards' }));
    };
  },

  // Unas tijeras cortan cada línea, el papelito vuela a su fila y lo que queda del ticket se cae.
  async recortes(e) {
    const G = tandas(e.L, 7), B = G.map(cajaDe), n = B.length, ms = dura('recortes'), d = ms / n, CORTA = 'cubic-bezier(.45,.1,.55,.9)', trozos = [];
    const tij = pon('<div class="lt-tijera"><svg viewBox="0 0 64 44"><g class="a"><path class="hoja-t" d="M22 24.500L60 19c1.500 0 2 1.500.5 2.300L24 30z"/><path class="ojo-t" d="M23 26l-6 4"/><circle class="ojo-t" cx="10.500" cy="33.500" r="7.500"/></g><g class="b"><path class="hoja-t" d="M22 19.500L60 25c1.500 0 2-1.500.5-2.300L24 14z"/><path class="ojo-t" d="M23 18l-6-4"/><circle class="ojo-t" cx="10.500" cy="10.500" r="7.500"/></g><circle class="eje" cx="25" cy="22" r="2.200"/></svg></div>', e.papel);
    for (const [g, s] of [['a', 1], ['b', -1]]) q(`.${g}`, tij).animate([{ transform: `rotate(${-3 * s}deg)` }, { transform: `rotate(${15 * s}deg)` }], { duration: 95, iterations: Infinity, direction: 'alternate', easing: 'ease-in-out' });
    // Va cortando por debajo de cada línea: una de ida y la siguiente de vuelta.
    const k = B.flatMap((b, i) => {
      const g = i % 2 ? -1 : 1, desde = g < 0 ? b.x1 + 18 : b.x0 - 18, hasta = g < 0 ? b.x0 - 12 : b.x1 + 12, cae = G[i][0].ang * b.w * 0.5 * g;
      return [
        { offset: i / n, transform: `translate(${desde}px,${b.y1 - cae}px) scaleX(${g})`, easing: CORTA },
        { offset: (i + 0.86) / n, transform: `translate(${hasta}px,${b.y1 + cae}px) scaleX(${g})`, easing: 'ease-in-out' },
      ];
    });
    an(tij, [{ opacity: 0 }, { opacity: 1 }], 140);
    an(tij, [...k, { ...k.at(-1), offset: 1 }], ms, { easing: 'linear' });
    G.forEach((g, i) => g.forEach((l, j) => {
      const hueco = marca(e, { ...l, h: l.h + 1 }, 'var(--tinta)', 'hueco'), t = tira(e, l, 'recorte'), raya = pon('<i class="lt-corte"></i>', e.papel);
      Object.assign(raya.style, { left: `${l.x - 7}px`, top: `${l.cy + l.h / 2}px`, width: `${l.w + 14}px`, rotate: `${l.ang}rad` });
      an(raya, [{ clipPath: i % 2 ? 'inset(-2px 0 -2px 100%)' : 'inset(-2px 100% -2px 0)' }, { clipPath: 'inset(-2px 0 -2px 0)' }], d * 0.8, { delay: d * i, easing: CORTA });
      const delay = d * (i + 0.8) + j * 30, gira = azar(-2.6, 2.6), dx = (trozos.length % 2 ? 1 : -1) * azar(4, 11), recto = `rotate(${l.ang}rad)`;
      an(hueco, [{ opacity: 0 }, { opacity: 1 }], 90, { delay });
      an(t, [{ opacity: 0, transform: recto }, { opacity: 1, transform: recto, offset: 0.02 }, { opacity: 1, transform: `translate(${dx}px,-3px) rotate(${gira}deg) scale(1.09)` }], 340, { delay, easing: MUELLE });
      trozos.push([t, gira]);
    }));
    await espera(ms + 260);
    return () => {
      const F = filas(e), c = e.raiz.getBoundingClientRect();
      an(tij, [{ opacity: 1 }, { opacity: 0 }], 120);
      // Primero se mide todo y luego se mueve: así no se recoloca la pantalla una vez por papelito.
      const vuelan = trozos.slice(0, F.length).map(([t, gira], i) => {
        const a = t.getBoundingClientRect(), z = q('.tk-n', F[i]).getBoundingClientRect(), f = F[i].getBoundingClientRect(), w = t.offsetWidth, h = t.offsetHeight;
        const x = a.left + a.width / 2 - c.left - w / 2, y = a.top + a.height / 2 - c.top - h / 2;
        return { t, gira, x, y, esc: (f.width - 24) / w, dx: f.left + f.width / 2 - c.left - w / 2 - x, dy: z.top + z.height / 2 - c.top - h / 2 - y };
      });
      vuelan.forEach(({ t, gira, x, y, esc: z, dx, dy }, i) => {
        const v = t.cloneNode(true), llega = `translate(${dx}px,${dy}px) scale(${z})`;
        e.raiz.append(v);
        Object.assign(v.style, { left: `${x}px`, top: `${y}px` });
        suelta(an(v, [
          { transform: `rotate(${gira}deg) scale(1.09)`, opacity: 1 },
          { transform: `translate(${dx * 0.5 + (i % 2 ? 22 : -22)}px,${dy * 0.5 - 24}px) rotate(${-gira}deg) scale(${(1.09 + z) / 2})`, opacity: 1, offset: 0.5 },
          { transform: llega, opacity: 1, offset: 0.84 }, { transform: llega, opacity: 0 },
        ], 620, { delay: i * 40, easing: 'cubic-bezier(.5,.1,.3,1)' }), v);
      });
      for (const [t] of trozos) t.style.visibility = 'hidden';
      an(e.papel, [{ transform: 'none' }, { transform: `translateY(${e.capa.clientHeight}px) rotate(9deg)` }], 520, { easing: CAE });
      apaga(e, 300, { delay: 180 });
      F.forEach((x, i) => an(x, [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 470 + i * 40, fill: 'backwards' }));
    };
  },

  // La tinta se despega, da vueltas alrededor del ticket y cada punto cae en la letra de su fila.
  async chispas(e) {
    const { W, H } = e, K = 2, n = e.L.length, copia = document.createElement('canvas');
    Object.assign(copia, { width: W * K, height: H * K });
    const x2 = copia.getContext('2d', { willReadFrequently: true });
    x2.drawImage(e.img, 0, 0, copia.width, copia.height);
    const px = x2.getImageData(0, 0, copia.width, copia.height).data, c = e.capa.getBoundingClientRect(), r = e.papel.getBoundingClientRect(), X = r.left - c.left, Y = r.top - c.top;
    const lz = pon('<canvas class="lt-lienzo"></canvas>', e.raiz), dpr = Math.min(2, devicePixelRatio || 1), g = lz.getContext('2d');
    Object.assign(lz, { width: c.width * dpr, height: c.height * dpr });
    g.scale(dpr, dpr);
    const cs = getComputedStyle(document.documentElement), tonos = [1, 2, 3, 4, 5, 6].map((k) => cs.getPropertyValue(`--av-${k}`).trim()), negra = cs.getPropertyValue('--tinta').trim();
    const cada = Math.round(1500 / n), pausa = Math.min(130, 900 / n), P = [];
    e.L.forEach((l, k) => { // la tinta de verdad: los puntos oscuros de la foto dentro de cada línea
      const co = Math.cos(l.ang), si = Math.sin(l.ang), puntos = [], tintas = [], suma = [0, 0, 0];
      let papel = 0, claros = 0;
      for (let u = -l.w / 2; u < l.w / 2; u += 0.75) for (let v = -l.h / 2; v < l.h / 2; v += 0.75) {
        const a = l.cx + u * co - v * si, b = l.cy + u * si + v * co, i = (Math.round(b * K) * copia.width + Math.round(a * K)) * 4;
        if (!(a >= 0 && a < W && i >= 0 && i < px.length)) continue;
        const luz = px[i] * 0.3 + px[i + 1] * 0.59 + px[i + 2] * 0.11;
        puntos.push([a, b, luz, i]);
        papel = Math.max(papel, luz);
      }
      for (const [a, b, luz, i] of puntos) {
        if (luz < papel - 80) tintas.push([a, b]);
        else { claros++; for (let j = 0; j < 3; j++) suma[j] += px[i + j]; }
      }
      const tapa = pon('<i class="lt-borra"></i>', e.papel);
      Object.assign(tapa.style, { left: `${l.x - 3}px`, top: `${l.cy - l.h / 2}px`, width: `${l.w + 6}px`, height: `${l.h}px`, rotate: `${l.ang}rad` });
      tapa.style.setProperty('--c', `rgb(${suma.map((s) => Math.round(s / Math.max(1, claros))).join(' ')})`);
      an(tapa, [{ opacity: 0 }, { opacity: 1 }], 380, { delay: 180 + k * pausa });
      for (let j = tintas.length - 1; j > 0; j--) { const o = Math.floor(Math.random() * (j + 1)); [tintas[j], tintas[o]] = [tintas[o], tintas[j]]; }
      tintas.slice(0, cada).forEach(([a, b], j) => P.push({ k, j, x: X + a, y: Y + b, u: (a - l.cx) / l.w, nace: 180 + k * pausa + azar(0, 220), giro: azar(0, 6.283), radio: azar(0.86, 1.14), vel: azar(0.8, 1.2), tam: azar(1.5, 2.9), color: tonos[k % 6], alto: azar(-26, 26) }));
    });
    const CX = c.width / 2, CY = Y + H / 2, RX = Math.min(c.width * 0.43, W * 0.66), t0 = performance.now();
    let meta = null, tm = 0, vive = true;
    const para = () => { vive = false; lz.remove(); };
    an(pon('<i class="lt-sombra"></i>', e.papel), [{ opacity: 0 }, { opacity: 1 }], 900);
    (function pinta() {
      if (!vive) return;
      if (!lz.isConnected) return void (vive = false);
      const t = performance.now() - t0;
      let quedan = 0;
      g.clearRect(0, 0, c.width, c.height);
      for (const p of P) {
        if (t < p.nace) continue;
        const v = tope((t - p.nace) / 760, 0, 1), s = suave(v), a = p.giro + t * 0.0021 * p.vel, hondo = Math.sin(a);
        let x = mezcla(p.x, CX + Math.cos(a) * RX * p.radio, s) + Math.sin(v * 3.14) * p.alto * 0.6;
        let y = mezcla(p.y, CY + hondo * RX * 0.34 * p.radio + p.alto, s) - Math.sin(v * 3.14) * 22;
        let al = v < 1 ? 1 : 0.775 + 0.225 * hondo;
        const m = meta?.[p.k];
        if (m) {
          const f = tope((t - tm - p.k * 26 - (p.j % 9) * 9) / 520, 0, 1), z = suave(f);
          if (f >= 1) continue;
          x = mezcla(x, p.u < 0.18 ? m.x + ((p.u + 0.5) / 0.68) * m.w : m.px + ((p.u - 0.18) / 0.32) * m.pw, z);
          y = mezcla(y, m.y + p.alto * 0.22, z);
          if (f > 0.82) al *= (1 - f) / 0.18;
        } else if (meta) { // su fila queda más abajo de lo que se ve
          al *= 1 - tope((t - tm) / 260, 0, 1);
          if (al <= 0) continue;
        }
        quedan++;
        g.globalAlpha = al;
        g.fillStyle = v < 0.12 ? negra : p.color;
        g.fillRect(x - p.tam / 2, y - p.tam / 2, p.tam, p.tam);
      }
      if (meta && !quedan) return para();
      requestAnimationFrame(pinta);
    })();
    e.alCortar = para;
    await espera(180 + pausa * n + 1080);
    return () => {
      const F = filas(e), rg = document.createRange();
      tm = performance.now() - t0;
      meta = F.map((f) => {
        const nombre = q('.tk-n', f), a = nombre.getBoundingClientRect(), b = q('.tk-precio', f).getBoundingClientRect();
        rg.selectNodeContents(nombre);
        return { x: a.left - c.left, w: Math.min(a.width, rg.getBoundingClientRect().width), y: a.top + a.height / 2 - c.top, px: b.right - 64 - c.left, pw: 52 };
      });
      apaga(e, 380);
      F.forEach((x, i) => an(x, [{ opacity: 0 }, { opacity: 1 }], 260, { delay: 430 + i * 26, fill: 'backwards' }));
    };
  },

  // El Triki se come el ticket a bocados, con migas, y suelta las líneas.
  async mordiscos(e) {
    const { W, H } = e, NS = 'http://www.w3.org/2000/svg', fin = Math.max(...e.L.map((l) => l.cy + l.h));
    const sv = pon(`<svg class="lt-svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"><defs><mask id="lt-boca" maskUnits="userSpaceOnUse" x="0" y="0" width="${W}" height="${H}"><rect width="${W}" height="${H}" rx="10" fill="#fff"/><g fill="#000"></g></mask></defs><image href="${esc(e.url)}" width="${W}" height="${H}" preserveAspectRatio="none" mask="url(#lt-boca)"/></svg>`, e.papel);
    const quita = q('g', sv);
    e.img.style.visibility = 'hidden';
    e.papel.classList.add('sinfondo');
    const forma = (tipo, datos) => {
      const o = document.createElementNS(NS, tipo);
      for (const [k, v] of Object.entries(datos)) o.setAttribute(k, v);
      quita.append(o);
    };
    const migas = (x, y, lado) => {
      for (let i = 0; i < 8; i++) {
        const t = azar(4, 10), m = pon('<i class="lt-miga"></i>', e.papel), ms = 760;
        Object.assign(m.style, { left: `${x}px`, top: `${y}px`, width: `${t}px`, height: `${t * azar(0.6, 1)}px` });
        const vx = lado * azar(-10, 60) + azar(-25, 25), vy = -azar(50, 150), gira = azar(-300, 300);
        const cae = camino((k) => { const s = k / 1000; return { transform: `translate(${vx * s}px,${vy * s + 620 * s * s}px) rotate(${gira * s}deg)`, opacity: k > 560 ? 1 - (k - 560) / 200 : 1 }; }, ms, 50);
        suelta(an(m, cae, ms, { easing: 'linear' }), m);
      }
    };
    const N = 12, alto = (fin * 2) / N;
    let y = 0;
    await espera(120);
    for (let i = 0; i < N; i++) {
      if (e.corta()) return undefined;
      const der = i % 2 === 0, x0 = der ? W * 0.46 : -20, x1 = der ? W + 20 : W * 0.54, r = (x1 - x0) / 7, g = der ? 1 : -1;
      y = alto * (Math.floor(i / 2) + 1) + azar(-4, 4);
      forma('rect', { x: x0, y: -20, width: x1 - x0, height: Math.max(0, y + 20 - r * 0.5) });
      for (let k = 0; k < 4; k++) forma('circle', { cx: x0 + r * (1.75 * k + 0.9), cy: y - r * 0.45 - (k === 0 || k === 3 ? r * 0.35 : 0), r: r * 1.02 }); // la marca de los dientes
      migas(W * (der ? 0.72 : 0.28), y, g);
      an(e.papel, [{ transform: 'none' }, { transform: `translate(${g * 4}px,-5px) rotate(${g * 1.7}deg) scale(1.015,.985)` }, { transform: 'none' }], 130, { fill: 'none' });
      await espera(der ? 105 : 175); // de dos en dos: ñam, ñam
    }
    if (e.corta()) return undefined;
    await espera(60);
    e.papel.style.transformOrigin = `50% ${((y + H) / 2 / H) * 100}%`; // y lo que queda, de un bocado
    await an(e.papel, [{ transform: 'none' }, { transform: 'scale(1.07,.93)', offset: 0.32 }, { transform: 'scale(.94,1.05)', offset: 0.5 }, { transform: 'scale(.05)' }], 380, { easing: 'ease-in-out' }).finished;
    return () => {
      const r = e.papel.getBoundingClientRect(), cy = r.top + r.height / 2, F = filas(e), sitio = F.map((x) => x.getBoundingClientRect());
      e.papel.style.visibility = 'hidden';
      apaga(e, 260, { delay: 60 });
      F.forEach((x, i) => an(x, [{ opacity: 0, transform: `translateY(${cy - sitio[i].top - sitio[i].height / 2}px) scale(.12)` }, { opacity: 1, offset: 0.25 }, { opacity: 1, transform: 'none' }], 460, { delay: (F.length - 1 - i) * 26 + 40, easing: 'cubic-bezier(.3,1.32,.5,1)', fill: 'backwards' }));
    };
  },
};

/**
 * Enseña la foto, la lee y devuelve qué hacer con la lista ya en pantalla. Se puede saltar tocando.
 * @param {HTMLElement} raiz
 * @param {string} url
 * @param {import('../../domain/ticket-lector.js').Marca[]} lineas
 * @param {string} cual una de PAPEL
 * @returns {Promise<() => void>}
 */
export async function lee(raiz, url, lineas, cual) {
  const capa = pon(`<div class="lt-foto es-${cual}" aria-hidden="true"><div class="lt-papel"><img alt="" src="${esc(url)}"></div></div>`, raiz);
  const papel = capa.firstElementChild, img = q('img', papel);
  /** @type {any} */
  const e = { raiz, capa, papel, img, url, corta: () => corta, alCortar: null };
  let corta = false, toca;
  const salta = new Promise((ok) => { toca = () => { corta = true; ok(undefined); }; });
  capa.addEventListener('click', toca, { once: true });
  const anima = async () => {
    await img.decode().catch(() => {});
    if (!img.naturalWidth) return undefined; // la foto no se puede enseñar
    e.W = papel.offsetWidth;
    e.H = papel.offsetHeight;
    e.L = enPantalla(lineas, { w: e.W, h: e.H }, 1.28);
    await an(capa, [{ opacity: 0 }, { opacity: 1 }], 220).finished;
    return corta ? undefined : PAPEL[cual](e);
  };
  const sale = await Promise.race([anima().catch((x) => void console.error(x)), salta, espera(4500)]);
  corta = true; // lo que siga pendiente ya no pinta
  return () => {
    if (typeof sale === 'function') return void sale();
    e.alCortar?.();
    apaga(e);
    caen(e);
  };
}
