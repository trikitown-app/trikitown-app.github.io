// Exportar los gastos de un grupo (SPEC 3.27): un CSV que Excel, Numbers y Google abren en español
// (punto y coma, coma decimal y la marca UTF-8 delante). Cálculo puro; los importes llegan en céntimos.
import { partesDe } from './saldos.js?v=0.9.58';
import { esSaldada } from './saldadas.js?v=0.9.58';
import { textoCambio } from './monedas.js?v=0.9.58';
import { txt } from '../lib/idioma.js?v=0.9.58';

const BOM = '﻿';

/** Céntimos → «1234,56» (sin punto de miles ni símbolo: así la hoja lo toma como número). */
export const cifra = (c) => (c < 0 ? '-' : '') + `${Math.floor(Math.abs(c) / 100)},${String(Math.abs(c) % 100).padStart(2, '0')}`;

/** Una celda: entre comillas si lleva punto y coma, comillas o saltos de línea. Evita que una fórmula se ejecute al abrirla. */
export function celda(v) {
  let t = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(t) && !/^-?\d+(,\d+)?$/.test(t)) t = `'${t}`;
  return /[;"\n\r]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

/**
 * @param {{ nombre: string, moneda?: string, miembros: {id: string, nombre: string}[], gastos: any[] }} g
 * @param {{ saldo: Record<string, number>, orden: string[] }} k las cuentas del grupo
 * @param {(x: any) => string} categoria el nombre de la categoría de un gasto
 * @returns {string} el contenido del fichero
 */
export function csvGastos(g, k, categoria) {
  const moneda = g.moneda ?? 'EUR';
  const personas = g.miembros;
  const cab = [txt('Fecha'), txt('Concepto'), txt('Categoría'), txt('Tipo'), txt('Pagado por'), txt('Importe'), txt('Moneda'), txt('Importe original'), txt('Moneda original'), txt('Cambio'), ...personas.map((m) => m.nombre)];
  const nombre = (id) => personas.find((m) => m.id === id)?.nombre ?? '';
  const vivos = g.gastos.filter((x) => !x.eliminado).sort((a, b) => (a.fecha + (a.creado ?? '') < b.fecha + (b.creado ?? '') ? -1 : 1));
  const filas = vivos.map((x) => {
    const saldada = esSaldada(x);
    const p = saldada ? {} : partesDe(x, k.orden);
    const o = x.original;
    return [
      x.fecha.split('-').reverse().join('/'),
      saldada ? `${nombre(x.pagador)} → ${nombre(x.participantes[0])}` : x.concepto,
      saldada ? '' : categoria(x),
      saldada ? (x.invita ? txt('Invitación') : txt('Deuda saldada')) : txt('Gasto'),
      nombre(x.pagador),
      cifra(x.importe),
      moneda,
      o ? cifra(o.importe) : '',
      o ? o.moneda : '',
      o ? textoCambio(o.cambio) : '',
      ...personas.map((m) => (m.id in p ? cifra(p[m.id]) : '')),
    ];
  });
  const saldo = [txt('Saldo'), '', '', '', '', '', moneda, '', '', '', ...personas.map((m) => cifra(k.saldo[m.id] ?? 0))];
  return BOM + [cab, ...filas, [], saldo].map((f) => f.map(celda).join(';')).join('\r\n') + '\r\n';
}

/** «TrikiTown-India 10 días-2026-12-15.csv», sin caracteres que los sistemas no admiten en un nombre de fichero. */
export const nombreCsv = (g, hoy) => `TrikiTown-${String(g.nombre).replace(/[\\/:*?"<>|]+/g, '').trim().slice(0, 40) || 'grupo'}-${hoy}.csv`;
