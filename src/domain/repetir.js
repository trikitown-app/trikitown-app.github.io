// Gastos que se repiten (grupos «Casa o recurrente»). Cálculo puro: fechas, textos, limpieza y fusión de las reglas.
// Una regla dice cada cuánto se repite un gasto: cada N días (1 a 30), semanas (1 a 4) o meses (1 a 12),
// y qué día: el del mes (1 a 31, o 0 = el último) o el de la semana (1 = lunes … 7 = domingo).
// Los días se guardan como 'AAAA-MM-DD'. Cada gasto que sale de una regla tiene de id `<regla>-<fecha>`:
// si dos móviles lo apuntan a la vez, al fusionar queda uno solo.
import { IMPORTE_POSIBLE } from './importe.js?v=0.9.59';
import { gana } from './hora.js?v=0.9.59';
import { txt } from '../lib/idioma.js?v=0.9.59';

/** Lo más que se puede elegir de cada unidad. */
export const MAXIMOS = { d: 30, s: 4, m: 12 };
export const UNIDADES = { d: [txt('día'), txt('días')], s: [txt('semana'), txt('semanas')], m: [txt('mes'), txt('meses')] };
export const SEMANA = [txt('lunes'), txt('martes'), txt('miércoles'), txt('jueves'), txt('viernes'), txt('sábado'), txt('domingo')];
/** Tope de gastos que se apuntan de una vez, por si una regla lleva mucho tiempo sin abrirse. */
const TOPE = 62;

const dos = (n) => String(n).padStart(2, '0');
const aDia = (t) => { const f = new Date(t); return `${f.getUTCFullYear()}-${dos(f.getUTCMonth() + 1)}-${dos(f.getUTCDate())}`; };
const deDia = (iso) => { const [a, m, d] = iso.split('-').map(Number); return Date.UTC(a, m - 1, d); };
const DIA_MS = 86_400_000;
const finDeMes = (a, m) => new Date(Date.UTC(a, m + 1, 0)).getUTCDate();
/** 1 = lunes … 7 = domingo. */
const diaSemana = (iso) => ((new Date(deDia(iso)).getUTCDay() + 6) % 7) + 1;

/** Las opciones por defecto al marcar «Se repite» un día concreto: cada mes, ese día del mes. */
export function reglaPorDefecto(iso) {
  return { cada: 1, unidad: 'm', dia: Number(iso.slice(8, 10)) };
}

/** Al cambiar de unidad, qué día tiene sentido: el del mes o el de la semana de `iso`; en días, ninguno. */
export function diaPara(unidad, iso) {
  if (unidad === 'm') return Number(iso.slice(8, 10));
  if (unidad === 's') return diaSemana(iso);
  return 0;
}

/**
 * Las fechas en que toca la regla, después de `despues` y hasta `hasta` (incluido), de menos a más.
 * @param {{ cada: number, unidad: 'd'|'s'|'m', dia: number, desde: string }} r
 */
export function fechasEntre(r, despues, hasta, tope = TOPE) {
  const fuera = [];
  const t0 = deDia(r.desde);
  const max = deDia(hasta);
  const min = despues ? deDia(despues) : -Infinity;
  const mete = (t) => { if (t > min && t <= max) fuera.push(aDia(t)); };
  if (r.unidad === 'm') {
    const f = new Date(t0);
    for (let k = 0; fuera.length < tope; k++) {
      const total = f.getUTCMonth() + k * r.cada;
      const a = f.getUTCFullYear() + Math.floor(total / 12);
      const m = total % 12;
      const d = r.dia === 0 ? finDeMes(a, m) : Math.min(r.dia, finDeMes(a, m));
      const t = Date.UTC(a, m, d);
      if (t > max) break;
      if (t >= t0) mete(t);
    }
  } else {
    const paso = (r.unidad === 's' ? 7 : 1) * r.cada * DIA_MS;
    const primero = r.unidad === 's' ? t0 + (((r.dia - diaSemana(r.desde)) % 7) + 7) % 7 * DIA_MS : t0;
    for (let t = primero; t <= max && fuera.length < tope; t += paso) mete(t);
  }
  return fuera;
}

/** La próxima vez que toca, después de `despues`. */
export function siguiente(r, despues) {
  const lejos = aDia(deDia(despues) + 400 * DIA_MS);
  return fechasEntre(r, despues, lejos, 1)[0] ?? null;
}

/** «Cada mes, el día 1», «Cada 2 semanas, el lunes», «Cada 10 días». */
export function textoRegla(r) {
  const [uno, varios] = UNIDADES[r.unidad] ?? UNIDADES.m;
  const cada = r.cada === 1 ? txt('Cada {uno}', { uno }) : txt('Cada {cada} {varios}', { cada: r.cada, varios });
  if (r.unidad === 'm') return `${cada}, ${r.dia === 0 ? txt('el último día') : txt('el día {dia}', { dia: r.dia })}`;
  if (r.unidad === 's') return txt('{cada}, el {x}', { cada, x: SEMANA[r.dia - 1] });
  return cada;
}

/** «día 1», «lunes», «cada 10 días»: lo corto de la fila de un fijo. */
export function textoCorto(r) {
  if (r.unidad === 'm') {
    const dia = r.dia === 0 ? txt('último día') : txt('día {dia}', { dia: r.dia });
    return r.cada === 1 ? dia : txt('{dia} · cada {cada} meses', { dia, cada: r.cada });
  }
  if (r.unidad === 's') return r.cada === 1 ? SEMANA[r.dia - 1] : txt('{x} · cada {cada} semanas', { x: SEMANA[r.dia - 1], cada: r.cada });
  return r.cada === 1 ? txt('cada día') : txt('cada {cada} días', { cada: r.cada });
}

/** ¿Cada cuánto y qué día tienen sentido juntos? */
export function cadaValido(cada, unidad, dia) {
  if (!(unidad in MAXIMOS) || !Number.isInteger(cada) || cada < 1 || cada > MAXIMOS[unidad]) return false;
  if (unidad === 'm') return Number.isInteger(dia) && dia >= 0 && dia <= 31;
  if (unidad === 's') return Number.isInteger(dia) && dia >= 1 && dia <= 7;
  return dia === 0;
}

const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const ID = /^[A-Za-z0-9_-]{1,64}$/;
const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const hora = (x) => (typeof x === 'string' && x.length <= 40 && /^[0-9T:.\-+Z]+$/.test(x) ? x : null);

/**
 * Una regla que llega de fuera, en su forma, o null si no se puede usar.
 * @param {(id: any) => string|null} esMiembro
 * @param {string[]} categorias
 */
export function reglaLimpia(r, esMiembro, categorias) {
  if (!esObjeto(r) || typeof r.id !== 'string' || !ID.test(r.id) || r.id.length > 50) return null;
  if (!cadaValido(r.cada, r.unidad, r.dia) || !FECHA.test(r.desde ?? '') || !esMiembro(r.pagador)) return null;
  const participantes = [...new Set(Array.isArray(r.participantes) ? r.participantes.filter(esMiembro) : [])];
  if (!participantes.length) return null;
  const importe = Number.isInteger(r.importe) && r.importe >= 0 && r.importe <= IMPORTE_POSIBLE ? r.importe : 0;
  const fijos = esObjeto(r.fijos)
    ? Object.fromEntries(Object.entries(r.fijos).filter(([k, v]) => participantes.includes(k) && Number.isInteger(v) && v >= 0 && v <= IMPORTE_POSIBLE))
    : null;
  return {
    id: r.id,
    concepto: typeof r.concepto === 'string' ? r.concepto.slice(0, 120) : '',
    importe,
    variable: r.variable === true || importe === 0,
    cada: r.cada,
    unidad: r.unidad,
    dia: r.dia,
    desde: r.desde,
    hasta: FECHA.test(r.hasta ?? '') ? r.hasta : r.desde,
    pagador: r.pagador,
    participantes,
    fijos: fijos && Object.keys(fijos).length ? fijos : null,
    categoria: categorias.includes(r.categoria) ? r.categoria : 'ia',
    activa: r.activa !== false,
    creado: hora(r.creado),
    modificado: hora(r.modificado),
  };
}

/** Dos copias de las reglas: gana el cambio más reciente, y `hasta` es el más lejano de los dos (lo apuntado no se repite). */
export function fusionaRepetidos(remotas = [], mias = []) {
  const todas = new Map(remotas.map((r) => [r.id, r]));
  for (const r of mias) {
    const otra = todas.get(r.id);
    if (!otra) { todas.set(r.id, r); continue; }
    const queda = gana({ ...r, hasta: '' }, { ...otra, hasta: '' }) ? r : otra;
    todas.set(r.id, { ...queda, hasta: r.hasta > otra.hasta ? r.hasta : otra.hasta });
  }
  return [...todas.values()];
}
