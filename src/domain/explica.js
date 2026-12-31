// Explicar las cuentas: de dónde sale el saldo de una persona y por qué paga a quien paga.
// Cálculo puro en céntimos, sobre las mismas reglas que saldos.js, para que lo explicado cuadre siempre con lo que se ve.
import { saldos, partesDe } from './saldos.js?v=0.9.57';
import { pagosPendientes } from './pagos.js?v=0.9.57';

/**
 * El saldo de una persona, gasto a gasto.
 * `lineas`: cada gasto vivo en el que pagó o tiene parte, con lo que pagó, su parte y cómo mueve su saldo
 * (pagado − parte). Las deudas saldadas salen aparte (`saldada: true`): no son gasto, pero mueven el saldo.
 * La suma de `efecto` de todas las líneas es siempre `saldo`.
 * @param {string} id
 * @param {string[]} miembros ids en su orden fijo
 * @param {any[]} gastos
 */
export function explicaSaldo(id, miembros, gastos) {
  const s = saldos(miembros, gastos);
  const lineas = [];
  for (const g of gastos) {
    if (g.eliminado) continue;
    const parte = partesDe(g, s.orden)[id] ?? 0;
    const pagado = g.pagador === id ? g.importe : 0;
    if (!pagado && !parte) continue;
    lineas.push({ gasto: g, saldada: g.saldada === true, pagado, parte, efecto: pagado - parte });
  }
  const pagado = s.pagado[id] ?? 0;
  const parte = s.parte[id] ?? 0;
  const saldo = s.saldo[id] ?? 0;
  return { pagado, parte, saldado: saldo - (pagado - parte), saldo, lineas };
}

/**
 * Lo que se debería cada pareja si no se juntaran las deudas: en cada gasto, cada persona del reparto
 * le debe su parte a quien pagó. Se compensa por parejas (si Ana te debe 10 y tú a ella 4, quedan 6).
 * Una deuda saldada cuenta igual: quien pagó la deuda adelantó dinero a quien la cobró.
 * @param {string[]} miembros
 * @param {any[]} gastos
 * @returns {{ de: string, a: string, importe: number }[]}
 */
export function deudasDirectas(miembros, gastos) {
  const { orden } = saldos(miembros, gastos);
  const pos = (x) => orden.indexOf(x);
  /** @type {Map<string, number>} clave «a|b» con a antes que b: lo que b le debe a a (negativo: lo que a le debe a b) */
  const neto = new Map();
  for (const g of gastos) {
    if (g.eliminado) continue;
    for (const [p, c] of Object.entries(partesDe(g, orden))) {
      if (p === g.pagador || !c) continue;
      const [a, b, signo] = pos(g.pagador) < pos(p) ? [g.pagador, p, 1] : [p, g.pagador, -1];
      const k = `${a}|${b}`;
      neto.set(k, (neto.get(k) ?? 0) + signo * c);
    }
  }
  const deudas = [];
  for (const [k, v] of neto) {
    if (!v) continue;
    const [a, b] = k.split('|');
    deudas.push(v > 0 ? { de: b, a, importe: v } : { de: a, a: b, importe: -v });
  }
  return deudas.sort((x, y) => pos(x.de) - pos(y.de) || pos(x.a) - pos(y.a));
}

/**
 * Por qué una persona paga (o cobra) a quien le toca: sus deudas gasto a gasto frente a los pagos juntados.
 * `ahorro`: cuántos pagos se ahorra el grupo entero al juntar las deudas.
 * @param {string} id
 * @param {string[]} miembros
 * @param {any[]} gastos
 */
export function porQue(id, miembros, gastos) {
  const directas = deudasDirectas(miembros, gastos);
  const juntas = pagosPendientes(miembros, gastos);
  const mias = (lista) => lista.filter((p) => p.de === id || p.a === id);
  return {
    directas: mias(directas),
    juntas: mias(juntas),
    grupo: { directas: directas.length, juntas: juntas.length, ahorro: Math.max(0, directas.length - juntas.length) },
  };
}
