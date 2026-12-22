// Imágenes del elefante para recordar una deuda: fotos de la mascota (hechas sin importe) a las que se
// les pinta encima la cantidad real. Van detrás de la tarjeta del importe en el carrusel de «Recordar».
// Coordenadas sobre la foto de 1080 × 1080.
import { formato } from '../../domain/dinero.js?v=0.9.40';
import { txt, enIngles } from '../../lib/idioma.js?v=0.9.40';

const LADO = 1080;
const C = { tx: '#FFFFFF', neg: '#FF6E6E', pos: '#5FD4A8', tinta: '#7A2418' };

/** Recorta un texto con "…" para que quepa en `ancho`. */
function cabe(ctx, s, ancho) {
  if (ctx.measureText(s).width <= ancho) return s;
  while (s && ctx.measureText(`${s}…`).width > ancho) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/** Varios trozos de texto seguidos, centrados en x, cada uno con su color. Encoge la letra si no cabe. */
function frase(ctx, trozos, x, y, ancho, peso, tam, familia) {
  let t = tam;
  const mide = () => trozos.reduce((a, [s]) => a + ctx.measureText(s).width, 0);
  ctx.font = `${peso} ${t}px ${familia}`;
  while (mide() > ancho && t > tam * 0.55) ctx.font = `${peso} ${(t -= 2)}px ${familia}`;
  let cx = x - mide() / 2;
  ctx.textAlign = 'left';
  for (const [s, color] of trozos) {
    ctx.fillStyle = color;
    ctx.fillText(s, cx, y);
    cx += ctx.measureText(s).width;
  }
}

const SORA = 'Sora, system-ui, sans-serif';
const SERIF = '"Rockwell", "Clarendon", Georgia, "Times New Roman", serif';

/**
 * Las escenas, en el orden del carrusel. `pinta` escribe el importe donde la foto lo dejó libre.
 * @type {{ id: string, nombre: string, pinta: (ctx: CanvasRenderingContext2D, d: { importe: string }) => void }[]}
 */
export const ESCENAS = [
  {
    id: 'ficha', nombre: txt('Ficha policial'),
    pinta(ctx, d) {
      ctx.fillStyle = 'rgba(255,255,255,.22)';
      ctx.fillRect(330, 858, 420, 2);
      frase(ctx, [[`${txt('DEUDA:')} `, C.tx], [d.importe, C.neg]], 540, 935, 500, 700, 54, SORA);
    },
  },
  {
    id: 'oeste', nombre: txt('Se busca'),
    pinta(ctx, d) {
      ctx.save();
      ctx.globalAlpha = 0.92;
      frase(ctx, [[d.importe, C.tinta]], 540, 918, 540, 900, 92, SERIF);
      ctx.restore();
    },
  },
  {
    id: 'error404', nombre: txt('Error 404'),
    pinta(ctx, d) {
      ctx.shadowColor = 'rgba(255,110,110,.55)';
      ctx.shadowBlur = 24;
      frase(ctx, [[`${txt('Faltan')} `, C.tx], [d.importe, C.neg]], 540, 150, 940, 800, 76, SORA);
      ctx.shadowBlur = 0;
      frase(ctx, [[txt('para seguir en el grupo'), 'rgba(255,255,255,.75)']], 540, 205, 900, 500, 34, SORA);
    },
  },
  {
    id: 'noticias', nombre: txt('Noticias'),
    pinta(ctx, d) {
      ctx.shadowColor = 'rgba(140,158,255,.8)';
      ctx.shadowBlur = 30;
      frase(ctx, [[d.importe, C.tx]], 756, 250, 580, 800, 104, SORA);
      ctx.shadowBlur = 0;
    },
  },
  {
    id: 'logro', nombre: txt('Logro'),
    pinta(ctx, d) {
      ctx.shadowColor = 'rgba(0,0,0,.6)';
      ctx.shadowBlur = 12;
      frase(ctx, [[`${txt('Para desbloquear «Pagué»:')} `, C.tx], [d.importe, C.pos]], 540, 372, 960, 600, 42, SORA);
      ctx.shadowBlur = 0;
    },
  },
  {
    id: 'juicio', nombre: txt('Sentencia'),
    pinta(ctx, d) {
      ctx.beginPath();
      ctx.roundRect(180, 146, 720, 94, 47);
      ctx.fillStyle = 'rgba(24,16,12,.82)';
      ctx.fill();
      frase(ctx, [[`${txt('Condenado a pagar')} `, C.tx], [d.importe, C.pos]], 540, 207, 660, 500, 46, SORA);
    },
  },
];

/** Fotos con el texto español dentro: tienen su versión inglesa en iconos/elefante/en/. */
const CON_TEXTO = new Set(['oeste', 'error404', 'noticias', 'logro', 'juicio']);

/** La foto de fondo de una escena (se pide una vez y se reutiliza). */
const fotos = new Map();
function foto(id) {
  if (!fotos.has(id)) {
    fotos.set(id, new Promise((ok, mal) => {
      const im = new Image();
      im.onload = () => ok(im);
      im.onerror = () => {
        fotos.delete(id);
        mal(new Error(`foto ${id}`));
      };
      im.src = `iconos/elefante/${enIngles() && CON_TEXTO.has(id) ? 'en/' : ''}${id}.jpg`;
    }));
  }
  return fotos.get(id);
}

/**
 * Dibuja una escena con el importe y devuelve la imagen para compartir (o null si la foto no carga).
 * @param {HTMLCanvasElement} lienzo
 * @param {typeof ESCENAS[number]} escena
 * @param {{ importe: number }} p
 * @returns {Promise<Blob|null>}
 */
export async function pintaElefante(lienzo, escena, p) {
  let im;
  try {
    [im] = await Promise.all([foto(escena.id), document.fonts.load('800 40px Sora')]);
  } catch {
    return null;
  }
  lienzo.width = LADO;
  lienzo.height = LADO;
  const ctx = lienzo.getContext('2d');
  ctx.drawImage(im, 0, 0, LADO, LADO);
  ctx.textBaseline = 'alphabetic';
  escena.pinta(ctx, { importe: formato(p.importe) });
  return new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', 0.88));
}
