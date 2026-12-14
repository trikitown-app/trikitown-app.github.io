import { test } from 'node:test';
import assert from 'node:assert/strict';
import { saldos, pagosMinimos, clavePago } from '../src/domain/saldos.js';
import { nuevaSaldada, convierteMarcas, idDeMarca, esSaldada, pagoDe } from '../src/domain/saldadas.js';
import { fusiona } from '../src/domain/fusion.js';

const M = ['ana', 'leo', 'mar'];
const gasto = (id, importe, pagador, participantes = M) => ({ id, concepto: id, importe, pagador, participantes, fijos: null, creado: '2026-12-01T10:00:00.000Z', eliminado: false });
const grupo = () => ({ id: 'g', miembros: M.map((id) => ({ id })), gastos: [gasto('cena', 9000, 'ana'), gasto('taxi', 1001, 'leo')], historial: [], pagados: [] });
const dia = (h) => h.slice(0, 10);
const AHORA = '2026-12-14T12:00:00.000Z';

test('deuda saldada: mueve el saldo de quien paga a quien cobra, sin tocar pagado, parte ni total', () => {
  const g = grupo();
  const antes = saldos(M, g.gastos);
  const p = pagosMinimos(antes.saldo, antes.orden)[0];
  const ds = nuevaSaldada({ id: 'ds1', ...p, fecha: '2026-12-14', hora: AHORA });
  assert.equal(esSaldada(ds), true);
  assert.deepEqual(pagoDe(ds), p);
  const tras = saldos(M, [...g.gastos, ds]);
  assert.equal(tras.saldo[p.de], antes.saldo[p.de] + p.importe);
  assert.equal(tras.saldo[p.a], antes.saldo[p.a] - p.importe);
  assert.deepEqual([tras.total, tras.pagado, tras.parte], [antes.total, antes.pagado, antes.parte]);
  assert.equal(Object.values(tras.saldo).reduce((a, b) => a + b, 0), 0);
  // Quitada (borrado lógico), todo vuelve a como estaba.
  assert.deepEqual(saldos(M, [...g.gastos, { ...ds, eliminado: true }]).saldo, antes.saldo);
});

test('saldadas todas las deudas, todos quedan a cero y no hay pagos', () => {
  const g = grupo();
  const s = saldos(M, g.gastos);
  const todas = pagosMinimos(s.saldo, s.orden).map((p, i) => nuevaSaldada({ id: `ds${i}`, ...p, fecha: '2026-12-14', hora: AHORA }));
  const tras = saldos(M, [...g.gastos, ...todas]);
  assert.ok(Object.values(tras.saldo).every((v) => v === 0));
  assert.deepEqual(pagosMinimos(tras.saldo, tras.orden), []);
  assert.equal(tras.total, 10001);
});

test('conversión: las marcas que cuadran pasan a deudas saldadas con la fecha en que se marcaron', () => {
  const g = grupo();
  const s = saldos(M, g.gastos);
  const pagos = pagosMinimos(s.saldo, s.orden);
  assert.equal(pagos.length, 2);
  g.pagados = [clavePago(pagos[0]), 'mar>ana:1', clavePago(pagos[0])]; // una que cuadra (repetida) y una que ya no
  g.historial = [{ tipo: 'pago', pago: { de: pagos[0].de, a: pagos[0].a }, despues: pagos[0].importe, hora: '2026-12-13T23:03:00.000Z' }];
  const nuevas = convierteMarcas(g, dia, AHORA);
  assert.equal(nuevas.length, 1);
  assert.deepEqual([pagoDe(nuevas[0]), nuevas[0].fecha, nuevas[0].creado, nuevas[0].saldada], [pagos[0], '2026-12-13', '2026-12-13T23:03:00.000Z', true]);
  // Sin entrada en el historial, la fecha es la de ahora.
  g.historial = [];
  assert.equal(convierteMarcas(g, dia, AHORA)[0].fecha, '2026-12-14');
  // Sin marcas no hay nada que hacer.
  assert.deepEqual(convierteMarcas({ ...g, pagados: [] }, dia, AHORA), []);
});

test('conversión: dos móviles que convierten a la vez no duplican la deuda al juntar copias', () => {
  const g = grupo();
  const s = saldos(M, g.gastos);
  g.pagados = pagosMinimos(s.saldo, s.orden).map(clavePago);
  const uno = { ...g, gastos: [...g.gastos, ...convierteMarcas(g, dia, AHORA)], pagados: [], yo: 'ana' };
  const otro = { ...g, gastos: [...g.gastos, ...convierteMarcas(g, dia, '2026-12-14T13:00:00.000Z')], pagados: [] };
  const junto = fusiona(uno, otro);
  assert.equal(junto.gastos.filter(esSaldada).length, 2);
  assert.ok(Object.values(saldos(M, junto.gastos).saldo).every((v) => v === 0));
  // Un móvil sin actualizar devuelve las marcas al juntar: ya no cuadran con nada y no se convierten otra vez.
  assert.deepEqual(convierteMarcas({ ...junto, pagados: g.pagados }, dia, AHORA), []);
});

test('conversión: una deuda convertida y después desmarcada no vuelve aunque la marca reaparezca', () => {
  const g = grupo();
  const s = saldos(M, g.gastos);
  g.pagados = [clavePago(pagosMinimos(s.saldo, s.orden)[0])];
  const [ds] = convierteMarcas(g, dia, AHORA);
  const desmarcada = { ...g, gastos: [...g.gastos, { ...ds, eliminado: true }] }; // la marca sigue por un móvil antiguo
  assert.deepEqual(convierteMarcas(desmarcada, dia, AHORA), []);
  assert.notEqual(idDeMarca('a>b:1', 'x'), idDeMarca('a>b:1', 'y'));
  assert.match(ds.id, /^[A-Za-z0-9_-]{1,64}$/);
});
