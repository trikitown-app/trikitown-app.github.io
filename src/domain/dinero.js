// Dinero. Todos los importes son céntimos enteros; aquí solo se convierten a texto y desde texto.

const ESPACIO = ' '; // espacio que no parte la línea entre la cifra y el símbolo

import { simbolo, monedaValida } from './monedas.js?v=0.9.58';
import { enIngles } from '../lib/idioma.js?v=0.9.58';

// En inglés: «€1,234.56» (símbolo delante, coma de miles y punto decimal). Por dentro, lo escrito
// en el teclado se guarda siempre a la española («1234,56»); solo cambia lo que se enseña y se lee.
const EN = enIngles();
const delante = (sim, cifra) => (/[A-Za-z]$/.test(sim) ? `${sim}${ESPACIO}${cifra}` : `${sim}${cifra}`);

// Moneda del grupo que se está viendo (SPEC 3.25). La pone app.js al pintar; sin grupo, el euro.
let activa = 'EUR';
/** Cambia la moneda con la que se escriben los importes que no dicen la suya. */
export const ponMoneda = (m) => (activa = monedaValida(m));
export const monedaActiva = () => activa;

/** 123456 → "1.234,56 €" (o "1.234,56 US$" con otra moneda). Siempre en positivo: el signo lo pone conSigno. */
export function formato(centimos, moneda = activa) {
  const n = Math.abs(Math.round(centimos));
  if (EN) return delante(simbolo(moneda), `${String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}.${String(n % 100).padStart(2, '0')}`);
  const enteros = String(Math.floor(n / 100)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${enteros},${String(n % 100).padStart(2, '0')}${ESPACIO}${simbolo(moneda)}`;
}

/** Para un mapa, donde no caben los céntimos: "1.860 €". Por debajo de 100 y con céntimos, entero: "12,50 €". */
export function formatoCorto(centimos, moneda = activa) {
  const n = Math.abs(Math.round(centimos));
  if (n % 100 && n < 10000) return formato(n, moneda);
  return formato(Math.round(n / 100) * 100, moneda).replace(EN ? /\.00(?=\D*$)/ : /,00(?=\D*$)/, '');
}

/** Con signo delante: "+5,00 €", "−5,00 €", "0,00 €". */
export function conSigno(centimos, moneda = activa) {
  return (centimos > 0 ? '+' : centimos < 0 ? '−' : '') + formato(centimos, moneda);
}

/** Texto del teclado ("12", "12,5", "12,50") → céntimos. Lo que no sea un importe vale 0. Lee cualquiera de los que se guardan; el máximo lo pone cada campo. */
export function aCentimos(texto) {
  const m = /^(\d{1,12})(?:,(\d{0,2}))?$/.exec(String(texto ?? '').trim());
  if (!m) return 0;
  return Number(m[1]) * 100 + Number((m[2] ?? '').padEnd(2, '0'));
}

/** Céntimos → texto para volver a editar en el teclado: 1250 → "12,50", 1200 → "12". */
export function aTeclado(centimos) {
  const n = Math.abs(Math.round(centimos));
  const resto = n % 100;
  return String(Math.floor(n / 100)) + (resto ? ',' + String(resto).padStart(2, '0') : '');
}

/** Céntimos → texto para una casilla que enseña lo escrito tal cual (los importes a mano): 1038 → «10,38», o «10.38» en inglés. */
export const aCasilla = (centimos) => aTeclado(centimos).replace(',', COMA);

/** Texto del teclado con el punto de los miles, para enseñarlo mientras se escribe: "1234,5" → "1.234,5". */
export function conMiles(texto) {
  const [ent, dec] = String(texto ?? '').split(',');
  if (EN) return ent.replace(/\B(?=(\d{3})+(?!\d))/g, ',') + (dec === undefined ? '' : '.' + dec);
  return ent.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + (dec === undefined ? '' : ',' + dec);
}

/** Separador decimal de lo que se enseña: «,» en español, «.» en inglés. */
export const COMA = EN ? '.' : ',';

/** Un importe vacío, para los huecos sin escribir: «0,00 €» o «€0.00». */
export const vacio = (sim) => (EN ? delante(sim, '0.00') : `0,00 ${sim}`);
