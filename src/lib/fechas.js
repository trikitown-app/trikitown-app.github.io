// Fechas en español, sin librerías. Los días se guardan como 'AAAA-MM-DD' en hora local.
import { txt, enIngles } from './idioma.js?v=0.9.47';

const DIAS = [txt('Domingo'), txt('Lunes'), txt('Martes'), txt('Miércoles'), txt('Jueves'), txt('Viernes'), txt('Sábado')];
const MESES = enIngles()
  ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
  : ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
const EN = enIngles(); // en inglés va primero el mes: «Thu, Nov 12»
const dos = (n) => String(n).padStart(2, '0');

/** 'AAAA-MM-DD' → fecha local (sin el salto de día que da `new Date('AAAA-MM-DD')`). */
const deDia = (iso) => {
  const [a, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(a, m - 1, d);
};

/** El día de hoy como 'AAAA-MM-DD'. */
export function hoy(f = new Date()) {
  return `${f.getFullYear()}-${dos(f.getMonth() + 1)}-${dos(f.getDate())}`;
}

/** "Jueves 12 nov" */
export function diaLargo(iso) {
  const f = deDia(iso);
  if (EN) return `${DIAS[f.getDay()]}, ${MESES[f.getMonth()]} ${f.getDate()}`;
  return `${DIAS[f.getDay()]} ${f.getDate()} ${MESES[f.getMonth()]}`;
}

/** "Jue 12" */
export function diaCorto(iso) {
  const f = deDia(iso);
  return `${DIAS[f.getDay()].slice(0, 3)} ${f.getDate()}`;
}

/** "J 12": inicial y número, para el eje de la gráfica. Miércoles es X, como en los calendarios. */
export function diaMini(iso) {
  const f = deDia(iso);
  return `${(EN ? 'SMTWTFS' : 'DLMXJVS')[f.getDay()]} ${f.getDate()}`;
}

/** "Nov" o, si no es de este año, "Nov 25": el mes de 'AAAA-MM'. */
export function mesCorto(mes, ano = hoy().slice(0, 4)) {
  const [a, m] = mes.split('-');
  const n = MESES[Number(m) - 1];
  return `${n[0].toUpperCase()}${n.slice(1)}${a === ano ? '' : ` ${a.slice(2)}`}`;
}

/** "Noviembre 2026": el mes de 'AAAA-MM', entero. */
export function mesLargo(mes) {
  const n = deDia(`${mes}-01`).toLocaleDateString(EN ? 'en' : 'es', { month: 'long' });
  return `${n[0].toUpperCase()}${n.slice(1)} ${mes.slice(0, 4)}`;
}

/** "12 nov" */
export const diaMes = (iso) => rango(iso, iso);

/** Las iniciales de la semana, de lunes a domingo. */
export const semana = () => [...(EN ? 'MTWTFSS' : 'LMXJVSD')];

/** "12 - 16 nov", "30 nov - 2 dic" o "12 nov" */
export function rango(desde, hasta) {
  const a = deDia(desde);
  const b = deDia(hasta);
  if (EN) {
    if (desde === hasta) return `${MESES[a.getMonth()]} ${a.getDate()}`;
    if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${MESES[a.getMonth()]} ${a.getDate()} - ${b.getDate()}`;
    return `${MESES[a.getMonth()]} ${a.getDate()} - ${MESES[b.getMonth()]} ${b.getDate()}`;
  }
  if (desde === hasta) return `${a.getDate()} ${MESES[a.getMonth()]}`;
  if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return `${a.getDate()} - ${b.getDate()} ${MESES[b.getMonth()]}`;
  return `${a.getDate()} ${MESES[a.getMonth()]} - ${b.getDate()} ${MESES[b.getMonth()]}`;
}

/** Momento de una entrada del historial: "Ahora mismo" o "Lun 16 nov · 09:12". */
export function momento(iso, ahora = Date.now()) {
  const f = new Date(iso);
  const hace = ahora - f.getTime();
  if (hace >= 0 && hace < 60000) return txt('Ahora mismo');
  if (EN) return `${DIAS[f.getDay()].slice(0, 3)}, ${MESES[f.getMonth()]} ${f.getDate()} · ${dos(f.getHours())}:${dos(f.getMinutes())}`;
  return `${DIAS[f.getDay()].slice(0, 3)} ${f.getDate()} ${MESES[f.getMonth()]} · ${dos(f.getHours())}:${dos(f.getMinutes())}`;
}
