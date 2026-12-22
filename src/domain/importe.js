// Lo que alguien escribe o pega como importe → la forma de dentro («1234,56»). Sin red ni interfaz.
import { enIngles } from '../lib/idioma.js?v=0.9.35';

/** El signo de los miles en lo que se enseña: «.» en español, «,» en inglés. */
const MILES = enIngles() ? ',' : '.';

/**
 * Un importe tal como se escribe o se pega, con coma o con punto, con o sin miles y con el símbolo de la moneda:
 * «12,5», «12.50», «1.234,56 €», «$1,234.56», «1 000». Devuelve la forma de dentro («1234,56»: solo cifras y una coma decimal).
 * - Con los dos signos, el último es el decimal y el otro, los miles.
 * - Un solo signo repetido de tres en tres cifras («1.234.567») son miles.
 * - Un solo signo con tres cifras detrás («1.234», «1,234») es dudoso: son miles si es el signo de miles del idioma, y decimales si no.
 * - En lo demás, el signo es el decimal: el teclado del móvil solo trae uno, y es la coma o el punto según la región, no según el idioma.
 * Lo que no es un importe («1,2,3») vuelve con sus comas, y `aCentimos` lo dará por no válido. Sin cifras, ''.
 * @param {any} texto
 * @param {'.'|','} [miles] el signo de los miles del idioma (para las pruebas)
 * @returns {string}
 */
export function importeEscrito(texto, miles = MILES) {
  const t = String(texto ?? '').replace(/[^\d.,]/g, '');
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

/** Lo más que cabe en el importe de un gasto, en céntimos: seis cifras enteras y dos decimales. */
export const IMPORTE_MAXIMO = 99999999;

/**
 * Limpia lo escrito en el importe: coma decimal (el punto vale, en cualquier idioma: el teclado del móvil trae uno u otro
 * según la región), seis cifras enteras y dos decimales como máximo. Lo pegado puede traer miles («1.234,56»): se entiende entero.
 * @param {any} crudo
 * @param {boolean} [pegado] llegó de golpe (pegar, soltar, dictar)
 * @param {'.'|','} [miles] el signo de los miles del idioma (para las pruebas)
 * @returns {string|null} null si lo pegado pasa de IMPORTE_MAXIMO: no se recorta, porque sería otra cifra
 */
export function limpiaImporte(crudo, pegado = false, miles = MILES) {
  const t = (pegado ? importeEscrito(crudo, miles) : String(crudo ?? '').replace(/\./g, ',')).replace(/[^\d,]/g, '');
  const coma = t.indexOf(',');
  const todos = (coma < 0 ? t : t.slice(0, coma)).replace(/^0+(?=\d)/, '');
  if (pegado && todos.length > 6) return null;
  const enteros = todos.slice(0, 6);
  if (coma < 0) return enteros;
  return `${enteros || '0'},${t.slice(coma + 1).replace(/,/g, '').slice(0, 2)}`;
}
