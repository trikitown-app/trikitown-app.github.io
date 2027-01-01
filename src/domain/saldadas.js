// Deudas saldadas (SPEC 3.5): un pago hecho es un gasto especial que paga quien debía y va entero a quien cobra.
// Cálculo puro: sin interfaz ni red. El saldo lo aplica saldos() de saldos.js.
import { saldos, pagosMinimos, clavePago } from './saldos.js?v=0.9.59';
import { cambioEntre } from './monedas.js?v=0.9.59';
import { txt } from '../lib/idioma.js?v=0.9.59';

export const CONCEPTO = txt('Deuda saldada');

/** ¿Es una deuda saldada? */
export const esSaldada = (x) => x?.saldada === true;

/**
 * El gasto de una deuda saldada.
 * @param {{ id: string, de: string, a: string, importe: number, fecha: string, hora: string, invita?: boolean }} p
 *   `fecha` 'AAAA-MM-DD' del día en que se pagó; `hora` ISO de cuando se marcó; `invita`: no se ha pagado, quien cobra lo perdona
 */
export const nuevaSaldada = ({ id, de, a, importe, fecha, hora, invita = false }) => ({
  id, concepto: CONCEPTO, importe, pagador: de, participantes: [a], fijos: null, categoria: 'otros',
  fecha, creado: hora, modificado: hora, editado: false, eliminado: false, revision: null, saldada: true, ...(invita && { invita: true }),
});

/** «Invito yo»: solo en deudas por debajo de 3 €, en céntimos (decidido por Luis, 31/12/2026). */
export const TOPE_INVITA = 300;
/**
 * ¿Es una deuda tan pequeña que se puede invitar? En otra moneda se compara lo que vale en euros; sin cambios guardados, no.
 * @param {number} importe céntimos @param {string} moneda la del grupo @param {Record<string, number>|null} [tabla] 1 € = x unidades
 */
export const sePuedeInvitar = (importe, moneda, tabla = null) => {
  const cambio = cambioEntre(moneda, 'EUR', tabla);
  return cambio > 0 && importe * cambio < TOPE_INVITA;
};

/** El pago que representa una deuda saldada. */
export const pagoDe = (x) => ({ de: x.pagador, a: x.participantes[0], importe: x.importe, ...(x.invita && { invita: true }) });

// Resumen de 32 bits de un texto (FNV-1a), con semilla.
function resumen(texto, semilla) {
  let h = (0x811c9dc5 ^ semilla) >>> 0;
  for (let i = 0; i < texto.length; i++) h = Math.imul(h ^ texto.charCodeAt(i), 0x01000193) >>> 0;
  return h.toString(16).padStart(8, '0');
}

/**
 * Identificador de la deuda saldada que sale de una marca antigua. Depende solo de la marca y de la hora en que
 * se hizo, así dos móviles que conviertan la misma marca crean la misma deuda y al juntar copias cuenta una vez.
 */
export const idDeMarca = (clave, hora) => `ds-${[1, 2, 3].map((n) => resumen(`${clave}|${hora ?? ''}`, n)).join('')}`;

/**
 * Identificador para un pago que se marca ahora. Sale del pago (`de>a:importe`) y de cuántas veces se ha hecho ya, no del
 * azar: así, si dos personas marcan el mismo pago antes de sincronizarse, al juntar copias queda uno (SPEC 3.5).
 * El de un pago desmarcado se recupera; el de uno hecho, no: una deuda igual más adelante es otro pago.
 * @param {{ id: string, eliminado?: boolean }[]} gastos los del grupo, también los eliminados
 * @param {string} clave
 */
export function idDePago(gastos, clave) {
  const hechos = new Set(gastos.filter((x) => !x.eliminado).map((x) => x.id));
  for (let vez = 1; ; vez++) {
    const id = `dp-${[1, 2, 3].map((n) => resumen(`${clave}|${vez}`, n)).join('')}`;
    if (!hechos.has(id)) return id;
  }
}

/**
 * Convierte en deudas saldadas los pagos marcados con versiones anteriores (`pagados`, claves `de>a:importe`).
 * Solo se convierten las marcas que cuadran con un pago pendiente de ahora; el resto se descarta.
 * Una marca que ya se convirtió (aunque después se desmarcara) no se convierte otra vez.
 * @param {{ miembros: { id: string }[], gastos: any[], pagados?: string[], historial?: any[] }} g
 * @param {(hora: string) => string} fechaDe pasa una hora ISO al día 'AAAA-MM-DD'
 * @param {string} ahora hora ISO para las marcas que no están en el historial
 * @returns {any[]} las deudas saldadas nuevas (vacío si no hay nada que convertir)
 */
export function convierteMarcas(g, fechaDe, ahora) {
  const marcas = g.pagados ?? [];
  if (!marcas.length) return [];
  const s = saldos(g.miembros.map((m) => m.id), g.gastos);
  const pendientes = new Map(pagosMinimos(s.saldo, s.orden).map((p) => [clavePago(p), p]));
  const ids = new Set(g.gastos.map((x) => x.id));
  const nuevas = [];
  for (const clave of new Set(marcas)) {
    const p = pendientes.get(clave);
    if (!p) continue;
    // La hora en que se marcó: la última entrada «pago» del historial con ese pago.
    const h = (g.historial ?? []).filter((x) => x.tipo === 'pago' && x.pago?.de === p.de && x.pago?.a === p.a && x.despues === p.importe).at(-1);
    const id = idDeMarca(clave, h?.hora);
    if (ids.has(id)) continue;
    const hora = h?.hora ?? ahora;
    nuevas.push(nuevaSaldada({ id, ...p, fecha: fechaDe(hora), hora }));
  }
  return nuevas;
}
