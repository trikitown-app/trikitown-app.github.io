// Recordar una deuda (SPEC 3.5): la hoja con la tarjeta del importe y el mensaje que se va a enviar.
// La tarjeta es una imagen cuadrada que se comparte junto al texto: en WhatsApp llega como foto con
// el importe bien grande, que es lo que una vista previa de enlace no puede enseñar desde GitHub Pages.
// Lleva siempre los colores oscuros de la marca, aunque la app esté en modo claro: es una pieza de TrikiTown.
// Detrás de la tarjeta, en un carrusel, las imágenes del elefante con el mismo importe; al acabar vuelve la primera.
import * as A from '../../lib/almacen.js?v=0.9.46';
import { formato } from '../../domain/dinero.js?v=0.9.46';
import { esc } from '../../ui/html.js?v=0.9.46';
import { ESCENAS } from './elefantes.js?v=0.9.46';
import { txt } from '../../lib/idioma.js?v=0.9.46';

const LADO = 360;  // tamaño de diseño
const ESCALA = 3;  // la imagen sale a 1080 × 1080

/** Cómo se llama cada nivel en la hoja y en la tarjeta. */
export const NOMBRE_NIVEL = [txt('Primer aviso'), txt('Segundo aviso'), txt('Se busca')];
const EXPLICA = [
  txt('Primer aviso: tono amable. Si vuelves a recordárselo, sube de tono.'),
  txt('Segundo aviso: tono pícaro. El siguiente ya será épico.'),
  txt('Tono épico: para compartir en el grupo. Hace gracia y presiona.'),
];

const MARCA = { bg: '#0B0C0F', card: '#15171C', tx: '#FFFFFF', mut: 'rgba(255,255,255,.62)', acc: '#8C9EFF', neg: '#FF6E6E', ambar: '#F2B279' };
const COLOR_NIVEL = [MARCA.acc, MARCA.ambar, MARCA.neg];

/** Nombre del fichero: "triki-recordatorio-leo.png". */
export const archivoRecordatorio = (deudor) =>
  `triki-recordatorio-${deudor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deuda'}.png`;

/**
 * @param {any} g el grupo
 * @param {{ de: string, importe: number }} p el pago pendiente
 * @param {number} nivel 0, 1 o 2
 * @param {string} texto el mensaje, con el enlace
 */
export function hojaRecordar(g, p, nivel, texto) {
  const deudor = A.miembro(g, p.de).nombre;
  return `<div class="grab"></div><h1>${txt('Recordar a {nombre}', { nombre: esc(deudor) })}</h1>
    <p class="mut peq">${EXPLICA[nivel]}</p>
    <div class="carrusel" id="rec-carrusel" aria-label="${txt('Imagen que se envía: desliza para elegir otra')}">
      <div class="lienzo"><canvas id="tarjeta-deuda" role="img" aria-label="${txt('Tarjeta: {nombre} debe {nombre2}', { nombre: esc(deudor), nombre2: esc(formato(p.importe)) })}"></canvas></div>
      ${ESCENAS.map((e, i) => `<div class="lienzo"><canvas class="tarjeta-elefante" data-i="${i}" role="img" aria-label="${esc(e.nombre)}: ${esc(formato(p.importe))}"></canvas></div>`).join('')}
      <div class="lienzo" aria-hidden="true"><canvas id="tarjeta-vuelta"></canvas></div>
    </div>
    <div class="puntos" id="rec-puntos" aria-hidden="true">${['', ...ESCENAS].map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>
    <div class="card mensaje" id="rec-texto">${esc(texto).replace(/\n/g, '<br>')}</div>
    <button class="enlace" data-a="rec-otra">${txt('Otra frase')}</button>
    <div class="botones"><button class="btn pri" data-a="rec-enviar">${txt('Enviar con la imagen')}</button><button class="btn fijo" data-a="rec-solo">${txt('Solo texto')}</button></div>`;
}

/** Cambia el mensaje de la hoja sin volver a dibujar la tarjeta. */
export function ponTexto(nodo, texto) {
  if (nodo) nodo.innerHTML = esc(texto).replace(/\n/g, '<br>');
}

function caja(ctx, x, y, w, h, r, color) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = color;
  ctx.fill();
}

/** Avatar: círculo del color del miembro con su emoji o su inicial. */
function avatarEn(ctx, s, m, cx, cy, d, letra) {
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = s.getPropertyValue(`--av-${m.color}`).trim() || MARCA.acc;
  ctx.fill();
  ctx.fillStyle = '#0B0C0F';
  ctx.font = `700 ${d * 0.45}px ${letra}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.avatar || (m.nombre[0] ?? '?').toUpperCase(), cx, cy + 1);
}

/** Recorta un texto con "…" para que quepa en `ancho`. */
function cabe(ctx, s, ancho) {
  if (ctx.measureText(s).width <= ancho) return s;
  while (s && ctx.measureText(`${s}…`).width > ancho) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/**
 * Dibuja la tarjeta del importe y devuelve la imagen PNG para compartir.
 * @param {HTMLCanvasElement} lienzo
 * @param {any} g el grupo
 * @param {{ de: string, a: string, importe: number }} p
 * @param {number} nivel
 * @returns {Promise<Blob|null>}
 */
export async function pintaTarjeta(lienzo, g, p, nivel) {
  await document.fonts.load('700 30px Sora');
  const s = getComputedStyle(document.documentElement);
  const SISTEMA = s.getPropertyValue('--font-sistema').trim() || 'system-ui, sans-serif';
  const color = COLOR_NIVEL[nivel] ?? MARCA.acc;
  const deudor = A.miembro(g, p.de);
  const cobra = A.miembro(g, p.a);
  const P = 24;

  lienzo.width = LADO * ESCALA;
  lienzo.height = LADO * ESCALA;
  const ctx = lienzo.getContext('2d');
  ctx.scale(ESCALA, ESCALA);

  // Fondo con luz del color del nivel arriba a la derecha.
  ctx.fillStyle = MARCA.bg;
  ctx.fillRect(0, 0, LADO, LADO);
  const luz = ctx.createRadialGradient(LADO * 0.8, 0, 0, LADO * 0.8, 0, LADO);
  luz.addColorStop(0, `${color}55`);
  luz.addColorStop(1, 'transparent');
  ctx.fillStyle = luz;
  ctx.fillRect(0, 0, LADO, LADO);

  // Cabecera: logotipo y nivel.
  ctx.textBaseline = 'alphabetic';
  ctx.textAlign = 'left';
  ctx.font = '700 20px Sora';
  ctx.fillStyle = MARCA.tx;
  ctx.fillText(txt('Triki'), P, P + 18);
  const w = ctx.measureText('Triki').width;
  ctx.fillStyle = MARCA.acc;
  ctx.fillText(txt('Town'), P + w, P + 18);
  const etiqueta = NOMBRE_NIVEL[nivel].toUpperCase();
  ctx.font = `700 11px ${SISTEMA}`;
  ctx.letterSpacing = '1px';
  const we = ctx.measureText(etiqueta).width + 20;
  caja(ctx, LADO - P - we, P + 1, we, 24, 12, `${color}33`);
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(etiqueta, LADO - P - we / 2, P + 17);
  ctx.letterSpacing = '0px';

  // Quién debe a quién.
  const cy = 118;
  avatarEn(ctx, s, deudor, LADO / 2 - 46, cy, 52, SISTEMA);
  avatarEn(ctx, s, cobra, LADO / 2 + 46, cy, 52, SISTEMA);
  ctx.fillStyle = MARCA.mut;
  ctx.font = `600 18px ${SISTEMA}`;
  ctx.textBaseline = 'middle';
  ctx.fillText('→', LADO / 2, cy);
  ctx.textBaseline = 'alphabetic';

  // El importe, lo más grande.
  // Si no cabe, encoge la letra: un importe cortado con «…» no sirve para pagar.
  const importe = formato(p.importe);
  let tam = 64;
  do ctx.font = `800 ${tam}px ${SISTEMA}`; while (ctx.measureText(importe).width > LADO - 2 * P && (tam -= 2) > 20);
  ctx.fillStyle = MARCA.tx;
  ctx.fillText(importe, LADO / 2, 222);
  ctx.font = `500 16px ${SISTEMA}`;
  ctx.fillStyle = MARCA.tx;
  ctx.fillText(cabe(ctx, txt('{nombre} debe a {nombre2}', { nombre: deudor.nombre, nombre2: cobra.nombre }), LADO - 2 * P), LADO / 2, 254);
  ctx.font = `400 14px ${SISTEMA}`;
  ctx.fillStyle = MARCA.mut;
  ctx.fillText(cabe(ctx, txt('«{x}»', { x: g.nombre }), LADO - 2 * P), LADO / 2, 276);

  // Pie.
  caja(ctx, P, LADO - P - 40, LADO - 2 * P, 40, 20, MARCA.card);
  ctx.font = `600 13px ${SISTEMA}`;
  ctx.fillStyle = MARCA.acc;
  ctx.fillText(txt('Lo tienes en TrikiTown · enlace abajo'), LADO / 2, LADO - P - 15);
  ctx.textAlign = 'left';

  return new Promise((ok) => lienzo.toBlob(ok, 'image/png'));
}
