// Leer la foto de un ticket (SPEC 3.30): la prepara y se la da al lector de textos de la app.
// Qué es cada línea lo decide domain/ticket-lector.js.
import { abre, aTexto } from './tickets.js?v=0.9.55';
import { esAppAndroid, leeTextosNativo } from './plataforma.js?v=0.9.55';
import { cajasDeGoogle } from '../domain/ticket-lector.js?v=0.9.55';
import { medidaReducida } from '../domain/tickets.js?v=0.9.55';

/** Más grande que la que se sube: la letra pequeña de un ticket largo se pierde a 1.600 px. */
const LADO_LECTURA = 3000;
const CALIDAD = 0.9;

/**
 * Los textos de la foto con sus esquinas (vacío si no se lee nada) y lo que mide la foto en esos mismos píxeles.
 * @param {File} archivo
 * @returns {Promise<{ trozos: import('../domain/ticket-lector.js').Trozo[], ancho: number, alto: number }>}
 */
export async function leeFoto(archivo) {
  const img = await abre(archivo); // el navegador ya la gira según su orientación
  const { ancho, alto } = medidaReducida(img.naturalWidth, img.naturalHeight, LADO_LECTURA);
  const lienzo = Object.assign(document.createElement('canvas'), { width: ancho, height: alto });
  const c = lienzo.getContext('2d');
  c.fillStyle = '#fff'; // una captura con transparencia quedaría en negro
  c.fillRect(0, 0, ancho, alto);
  c.drawImage(img, 0, 0, ancho, alto);
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', CALIDAD));
  lienzo.width = lienzo.height = 0; // el iPhone tarda en soltar la memoria de un lienzo grande
  if (!blob) return { trozos: [], ancho, alto };
  const texto = await aTexto(blob);
  const trozos = await leeTextosNativo(texto.slice(texto.indexOf(',') + 1));
  return { trozos: esAppAndroid ? cajasDeGoogle(trozos) : trozos, ancho, alto };
}
