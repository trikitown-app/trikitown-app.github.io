// El catálogo de imágenes de «Recordar» (SPEC 3.32): la imagen grande del panel, las trece en dos columnas y el paso de
// una a otras, «Se hace sitio»: la grande encoge hasta su hueco y, al elegir, la tocada crece hasta el sitio de la grande.
// Las imágenes se dibujan de una en una y sin prisa, con el panel ya quieto, y se copian en pequeño a su hueco.
import { esc } from '../../ui/html.js?v=0.9.53';

const version = new URL(import.meta.url).search;
let pide = null, fallos = 0;
/** Las imágenes se cargan al abrir el primer recordatorio, con la misma versión que este módulo. Si fallan, la próxima vez se piden con otra dirección: el navegador recuerda el fallo. */
const carga = () => (pide ??= import(`./imagenes/imagenes.js${version}${fallos ? `${version ? '&' : '?'}i=${fallos}` : ''}`).catch((e) => ((pide = null), fallos++, Promise.reject(e))));

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const SALE = 'cubic-bezier(.23, 1, .32, 1)', PANEL = 'cubic-bezier(.32, .72, 0, 1)'; // --ease-out y --ease-drawer
const LADO_CELDA = 720; // de sobra para el hueco y suficiente mientras crece
const espera = (ms) => new Promise((ok) => setTimeout(ok, ms));
/** Un tiempo de tokens.css, en ms. */
const tiempo = (n) => { const v = getComputedStyle(document.documentElement).getPropertyValue(n).trim(); return (parseFloat(v) || 0) * (v.endsWith('ms') ? 1 : 1000); };
const q = (s, r = document) => r.querySelector(s);

/** El recordatorio abierto. `k` es la imagen puesta: 0, la tarjeta de siempre; desde 1, las del catálogo. */
let R = null;
const vivo = (r) => R === r && r.grande.isConnected;
export const abierto = () => !!R?.abierto && R.grande.isConnected;
/** El fichero de la imagen puesta, listo para compartir (el iPhone lo necesita hecho antes del toque). */
export const archivo = () => R?.archivos[R.k] ?? null;
/** Se ha cerrado el panel: lo que quede por dibujar ya no hace falta. */
export function apaga() {
  const r = R;
  R = null;
  // Los lienzos se vacían con el panel ya abajo: el iPhone tiene un límite de memoria para ellos y tarda en recogerlos.
  if (r) setTimeout(() => { for (const c of [r.taller, ...r.celdas.map((x) => q('canvas', x))]) c.width = c.height = 0; }, 2 * tiempo('--t-sheet'));
}

/**
 * Enciende el panel recién abierto.
 * @param {{ nombre: string, importe: string, tarjeta: (lienzo: HTMLCanvasElement) => Promise<void>, datos: (L: any) => Promise<any>, falla: (que: 'catalogo'|'imagen') => void }} o
 *   `nombre` del fichero sin extensión, `tarjeta` dibuja la de siempre y `datos` da lo que necesitan las demás
 */
export function enciende(o) {
  const rec = q('#hoja .rec'), cat = q('#hoja .rec-cat');
  const r = R = {
    o, rec, cat, marco: q('.rec-foto', rec), grande: q('.rec-foto canvas', rec), manda: q('[data-a="rec-enviar"]', rec), rejilla: q('.cat-rej', cat),
    celdas: [], hechas: new Set(), archivos: [], k: 0, abierto: false, turno: 0, pedido: 0, corren: [], anda: null, cola: Promise.resolve(), taller: document.createElement('canvas'), L: null, d: null, lista: null,
  };
  prepara(r);
  r.lista = ponRejilla(r);
  r.lista.then(() => dibujaTodas(r), () => {});
}

/** Los dibujos van en fila: comparten lienzo. */
const enFila = (r, hace) => (r.cola = r.cola.then(() => (vivo(r) ? hace() : null)).catch((e) => void (vivo(r) && console.warn('imagen para recordar', e))));
/** Lo que viene de la red (las fotos de perfil y la de Noticias) se espera fuera de la fila: una lenta no frena a las demás. Si no llegan, `false`. */
const llega = async (r, k) => !k || Promise.all([r.d, r.L.IMAGENES[k - 1].fondo?.()]).then(() => true, () => false);

async function ponRejilla(r) {
  r.L = await carga();
  if (!vivo(r)) return;
  r.d = r.o.datos(r.L); // espera la foto de quien debe: el catálogo se abre sin ella y las imágenes van llegando
  const nombres = [r.grande.getAttribute('aria-label'), ...r.L.IMAGENES.map((i) => `${i.nombre}: ${r.o.importe}`)];
  r.rejilla.innerHTML = nombres.map((n, i) => `<button class="cat-foto" data-a="rec-foto" data-v="${i}" aria-label="${esc(n)}"><canvas width="${LADO_CELDA}" height="${LADO_CELDA}"></canvas></button>`).join('');
  r.celdas = [...r.rejilla.children];
  if (r.hechas.has(0)) copia(r.grande, r.celdas[0]);
  marca(r);
}

/** Dibuja la imagen `k` en el lienzo del taller. */
const dibuja = async (r, k) => (k ? r.L.pinta(r.taller, r.L.IMAGENES[k - 1], await r.d) : r.o.tarjeta(r.taller));
function copia(de, celda) {
  if (!celda) return;
  const c = q('canvas', celda), x = c.getContext('2d');
  x.imageSmoothingQuality = 'high';
  x.drawImage(de, 0, 0, c.width, c.height);
  celda.classList.add('lista');
}
async function dibujaCelda(r, k) {
  const ok = await llega(r, k);
  return enFila(r, async () => {
    if (r.hechas.has(k)) return;
    try {
      if (!ok) throw new Error('falta una foto');
      await dibuja(r, k);
    } catch (e) {
      r.celdas[k].hidden = k !== r.k; // sin su foto no se puede mandar
      throw e;
    }
    if (!vivo(r)) return;
    r.hechas.add(k);
    copia(r.taller, r.celdas[k]);
  });
}
async function dibujaTodas(r) {
  await espera(tiempo('--t-sheet')); // el panel termina de subir
  for (let k = 1; k < r.celdas.length && vivo(r); k++) {
    await r.anda;
    await dibujaCelda(r, k);
    await espera(16); // un respiro, para que la pantalla responda
  }
}

/** La imagen puesta, a tamaño completo, y su fichero. Sin él no se puede enviar: se dice, y volver a pasar por el catálogo lo intenta otra vez. */
async function prepara(r) {
  const k = r.k;
  r.manda.disabled = !r.archivos[k];
  const ok = await llega(r, k);
  if (ok) await enFila(r, async () => {
    if (r.k !== k) return;
    await dibuja(r, k);
    if (!vivo(r)) return;
    r.hechas.add(k);
    if (r.k === k) {
      r.grande.width = r.taller.width;
      r.grande.height = r.taller.height;
      r.grande.getContext('2d').drawImage(r.taller, 0, 0);
      copia(r.grande, r.celdas[k]);
    }
    if (r.archivos[k]) return;
    const blob = await new Promise((ok) => r.taller.toBlob(ok, k ? 'image/jpeg' : 'image/png', 0.9));
    if (blob) r.archivos[k] = new File([blob], `${r.o.nombre}${k ? `-${r.L.IMAGENES[k - 1].id}.jpg` : '.png'}`, { type: blob.type });
  });
  if (!vivo(r) || r.k !== k) return;
  r.manda.disabled = !r.archivos[k];
  if (!r.archivos[k]) r.o.falla('imagen');
}

// ---------- Se hace sitio ----------

const marca = (r) => r.celdas.forEach((c, i) => { c.classList.toggle('on', i === r.k); c.setAttribute('aria-pressed', i === r.k); });
const demas = (r) => [...r.rec.children].filter((n) => n !== r.marco && !n.classList.contains('grab'));
function mueve(r, n, cuadros, ms, curva = SALE, delay = 0) {
  const a = n.animate(cuadros, { duration: ms, easing: curva, delay, fill: 'both' });
  r.corren.push(a);
  return a;
}
const suelta = (r) => { for (const a of r.corren) a.cancel(); r.corren = []; for (const c of r.celdas) c.style.zIndex = ''; };
/** Lo que hay que mover la celda para que quede justo encima de la imagen grande. */
function haciaLaGrande(r, c) {
  const a = c.getBoundingClientRect(), b = r.marco.getBoundingClientRect();
  return `translate(${b.left + b.width / 2 - a.left - a.width / 2}px, ${b.top + b.height / 2 - a.top - a.height / 2}px) scale(${b.width / a.width})`;
}
/** Las celdas a la vista, menos la que viaja, con lo lejos que están de ella. */
function vecinas(r, yo) {
  const h = r.cat.getBoundingClientRect(), y = yo.getBoundingClientRect();
  return r.celdas.filter((c) => c !== yo && !c.hidden).map((c) => [c, c.getBoundingClientRect()]).filter(([, a]) => a.bottom > h.top && a.top < h.bottom)
    .map(([c, a]) => [c, Math.hypot(a.left - y.left, a.top - y.top) / a.width]);
}
/** Corre una animación hasta el final. Si a mitad se toca otra cosa, `false`: ya manda la nueva. */
async function corre(r, a) {
  const t = r.turno;
  r.anda = a.finished.catch(() => {});
  await r.anda;
  return vivo(r) && t === r.turno;
}

export async function abre() {
  const r = R;
  if (!r || r.abierto) return;
  r.pedido++;
  try {
    await r.lista;
  } catch {
    r.lista = ponRejilla(r); // la primera vez no llegaron: se prueba otra vez
    try { await r.lista; } catch { return vivo(r) ? r.o.falla('catalogo') : undefined; }
    dibujaTodas(r);
  }
  if (!vivo(r) || r.abierto) return;
  r.turno++;
  suelta(r);
  r.abierto = true;
  marca(r);
  r.cat.classList.add('abierto', 'anda');
  r.cat.classList.remove('puesto');
  r.rec.inert = true;
  r.cat.inert = false;
  const yo = r.celdas[r.k];
  r.cat.scrollTop = r.k < 4 ? 0 : yo.offsetTop + yo.offsetHeight / 2 - r.cat.clientHeight / 2; // la puesta, siempre a la vista
  q('.ng-atras', r.cat).focus({ preventScroll: true });
  const ms = tiempo('--t-sheet');
  let a;
  if (quieto.matches) {
    demas(r).concat(r.marco).forEach((n) => mueve(r, n, [{ opacity: 1 }, { opacity: 0 }], ms));
    a = mueve(r, r.cat, [{ opacity: 0 }, { opacity: 1 }], ms);
  } else {
    r.marco.style.visibility = 'hidden';
    yo.style.zIndex = 3;
    demas(r).forEach((n) => mueve(r, n, [{ opacity: 1 }, { opacity: 0 }], 160));
    mueve(r, q('.cat-cab', r.cat), [{ opacity: 0 }, { opacity: 1 }], 240, SALE, 120);
    for (const [c, lejos] of vecinas(r, yo)) mueve(r, c, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 300, SALE, 70 + Math.min(180, lejos * 45));
    a = mueve(r, yo, [{ transform: haciaLaGrande(r, yo) }, { transform: 'none' }], ms, PANEL);
  }
  if (!(await corre(r, a))) return;
  r.cat.classList.add('puesto');
  r.cat.classList.remove('anda');
  suelta(r);
  r.marco.style.visibility = '';
}

/** Vuelve al panel con la imagen `k` puesta. */
export async function elige(k) {
  const r = R;
  if (!r?.abierto || !r.celdas[k]) return;
  const cambia = k !== r.k, yo = r.celdas[k], pedido = ++r.pedido;
  if (cambia && !r.hechas.has(k)) { // la han tocado antes de que le llegara el turno
    await dibujaCelda(r, k);
    if (!vivo(r) || pedido !== r.pedido || yo.hidden) return; // mientras tanto se ha tocado otra cosa
  }
  r.turno++;
  suelta(r);
  r.abierto = false;
  r.k = k;
  marca(r);
  r.cat.classList.add('anda');
  r.cat.classList.remove('puesto');
  r.rec.scrollTop = 0;
  if (cambia) { // al momento, la copia del catálogo; a tamaño completo, al llegar
    r.manda.disabled = !r.archivos[k];
    r.grande.getContext('2d').drawImage(q('canvas', yo), 0, 0, r.grande.width, r.grande.height);
    r.grande.setAttribute('aria-label', yo.getAttribute('aria-label'));
  }
  const ms = tiempo('--t-screen');
  let a;
  if (quieto.matches) {
    r.marco.style.visibility = '';
    a = mueve(r, r.cat, [{ opacity: 1 }, { opacity: 0 }], ms);
  } else {
    r.marco.style.visibility = 'hidden';
    yo.style.zIndex = 70; // por encima de la cabecera, que es fija
    mueve(r, q('.cat-cab', r.cat), [{ opacity: 1 }, { opacity: 0 }], 140);
    for (const [c] of vecinas(r, yo)) mueve(r, c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.94)' }], 180);
    demas(r).forEach((n) => mueve(r, n, [{ opacity: 0 }, { opacity: 1 }], 260, SALE, 150));
    a = mueve(r, yo, [{ transform: 'none' }, { transform: haciaLaGrande(r, yo) }], ms, PANEL);
  }
  const sigue = await corre(r, a);
  if (vivo(r) && r.k === k && (cambia || !r.archivos[k])) prepara(r);
  if (!sigue) return;
  r.marco.style.visibility = '';
  r.cat.classList.remove('abierto', 'anda');
  suelta(r);
  r.rec.inert = false;
  r.cat.inert = true;
  q('.rec-dos [data-a="rec-elige"]', r.rec).focus({ preventScroll: true });
}
/** Vuelve sin cambiar de imagen. */
export const vuelve = () => elige(R?.k ?? 0);
