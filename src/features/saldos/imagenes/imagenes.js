// Las doce imágenes para recordar que se eligen en el catálogo, además de la tarjeta de siempre (SPEC 3.32).
// Se dibujan en el móvil con el importe, los nombres y las fotos de verdad. Este módulo se carga al abrir «Recordar».
import { LADO, SORA, foco, pon } from './pincel.js?v=0.9.57';
import { camino, cifra } from './sobrias.js?v=0.9.57';
import { paquete, rasca, farola, gira, multa } from './papeles.js?v=0.9.57';
import { medicina, aeropuerto, cine, museo } from './objetos.js?v=0.9.57';
import { formato, monedaActiva } from '../../../domain/dinero.js?v=0.9.57';
import { simbolo } from '../../../domain/monedas.js?v=0.9.57';
import { txt, txtN, locale, enIngles } from '../../../lib/idioma.js?v=0.9.57';

const DIA = 86_400_000;
const ESPERA = 8000; // con mala red, lo más que se espera una foto

/** La única con foto: el elefante en las noticias, hecho sin importe. En inglés tiene la suya. */
let estudio = null;
function fotoNoticias() {
  estudio ??= new Promise((ok, mal) => {
    const im = new Image();
    const falla = () => {
      estudio = null; // la próxima vez se vuelve a pedir
      mal(new Error('foto noticias'));
    };
    const reloj = setTimeout(falla, ESPERA);
    im.onload = () => (clearTimeout(reloj), ok(im));
    im.onerror = () => (clearTimeout(reloj), falla());
    im.src = `iconos/elefante/${enIngles() ? 'en/' : ''}noticias.jpg`;
  });
  return estudio;
}
const noticias = {
  id: 'noticias', nombre: txt('Noticias'), fondo: fotoNoticias,
  pinta(ctx, d, foto) {
    ctx.drawImage(foto, 0, 0, LADO, LADO);
    foco(ctx, 756, 215, 330, 'rgb(140 158 255 / .30)', 'rgb(140 158 255 / 0)');
    pon(ctx, d.importe, 756, 250, { peso: 800, tam: 104, familia: SORA, color: '#fff', ancho: 580 });
  },
};

/** En el orden del catálogo, detrás de la tarjeta de siempre. */
export const IMAGENES = [camino, cifra, paquete, rasca, farola, medicina, aeropuerto, cine, museo, gira, multa, noticias];

/**
 * Lo que recibe cada imagen. `dias` son los que han pasado desde el primer aviso: en el primero es 0 y no se dice ninguno.
 * @param {{ quien: any, cobrador: any, importe: number, grupo: string, dias: number }} o las personas: { nombre, avatar, foto, color }
 */
export function datosDe({ quien, cobrador, importe, grupo, dias }) {
  const primero = new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' }).format(new Date(Date.now() - dias * DIA));
  return {
    quien, cobrador, grupo, dias, deudor: quien.nombre, cobra: cobrador.nombre,
    cuanto: txtN(dias, '1 día', '{n} días'),
    importe: formato(importe), simbolo: simbolo(monedaActiva()), cifras: String(importe).padStart(6, '0'), anio: new Date().getFullYear(),
    // Las fechas de la gira: cuándo se avisó, hoy y mañana. [fecha, qué pasa, es la buena]
    fechas: [
      ...(dias ? [[primero, txt('Aplazado'), false]] : []),
      [txt('Hoy'), dias ? txt('Última fecha') : txt('Única fecha'), true],
      [txt('Mañana'), txt('Cancelado'), false],
    ],
  };
}

/** Dibuja una imagen en el lienzo, a 1080 × 1080. Si le falta su foto, falla sin tocarlo. */
export async function pinta(lienzo, imagen, d) {
  const [foto] = await Promise.all([imagen.fondo?.(), ...[500, 600, 700, 800].map((p) => document.fonts.load(`${p} 40px Sora`).catch(() => null))]); // sin la letra, sale con la del sistema
  lienzo.width = lienzo.height = LADO;
  const ctx = lienzo.getContext('2d');
  ctx.save();
  imagen.pinta(ctx, d, foto);
  ctx.restore();
}
