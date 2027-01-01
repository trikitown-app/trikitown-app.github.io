// La lista «Para quedar en paz»: quién paga a quién (SPEC 3.5 y 5). Cálculo puro: sin interfaz ni red.
// Todo lo que enseña pagos pendientes sale de aquí, para que dos pantallas no digan cosas distintas.
import { saldos, partesDe, pagosMinimos } from './saldos.js?v=0.9.59';

const compara = (a, b) => (a < b ? -1 : a > b ? 1 : 0);
/** Por la hora en que se apuntaron. A la misma hora, los gastos antes que los pagos, y después por id: igual en todos los móviles. */
const porHora = (a, b) => compara(a.creado ?? '', b.creado ?? '') || Number(!!a.saldada) - Number(!!b.saldada) || compara(String(a.id), String(b.id));

/**
 * Los pagos que faltan para quedar en paz. Un gasto obliga a calcular la lista de nuevo; un pago hecho que está en ella
 * solo se tacha, y los demás se quedan como estaban: quien ya ha recibido un recordatorio sigue debiendo a la misma persona.
 * Un pago que no estaba (traído de otra app, o hecho sin conocer el último gasto) cuenta, y lo que queda se calcula otra vez.
 * Pagarlos todos deja siempre todos los saldos a cero.
 * @param {string[]} miembros ids en su orden fijo
 * @param {any[]} gastos los del grupo, con las deudas saldadas y los eliminados
 * @param {{ orden: string[], saldo: Record<string, number> }} [s] los `saldos` de ese grupo, si ya están calculados
 * @returns {{ de: string, a: string, importe: number }[]}
 */
export function pagosPendientes(miembros, gastos, s = saldos(miembros, gastos)) {
  const vivos = gastos.filter((g) => !g.eliminado);
  if (!vivos.some((g) => g.saldada)) return pagosMinimos(s.saldo, s.orden);
  const saldo = Object.fromEntries(s.orden.map((id) => [id, 0]));
  /** @type {{ de: string, a: string, importe: number }[]|null} null: hay que calcularla */
  let lista = [];
  for (const g of vivos.sort(porHora)) {
    if (g.saldada) {
      lista ??= pagosMinimos(saldo, s.orden);
      const i = lista.findIndex((p) => p.de === g.pagador && p.a === g.participantes[0] && p.importe === g.importe);
      lista = i < 0 ? null : lista.filter((_, n) => n !== i);
    } else lista = null;
    saldo[g.pagador] += g.importe;
    for (const [id, c] of Object.entries(partesDe(g, s.orden))) saldo[id] -= c;
  }
  return lista ?? pagosMinimos(saldo, s.orden);
}
