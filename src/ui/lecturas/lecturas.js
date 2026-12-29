// Las quince animaciones al leer un ticket (SPEC 3.49): prepara la que toca en cuanto la foto está leída y, al abrir
// «Repartir por líneas», la enseña. Se carga solo entonces (ui/movimiento.js). Lo pesado (abrir la foto, buscar su tinta y
// preparar la tarjeta gráfica) va antes del toque: si no, el iPhone se queda parado hasta un segundo y medio.
import { q, an, espera, mezcla, muelle, luzDe, enPantalla } from './comun.js?v=0.9.53';
import { lienzo, calca } from './calca.js?v=0.9.53';
import { motor, analiza, medidas, alturas, colorDe, VLLENA, F_CARTA } from './motor.js?v=0.9.53';
import { PAPEL, lee } from './papel.js?v=0.9.53';
import { FLUIDAS, PROGRAMAS } from './fluidas.js?v=0.9.53';

/** Las que salen en el sorteo. */
export const CUALES = [...Object.keys(PAPEL), ...Object.keys(FLUIDAS)];

/** Lo que mide la foto en pantalla, como mucho: parte del ancho y del alto de la app, y puntos. */
const FOTO = { ancho: [0.74, 326], alto: [0.82, 640] };
/** La foto grande dentro de la tarjeta gráfica, en píxeles. */
const LADO = 2048;
/** Lo que tarda la foto en llegar a su sitio desde el botón, y lo de detrás en oscurecerse (segundos). */
const ENTRA = 0.36, OSCURECE = 0.24;

/** Lo preparado para el próximo toque. @type {{ url: string, lineas: any, cual: string, hecho: Promise<any>, vale: boolean, m?: any }|null} */
let listo = null;

/** Suelta lo preparado: la foto y la tarjeta gráfica ocupan bastante memoria. */
export function suelta() {
  if (!listo) return;
  listo.vale = false;
  listo.m?.fuera();
  listo = null;
}

/**
 * Deja lista la animación `cual` con esa foto. Trabaja a ratos, para no estorbar a quien está escribiendo el gasto.
 * @param {HTMLElement} raiz la app
 * @param {string} url
 * @param {import('../../domain/ticket-lector.js').Marca[]} lineas
 * @param {string} cual
 */
export function prepara(raiz, url, lineas, cual) {
  if (listo?.url === url && listo.lineas === lineas && listo.cual === cual) return listo.hecho;
  suelta();
  const yo = listo = { url, lineas, cual, vale: true, hecho: Promise.resolve(null) };
  if (!FLUIDAS[cual]) return yo.hecho;
  yo.hecho = (async () => {
    // Con el teclado abierto la app ocupa solo lo que se ve: se prepara para cuando se cierre.
    const W = raiz.clientWidth, H = Math.max(raiz.clientHeight, altoEntero(raiz)), img = new Image();
    img.src = url;
    await img.decode();
    const { naturalWidth: aw, naturalHeight: ah } = img;
    const k = Math.min(Math.min(W * FOTO.ancho[0], FOTO.ancho[1]) / aw, Math.min(H * FOTO.alto[0], FOTO.alto[1]) / ah);
    const P = { x: (W - aw * k) / 2, y: (H - ah * k) / 2, w: aw * k, h: ah * k };
    const L = enPantalla(lineas.map((l) => ({ ...l, h: Math.max(l.h, 0.018) })), P, 1.3);
    const reduce = Math.min(1, LADO / Math.max(aw, ah)), foto = lienzo(aw * reduce, ah * reduce);
    foto.getContext('2d').drawImage(img, 0, 0, foto.width, foto.height);
    const A = await analiza(img, P, L, H);
    if (!yo.vale) return null;
    const m = yo.m = motor(W, H);
    if (!m) return null;
    m.textura('F', foto, true);
    await espera(0);
    m.textura('Q', A.limpio, true);
    for (const [v, f] of [[VLLENA, F_CARTA], ...PROGRAMAS[cual]]) {
      await espera(0);
      if (!yo.vale) return null;
      m.calienta(v, f);
    }
    m.gl.finish();
    return { m, W, H, P, L, A };
  })().catch((e) => { console.error(e); return null; });
  return yo.hecho;
}

/** El alto de la app sin el teclado. */
const altoEntero = (raiz) => innerHeight - raiz.offsetTop;
/** Si el teclado estaba abierto, espera a que se vaya. */
async function sinTeclado(raiz, H) {
  for (let i = 0; i < 40 && raiz.clientHeight < H - 1; i++) await new Promise((ok) => requestAnimationFrame(ok));
}

const sinMover = (hoja) => {
  for (const a of hoja.getAnimations({ subtree: true })) if (a.effect?.getComputedTiming().endTime !== Infinity) a.finish();
};

/** Junta la pantalla de antes, la foto y la pantalla nueva. `abre` deja la nueva puesta, debajo y ya de verdad. */
function monta(raiz, cual, { m, W, H, P, L, A }, abre) {
  const hoja = q('#hoja', raiz), R = raiz.getBoundingClientRect(), b = q('#f-lineas .ico, #f-lineas', raiz).getBoundingClientRect();
  const nace = { x: b.left - R.left + b.width / 2, y: b.top - R.top + b.height / 2 };
  /** La pantalla de detrás solo asoma por encima del panel, con su esquina redonda. */
  const techo = () => hoja.getBoundingClientRect().top - R.top + parseFloat(getComputedStyle(hoja).borderTopLeftRadius);
  const vieja = calca(raiz, m.dpr, { techo: techo() });
  abre();
  if (!q('.tk-ln', hoja)) return null;
  sinMover(hoja);
  const C = calca(raiz, m.dpr, { techo: techo() }), N = calca(raiz, m.dpr, { sin: hoja, solo: (e) => e.id !== 'sombra' && !e.classList.contains('view') }), M = medidas(raiz);
  if (!M.veo.length) return null;
  const css = getComputedStyle(raiz), color = (k, n = 3) => colorDe(css.getPropertyValue(k).trim()).slice(0, n);
  const B = [...C.getContext('2d').getImageData(Math.round(4 * m.dpr), Math.round((M.cab.y + M.cab.h - 2) * m.dpr), 1, 1).data].slice(0, 3).map((v) => v / 255);
  m.textura('O', vieja);
  m.textura('N', N);
  m.textura('C', C);
  Object.assign(m.comunes, {
    R: [W, H], dprz: m.dpr, Hj: [M.hoja.x, M.hoja.y, M.hoja.w, H - M.hoja.y + 40], D: color('--foto-fondo', 4), ej: [A.ex, A.ey, A.co, A.si], B, acc: color('--acc'), tx: color('--tx'),
    ti: [A.papel, A.negro], claro: luzDe(B) > 0.5 ? 1 : 0, corte: M.corte, kx: A.wl / (W - 28), foco: [W / 2, H / 2],
  });
  const e = { m, W, H, P, L, M, A, N, B, av: [1, 2, 3, 4, 5, 6].flatMap((k) => color(`--av-${k}`)), coral: color('--ru-coral') };
  alturas(e);
  const { ms, pinta } = FLUIDAS[cual](e);
  const pintaEn = (t) => {
    const k = muelle(t / ENTRA), w = P.w * mezcla(0.12, 1, k), h = P.h * mezcla(0.12, 1, k), x = mezcla(nace.x, W / 2, k), y = mezcla(nace.y, H / 2, k);
    Object.assign(m.comunes, { t, dim: Math.min(1, t / OSCURECE), g: 0, P: t < ENTRA ? [x - w / 2, y - h / 2, w, h] : [P.x, P.y, P.w, P.h] });
    m.gl.clearColor(0, 0, 0, 0);
    m.gl.clear(m.gl.COLOR_BUFFER_BIT);
    pinta(t);
  };
  pintaEn(ms / 2000); // se pinta una vez a mitad para que la tarjeta gráfica no se atasque luego
  pintaEn(0);
  m.gl.finish();
  return { ms, pintaEn };
}

/** @returns {Promise<boolean>} falso si no se ha podido hacer (y la pantalla sigue como estaba o ya con la lista) */
async function fluye(raiz, previo, cual, abre, vale) {
  const { m } = previo;
  try {
    const a = monta(raiz, cual, previo, abre);
    if (!a) return false;
    raiz.append(m.lz);
    let corta = false;
    m.lz.addEventListener('click', () => { corta = true; }, { once: true });
    await new Promise((ok, mal) => {
      let t0 = 0;
      const paso = (ya) => {
        t0 ||= ya;
        const t = Math.min(ya - t0, a.ms);
        if (corta || !m.lz.isConnected || m.gl.isContextLost() || !vale()) return ok(undefined);
        try { a.pintaEn(t / 1000); } catch (e) { return mal(e); }
        return t < a.ms ? requestAnimationFrame(paso) : ok(undefined);
      };
      requestAnimationFrame(paso);
    });
    await an(m.lz, [{ opacity: 1 }, { opacity: 0 }], corta ? 200 : 130, { easing: 'linear' }).finished.catch(() => {});
    return true;
  } finally {
    m.fuera();
  }
}

/**
 * Lee el ticket en pantalla y abre la lista. Se salta tocando.
 * @param {object} o
 * @param {HTMLElement} o.raiz la app
 * @param {string} o.url la foto
 * @param {import('../../domain/ticket-lector.js').Marca[]} o.lineas
 * @param {string} o.cual una de CUALES
 * @param {() => void} o.abre pinta «Repartir por líneas»; llamarla dos veces no hace nada
 * @param {() => boolean} o.vale ¿sigue abierto ese gasto con esa foto?
 */
export async function lectura({ raiz, url, lineas, cual, abre, vale }) {
  try {
    if (FLUIDAS[cual]) {
      const previo = await Promise.race([prepara(raiz, url, lineas, cual), espera(1500)]);
      if (previo) await sinTeclado(raiz, previo.H);
      if (!vale() || !q('#f-lineas', raiz)) return; // se ha cerrado, o la lista se ha abierto con otro toque
      if (previo && !previo.m.gl.isContextLost() && raiz.clientWidth === previo.W && raiz.clientHeight === previo.H) {
        listo = null; // ya es de la animación: ella lo suelta
        if (await fluye(raiz, previo, cual, abre, vale).catch((e) => void console.error(e))) return;
      }
      if (!q('#f-lineas', raiz)) return; // la lista ya está puesta
      cual = 'luz';
    }
    const acaba = await lee(raiz, url, lineas, cual);
    abre();
    acaba();
  } finally {
    suelta();
  }
}
