// Pruebas del resumen y el puente de los widgets de iPhone (SPEC 3.23). Ejecutar con: node --test web/tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { resumenWidgets, resumenGrupo } from '../src/domain/widgets.js';
import { publica, alAbrirDesdeWidget, _olvida } from '../src/lib/widgets.js';
import { grupoDemo } from '../src/lib/demo.js';
import { saldos } from '../src/domain/saldos.js';

const AHORA = new Date('2026-12-15T10:00:00.000Z');
const M = (...nombres) => nombres.map((n) => ({ id: n.toLowerCase(), nombre: n, color: 1 }));
const gasto = (importe, pagador, participantes) => ({ importe, pagador, participantes });

/** Yo (tu) pago 90 € entre los cuatro y Ana paga 8 € entre Bea y Carlos. */
const viaje = () => ({
  id: 'g1',
  nombre: 'Viaje',
  icono: '🏖️',
  moneda: 'EUR',
  yo: 'tu',
  miembros: M('Tu', 'Ana', 'Bea', 'Carlos'),
  gastos: [gasto(9000, 'tu', ['tu', 'ana', 'bea', 'carlos']), gasto(800, 'ana', ['bea', 'carlos'])],
});

test('resumen de un grupo: mi saldo, hasta 3 que me deben de mayor a menor y nada que deba', () => {
  const r = resumenGrupo(viaje());
  assert.equal(r.saldo, 6750);
  assert.deepEqual(r.teDeben, [
    { nombre: 'Bea', centimos: 2650 },
    { nombre: 'Carlos', centimos: 2650 },
    { nombre: 'Ana', centimos: 1450 },
  ]);
  assert.equal(r.debes, null);
  assert.equal(r.icono, '🏖️');
  assert.equal(r.moneda, 'EUR');
  assert.equal(r.teDeben.reduce((a, d) => a + d.centimos, 0), r.saldo);
});

test('si debo, «debes» es el mayor pago que me toca hacer', () => {
  const g = { ...viaje(), yo: 'bea' };
  const r = resumenGrupo(g);
  assert.equal(r.saldo, -2650);
  assert.deepEqual(r.teDeben, []);
  assert.deepEqual(r.debes, { a: 'Tu', centimos: 2650 });
});

test('más de 3 deudores: solo los 3 mayores', () => {
  const g = { id: 'g2', nombre: 'piso', yo: 'tu', miembros: M('Tu', 'A', 'B', 'C', 'D'), gastos: [gasto(1000, 'tu', ['a', 'b', 'c', 'd']), gasto(100, 'tu', ['d'])] };
  const r = resumenGrupo(g);
  assert.equal(r.teDeben.length, 3);
  assert.deepEqual(r.teDeben[0], { nombre: 'D', centimos: 350 });
  assert.equal(r.icono, 'P'); // sin icono, la inicial en mayúscula
  assert.equal(r.moneda, 'EUR'); // sin moneda, euros
});

test('en paz: saldo 0, nadie debe', () => {
  const g = { id: 'g3', nombre: 'Cena', yo: 'tu', miembros: M('Tu', 'Ana'), gastos: [] };
  assert.deepEqual(resumenGrupo(g), { id: 'g3', nombre: 'Cena', icono: 'C', color: 1, moneda: 'EUR', saldo: 0, teDeben: [], debes: null });
});

test('el grupo de ejemplo coincide con los saldos de la app', () => {
  const g = grupoDemo();
  const r = resumenGrupo(g);
  assert.equal(r.saldo, saldos(g.miembros.map((m) => m.id), g.gastos).saldo.tu);
  assert.ok(Number.isInteger(r.saldo));
});

test('resumen: sin archivados, sin grupos donde no sé quién soy, sin el de ejemplo si hay otros', () => {
  const gs = [grupoDemo(), viaje(), { ...viaje(), id: 'g-arch', nombre: 'Archivado' }, { ...viaje(), id: 'g-sin', yo: null }, { ...viaje(), id: 'g4', nombre: 'Casa', moneda: 'USD' }];
  const r = resumenWidgets(gs, { archivados: { 'g-arch': '2026-12-01T00:00:00Z' }, ultimo: 'g4', ahora: AHORA });
  assert.deepEqual(r.grupos.map((g) => g.id), ['g1', 'g4']);
  assert.equal(r.grupos[1].moneda, 'USD');
  assert.deepEqual(r.grupos.map((g) => g.color), [2, 5]); // color por su sitio en la lista de Inicio
  assert.equal(r.ultimo, 'g4');
  assert.equal(r.actualizado, '2026-12-15T10:00:00.000Z');
  assert.equal(r.version, 1);
});

test('resumen: el de ejemplo entra si es el único; el último solo si está en la lista', () => {
  const r = resumenWidgets([grupoDemo()], { ultimo: 'g-que-no-esta', ahora: AHORA });
  assert.deepEqual(r.grupos.map((g) => g.id), ['demo-india']);
  assert.equal(r.ultimo, null);
  assert.deepEqual(resumenWidgets([], { ahora: AHORA }).grupos, []);
  assert.deepEqual(resumenWidgets([viaje()], { archivados: ['g1'], ahora: AHORA }).grupos, []);
  assert.deepEqual(resumenWidgets([viaje()], { archivados: new Set(['g1']), ahora: AHORA }).grupos, []);
});

test('publica: sin puente no hace nada; no repite si no cambia; repite pasados 10 minutos', () => {
  _olvida();
  const enviados = [];
  const puente = { postMessage: (m) => enviados.push(m) };
  const r = resumenWidgets([viaje()], { ahora: AHORA });
  assert.equal(publica(r, { puente: null }), false);
  assert.equal(publica(r, { puente, ahora: 0 }), true);
  assert.deepEqual(enviados[0].tipo, 'resumen');
  assert.deepEqual(JSON.parse(enviados[0].datos), r);
  // Misma información, otra hora: no se envía.
  assert.equal(publica(resumenWidgets([viaje()], { ahora: new Date(AHORA.getTime() + 60_000) }), { puente, ahora: 60_000 }), false);
  // Cambia un gasto: se envía.
  const otro = viaje();
  otro.gastos.push(gasto(400, 'tu', ['tu', 'ana']));
  assert.equal(publica(resumenWidgets([otro], { ahora: AHORA }), { puente, ahora: 120_000 }), true);
  // Pasados 10 minutos sin cambios: se envía para refrescar «Actualizado hace…».
  assert.equal(publica(resumenWidgets([otro], { ahora: AHORA }), { puente, ahora: 120_000 + 10 * 60_000 }), true);
  assert.equal(enviados.length, 3);
  // Un puente que falla no rompe nada.
  _olvida();
  assert.equal(publica(r, { puente: { postMessage: () => { throw new Error('x'); } } }), false);
});

test('alAbrirDesdeWidget: registra __trikiWidget, avisa de que está lista y limpia la acción', () => {
  const ventana = {};
  const avisos = [];
  const llamadas = [];
  alAbrirDesdeWidget((g, a) => llamadas.push([g, a]), { puente: { postMessage: (m) => avisos.push(m) }, ventana });
  assert.deepEqual(avisos, [{ tipo: 'listo' }]);
  ventana.__trikiWidget('g1', 'gasto');
  ventana.__trikiWidget('g1', 'saldos');
  ventana.__trikiWidget('g1', 'otra');
  ventana.__trikiWidget('', 'grupo');
  assert.deepEqual(llamadas, [['g1', 'gasto'], ['g1', 'saldos'], ['g1', 'grupo']]);
});
