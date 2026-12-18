// Pruebas de «¿De dónde sale?»: lo explicado tiene que cuadrar siempre con los saldos.
import test from 'node:test';
import assert from 'node:assert/strict';
import { explicaSaldo, deudasDirectas, porQue } from '../src/domain/explica.js';
import { saldos, pagosMinimos } from '../src/domain/saldos.js';
import { grupoDemo } from '../src/lib/demo.js';

const M = ['tu', 'ana', 'luis'];
const gasto = (id, importe, pagador, participantes, extra = {}) => ({ id, concepto: id, fecha: '2026-12-01', importe, pagador, participantes, ...extra });

test('la suma gasto a gasto es el saldo', () => {
  const G = [gasto('cena', 9000, 'ana', M), gasto('taxi', 3000, 'tu', ['tu', 'luis']), gasto('borrado', 5000, 'tu', M, { eliminado: true })];
  const e = explicaSaldo('tu', M, G);
  assert.equal(e.pagado, 3000);
  assert.equal(e.parte, 3000 + 1500);
  assert.equal(e.saldo, -1500);
  assert.equal(e.saldado, 0);
  assert.equal(e.lineas.length, 2);
  assert.equal(e.lineas.reduce((a, l) => a + l.efecto, 0), e.saldo);
});

test('una deuda saldada mueve el saldo pero no cuenta como pagado ni parte', () => {
  const G = [gasto('cena', 9000, 'ana', M), gasto('ds', 3000, 'tu', ['ana'], { saldada: true })];
  const e = explicaSaldo('tu', M, G);
  assert.deepEqual([e.pagado, e.parte, e.saldado, e.saldo], [0, 3000, 3000, 0]);
  assert.equal(e.lineas.find((l) => l.saldada).efecto, 3000);
  assert.equal(e.lineas.reduce((a, l) => a + l.efecto, 0), 0);
});

test('deudas gasto a gasto: se compensan por parejas', () => {
  // Ana paga 60 entre tú y ella (le debes 30); tú pagas 10 entre los dos (te debe 5): quedan 25.
  const G = [gasto('a', 6000, 'ana', ['tu', 'ana']), gasto('b', 1000, 'tu', ['tu', 'ana'])];
  assert.deepEqual(deudasDirectas(M, G), [{ de: 'tu', a: 'ana', importe: 2500 }]);
});

test('juntar deudas: pagas a quien nunca pagó nada tuyo', () => {
  // Tú debes 10 a Ana; Ana debe 10 a Luis. Gasto a gasto, 2 pagos; juntando, tú pagas 10 a Luis.
  const G = [gasto('a', 2000, 'ana', ['tu', 'ana']), gasto('b', 2000, 'luis', ['ana', 'luis'])];
  const q = porQue('tu', M, G);
  assert.deepEqual(q.directas, [{ de: 'tu', a: 'ana', importe: 1000 }]);
  assert.deepEqual(q.juntas, [{ de: 'tu', a: 'luis', importe: 1000 }]);
  assert.deepEqual(q.grupo, { directas: 2, juntas: 1, ahorro: 1 });
});

test('en el grupo de ejemplo, cada persona cuadra y las deudas directas dan los mismos saldos', () => {
  const g = grupoDemo();
  const ids = g.miembros.map((m) => m.id);
  const s = saldos(ids, g.gastos);
  const neto = Object.fromEntries(s.orden.map((id) => [id, 0]));
  for (const d of deudasDirectas(ids, g.gastos)) {
    neto[d.de] -= d.importe;
    neto[d.a] += d.importe;
  }
  for (const id of s.orden) {
    const e = explicaSaldo(id, ids, g.gastos);
    assert.equal(e.lineas.reduce((a, l) => a + l.efecto, 0), s.saldo[id], id);
    assert.equal(neto[id], s.saldo[id], id);
  }
  assert.ok(pagosMinimos(s.saldo, s.orden).length <= deudasDirectas(ids, g.gastos).length);
});
