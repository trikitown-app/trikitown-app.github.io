// Lo que alguien escribe o pega como importe → la forma de dentro («1234,56»). Sin red ni interfaz.
import { enIngles } from '../lib/idioma.js?v=0.9.56';

/** El signo de los miles en lo que se enseña: «.» en español, «,» en inglés. */
const MILES = enIngles() ? ',' : '.';

// Una sola cifra: seguida («1.234,56», «,5») o con los miles separados por un espacio o un apóstrofo («1 000», «1'234.50»).
const CIFRA = /^(?:\d{1,3}(?:[\s'’]\d{3})+(?:[.,]\d*)?|\d[\d.,]*|[.,]\d+)$/;
const CUENTA = '+\\-−–—*×÷=()%'; // con uno de estos signos es una cuenta, o un importe negativo

/** Lo escrito sin lo que acompaña a la cifra: la moneda y las palabras («€ 12», «Total: 12,50 €», «S/ 25»). Los signos de cuenta se quedan. */
const sinAdornos = (texto) =>
  texto
    .replace(/(\d)[.,][-–—](?=\D*$)/, '$1') // «12,– €»: sin céntimos, como en los precios alemanes
    .replace(/[\p{L}\p{Sc}]+\.?/gu, ' ') // «Rs. 500»: el punto es de la abreviatura
    .replace(new RegExp(`^[^\\d.,${CUENTA}]+|[^\\d.,${CUENTA}]+$`, 'g'), '');

/**
 * Un importe tal como se escribe o se pega, con coma o con punto, con o sin miles y con el símbolo de la moneda:
 * «12,5», «12.50», «1.234,56 €», «$1,234.56», «1 000». Devuelve la forma de dentro («1234,56»: solo cifras y una coma decimal).
 * - Con los dos signos, el último es el decimal y el otro, los miles.
 * - Un solo signo repetido de tres en tres cifras («1.234.567») son miles.
 * - Un solo signo con tres cifras detrás («1.234», «1,234») es dudoso: son miles si es el signo de miles del idioma, y decimales si no.
 * - En lo demás, el signo es el decimal: el teclado del móvil solo trae uno, y es la coma o el punto según la región, no según el idioma.
 * Lo que no es un importe («1,2,3», «12 + 8», «-12,50») vuelve con comas de más, y `aCentimos` lo dará por no válido: juntar
 * sus cifras daría otro importe. Sin cifras, ''.
 * @param {any} texto
 * @param {'.'|','} [miles] el signo de los miles del idioma (para las pruebas)
 * @returns {string}
 */
export function importeEscrito(texto, miles = MILES) {
  const cifra = sinAdornos(String(texto ?? ''));
  const t = cifra.replace(/[^\d.,]/g, '');
  if (/\d/.test(t) && !CIFRA.test(cifra)) return ',,';
  const ult = Math.max(t.lastIndexOf('.'), t.lastIndexOf(','));
  if (ult < 0) return t;
  const signo = t[ult];
  const otro = signo === '.' ? ',' : '.';
  const ent = t.slice(0, ult);
  /** ¿Cifras de tres en tres con ese signo? «1.234.567» */
  const deMiles = (s, sep) => new RegExp(`^[1-9]\\d{0,2}(\\${sep}\\d{3})+$`).test(s);
  if (!ent.includes(otro) && deMiles(t, signo) && (ent.includes(signo) || signo === miles)) return t.split(signo).join('');
  if (ent.includes(signo) || (ent.includes(otro) && !deMiles(ent, otro))) return t.replace(/\./g, ',');
  return `${ent.split(otro).join('') || '0'},${t.slice(ult + 1)}`;
}

/**
 * ¿Se puede tomar lo pegado como un importe? No, si no hay una sola cifra («12 + 8», «hola») o si es dudosa: con tres
 * decimales («10,999») puede ser diez mil escrito en otro idioma. Vacío, sí: es borrar.
 * @param {any} texto
 * @param {'.'|','} [miles] el signo de los miles del idioma (para las pruebas)
 */
export function seEntiende(texto, miles = MILES) {
  const t = String(texto ?? '').trim();
  return !t || /^(?:\d+(?:,(?:\d{0,2}|\d{4,}))?|0+,\d{3})$/.test(importeEscrito(t, miles));
}

/** ¿Se ha tecleado una cuenta? En el móvil el teclado no trae esos signos; en un ordenador, sí. */
export const esCuenta = (texto) => new RegExp(`[${CUENTA}/]`).test(String(texto ?? ''));

/** Las cifras enteras que caben al escribir un importe. En las monedas sin céntimos son más: `cifrasImporte`, en monedas.js. */
export const CIFRAS = 6;

/**
 * Lo más que puede valer un importe guardado. Lo tecleado llega a `importeMaximo` (monedas.js), pero en la moneda del grupo puede
 * ser mucho más: 700 € son 1.218.000 wones. Hasta aquí nunca se cambia por cero.
 */
export const IMPORTE_POSIBLE = 10_000_000_000_000;

/** ¿Se están tecleando más cifras de las que caben? No entran, y hay que decirlo: si no, 1200000 se guardaría como 120.000. */
export const noCabe = (texto, cifras = CIFRAS) => String(texto ?? '').replace(/\./g, ',').split(',')[0].replace(/\D/g, '').replace(/^0+/, '').length > cifras;

/**
 * Limpia lo escrito en el importe: coma decimal (el punto vale, en cualquier idioma: el teclado del móvil trae uno u otro
 * según la región), las cifras enteras que admite la moneda y dos decimales como máximo. Lo pegado puede traer miles («1.234,56»): se entiende entero.
 * @param {any} crudo
 * @param {boolean} [pegado] llegó de golpe (pegar, soltar, dictar)
 * @param {'.'|','} [miles] el signo de los miles del idioma (para las pruebas)
 * @param {number} [cifras] las cifras enteras que caben
 * @returns {string|null} null si lo pegado no cabe: no se recorta, porque sería otra cifra. '' si no se entiende
 */
export function limpiaImporte(crudo, pegado = false, miles = MILES, cifras = CIFRAS) {
  if (pegado && !seEntiende(crudo, miles)) return '';
  const t = (pegado ? importeEscrito(crudo, miles) : String(crudo ?? '').replace(/\./g, ',')).replace(/[^\d,]/g, '');
  const coma = t.indexOf(',');
  const todos = (coma < 0 ? t : t.slice(0, coma)).replace(/^0+(?=\d)/, '');
  if (pegado && todos.length > cifras) return null;
  const enteros = todos.slice(0, cifras);
  if (coma < 0) return enteros;
  return `${enteros || '0'},${t.slice(coma + 1).replace(/,/g, '').slice(0, 2)}`;
}
