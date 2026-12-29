// Recordar una deuda (SPEC 3.5): la hoja con la tarjeta del importe y el mensaje que se va a enviar.
// La tarjeta es una imagen cuadrada que se comparte junto al texto: en WhatsApp llega como foto con
// el importe bien grande, que es lo que una vista previa de enlace no puede enseñar desde GitHub Pages.
// Lleva siempre los colores oscuros de la marca, aunque la app esté en modo claro: es una pieza de TrikiTown.
// Es la que sale puesta. Las demás se eligen en el catálogo (SPEC 3.32): catalogo.js y la carpeta imagenes/.
import * as A from '../../lib/almacen.js?v=0.9.54';
import { formato } from '../../domain/dinero.js?v=0.9.54';
import { esc, icono, I } from '../../ui/html.js?v=0.9.54';
import { avatarEn } from '../../ui/avatar-imagen.js?v=0.9.54';
import { fotosDe } from '../../lib/perfil.js?v=0.9.54';
import { txt } from '../../lib/idioma.js?v=0.9.54';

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

/** Nombre del fichero, sin extensión: "triki-recordatorio-leo". */
export const archivoRecordatorio = (deudor) =>
  `triki-recordatorio-${deudor.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deuda'}`;

/**
 * @param {any} g el grupo
 * @param {{ de: string, importe: number }} p el pago pendiente
 * @param {number} nivel 0, 1 o 2
 * @param {string} texto el mensaje, con el enlace
 */
export function hojaRecordar(g, p, nivel, texto) {
  const deudor = A.miembro(g, p.de).nombre;
  return `<div class="rec"><div class="grab"></div><h1>${txt('Recordar a {nombre}', { nombre: esc(deudor) })}</h1>
    <p class="mut peq">${EXPLICA[nivel]}</p>
    <button class="rec-foto" data-a="rec-elige" aria-labelledby="rec-elige tarjeta-deuda"><canvas id="tarjeta-deuda" role="img" aria-label="${txt('Tarjeta: {nombre} debe {nombre2}', { nombre: esc(deudor), nombre2: esc(formato(p.importe)) })}"></canvas></button>
    <div class="rec-dos"><button class="btn" id="rec-elige" data-a="rec-elige">${icono(I.rejilla)}${txt('Elegir imagen')}</button><button class="btn" data-a="rec-otra">${icono(I.mensaje)}${txt('Otra frase')}</button></div>
    <div class="card mensaje" id="rec-texto">${esc(texto).replace(/\n/g, '<br>')}</div>
    <div class="botones"><button class="btn pri" data-a="rec-enviar">${txt('Enviar con la imagen')}</button><button class="btn fijo" data-a="rec-solo">${txt('Solo texto')}</button></div></div>
    <div class="rec-cat" role="group" aria-label="${txt('Elige la imagen')}" inert><div class="grab"></div>
    <div class="ng-cab cat-cab"><button class="ng-atras" data-a="rec-atras" aria-label="${txt('Volver')}">${icono(I.atras)}</button><h1>${txt('Elige la imagen')}</h1></div>
    <div class="cat-rej"></div></div>`;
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

/** Recorta un texto con "…" para que quepa en `ancho`. */
function cabe(ctx, s, ancho) {
  if (ctx.measureText(s).width <= ancho) return s;
  while (s && ctx.measureText(`${s}…`).width > ancho) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

/**
 * Dibuja la tarjeta del importe. El fichero lo hace catalogo.js, con la imagen ya a la vista.
 * @param {HTMLCanvasElement} lienzo
 * @param {any} g el grupo
 * @param {{ de: string, a: string, importe: number }} p
 * @param {number} nivel
 */
export async function pintaTarjeta(lienzo, g, p, nivel) {
  await document.fonts.load('700 30px Sora').catch(() => null); // sin la letra, el logotipo sale con la del sistema
  const s = getComputedStyle(document.documentElement);
  const SISTEMA = s.getPropertyValue('--font-sistema').trim() || 'system-ui, sans-serif';
  const color = COLOR_NIVEL[nivel] ?? MARCA.acc;
  const deudor = A.miembro(g, p.de);
  const cobra = A.miembro(g, p.a);
  const fotos = await fotosDe([deudor, cobra]);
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
  for (const [m, x] of [[deudor, -46], [cobra, 46]]) {
    avatarEn(ctx, m, fotos.get(m.foto), LADO / 2 + x, cy, 52, { fondo: s.getPropertyValue(`--av-${m.color}`).trim() || MARCA.acc, tinta: MARCA.bg, letra: SISTEMA });
  }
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
}

/** Las dos personas, con su foto si la tienen y su color, para las imágenes del catálogo. */
export async function personasDe(g, p) {
  const deudor = A.miembro(g, p.de), cobra = A.miembro(g, p.a), fotos = await fotosDe([deudor, cobra]);
  const s = getComputedStyle(document.documentElement);
  const persona = (m) => ({ nombre: m.nombre, avatar: m.avatar, foto: fotos.get(m.foto) ?? null, color: s.getPropertyValue(`--av-${m.color}`).trim() || MARCA.acc });
  return { quien: persona(deudor), cobrador: persona(cobra) };
}
