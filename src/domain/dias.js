// Gasto por día (SPEC 3.8): la serie que dibuja la línea de Gráficas. Importes en céntimos.

const dos = (n) => String(n).padStart(2, '0');

/** El día siguiente a 'AAAA-MM-DD', sin depender de la zona horaria. */
function siguiente(iso) {
  const [a, m, d] = iso.split('-').map(Number);
  const f = new Date(Date.UTC(a, m - 1, d + 1));
  return `${f.getUTCFullYear()}-${dos(f.getUTCMonth() + 1)}-${dos(f.getUTCDate())}`;
}

/**
 * Un punto por día, del primero al último con gasto. Los días sin gasto valen 0.
 * Si hay más de `maximo` días, se queda con los últimos.
 * @param {{fecha: string, importe: number}[]} gastos
 * @param {number} [maximo]
 * @returns {{dias: {fecha: string, total: number}[], mayor: number, pico: number}}
 *   `mayor`: el total más alto; `pico`: la posición del primer día que lo alcanza (-1 sin gastos).
 */
export function serieDias(gastos, maximo = 60) {
  const porDia = new Map();
  for (const x of gastos) porDia.set(x.fecha, (porDia.get(x.fecha) ?? 0) + x.importe);
  const fechas = [...porDia.keys()].sort();
  if (!fechas.length) return { dias: [], mayor: 0, pico: -1 };
  let dias = [];
  for (let f = fechas[0]; f <= fechas.at(-1); f = siguiente(f)) dias.push({ fecha: f, total: porDia.get(f) ?? 0 });
  if (dias.length > maximo) dias = dias.slice(-maximo);
  const mayor = Math.max(...dias.map((d) => d.total));
  return { dias, mayor, pico: dias.findIndex((d) => d.total === mayor) };
}

/** Suma los gastos por `clave`, con lo que viene de un gasto fijo aparte. */
function sumaPor(gastos, clave) {
  const por = new Map();
  for (const x of gastos) {
    const k = clave(x.fecha), m = por.get(k) ?? { mes: k, total: 0, fijo: 0 };
    m.total += x.importe;
    if (x.repite) m.fijo += x.importe;
    por.set(k, m);
  }
  return por;
}

/** Todos los ratos (meses o semanas) desde el primero con gastos hasta `este`, los vacíos a cero, con la media de los ya acabados. */
function serie(por, este, sigue, maximo) {
  if (!por.size) return { meses: [], media: 0, mayor: 0 };
  const claves = [...por.keys()].sort(), ultimo = claves.at(-1) > este ? claves.at(-1) : este;
  const todos = [];
  for (let k = claves[0]; k <= ultimo; k = sigue(k)) todos.push(por.get(k) ?? { mes: k, total: 0, fijo: 0 });
  const acabados = todos.filter((m) => m.mes < este);
  const media = Math.round((acabados.length ? acabados : todos).reduce((a, m) => a + m.total, 0) / (acabados.length || todos.length));
  const meses = todos.slice(-maximo);
  return { meses, media, mayor: Math.max(...meses.map((m) => m.total)) };
}

/** El mes que va `n` después de 'AAAA-MM' (antes, si es negativo). */
export function otroMes(mes, n) {
  const [a, m] = mes.split('-').map(Number), k = a * 12 + m - 1 + n;
  return `${Math.floor(k / 12)}-${dos((k % 12) + 1)}`;
}

/** Día 'AAAA-MM-DD' más `n` días, sin depender de la zona horaria. */
const mas = (iso, n) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10);
/** Qué día de la semana es, con el lunes a 0. */
const enSemana = (iso) => (new Date(`${iso}T00:00:00Z`).getUTCDay() + 6) % 7;
const lunes = (iso) => mas(iso, -enSemana(iso));

/**
 * Lo gastado cada mes en un Triki de casa (22/12/2026), del primero con gastos a este, con lo que viene de un gasto fijo aparte.
 * @param {{fecha: string, importe: number, repite?: string}[]} gastos
 * @param {string} hoy
 * @param {number} [maximo] cuántos meses como mucho: los últimos
 * @returns {{ meses: { mes: string, total: number, fijo: number }[], media: number, mayor: number }}
 *   `mes`: 'AAAA-MM'. `media`: la de los meses ya acabados; si aún no hay ninguno, lo que va de este.
 */
export const serieMeses = (gastos, hoy, maximo = 6) => serie(sumaPor(gastos, (f) => f.slice(0, 7)), hoy.slice(0, 7), (m) => otroMes(m, 1), maximo);

/** Lo mismo por semanas, de lunes a domingo. En `mes` va el lunes, 'AAAA-MM-DD'. */
export const serieSemanas = (gastos, hoy, maximo = 8) => serie(sumaPor(gastos, lunes), lunes(hoy), (d) => mas(d, 7), maximo);
/**
 * Las semanas que tocan un mes, enteras aunque empiecen o acaben en otro: es adonde lleva «Por semanas» desde ese mes (SPEC 3.8).
 * Las que aún no han llegado no salen, salvo que ya tengan gastos.
 * @param {{fecha: string, importe: number, repite?: string}[]} gastos
 * @param {string} mes 'AAAA-MM'
 * @param {string} hoy
 * @returns {{ meses: { mes: string, total: number, fijo: number }[], mayor: number }} En `mes` va el lunes.
 */
export function semanasDelMes(gastos, mes, hoy) {
  const por = sumaPor(gastos, lunes), meses = [];
  for (let l = lunes(`${mes}-01`); l < `${otroMes(mes, 1)}-01`; l = mas(l, 7)) {
    if (l <= hoy || por.has(l)) meses.push(por.get(l) ?? { mes: l, total: 0, fijo: 0 });
  }
  return { meses, mayor: Math.max(0, ...meses.map((m) => m.total)) };
}
/** El último día con gastos de la semana que empieza ese lunes, o ''. */
export const ultimoDiaDe = (gastos, l) => gastos.reduce((a, x) => (x.importe > 0 && lunes(x.fecha) === l && x.fecha > a ? x.fecha : a), '');
/** El domingo de la semana que empieza ese lunes. */
export const domingo = (iso) => mas(iso, 6);

/**
 * El mapa de días de un mes: cada día con lo gastado y su nivel, de 0 (nada) a 4. El nivel va por puestos y no por importe:
 * el día del alquiler dejaría todos los demás igual de apagados.
 * @param {{fecha: string, importe: number, repite?: string}[]} gastos
 * @param {string} mes 'AAAA-MM'
 * @returns {{ hueco: number, dias: { mes: string, total: number, fijo: number, nivel: number }[] }} `hueco`: días en blanco antes del 1. En `mes` va el día.
 */
export function mapaDias(gastos, mes) {
  const por = sumaPor(gastos.filter((x) => x.fecha.startsWith(mes)), (f) => f);
  const orden = [...new Set([...por.values()].map((d) => d.total).filter((n) => n > 0))].sort((a, b) => a - b);
  const dias = [];
  for (let f = `${mes}-01`; f.startsWith(mes); f = mas(f, 1)) {
    const d = por.get(f) ?? { mes: f, total: 0, fijo: 0 };
    dias.push({ ...d, nivel: d.total > 0 ? Math.ceil(((orden.indexOf(d.total) + 1) / orden.length) * 4) : 0 });
  }
  return { hueco: enSemana(`${mes}-01`), dias };
}
