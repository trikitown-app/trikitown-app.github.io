// Exportar a CSV (SPEC 3.27).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { csvGastos, celda, cifra, nombreCsv } from '../src/domain/exporta.js';
import { saldos } from '../src/domain/saldos.js';

const g = {
  nombre: 'Lisboa', moneda: 'EUR',
  miembros: [{ id: 'a', nombre: 'Ana' }, { id: 'b', nombre: 'Leo; el "rápido"' }],
  gastos: [
    { id: '2', concepto: 'Cena', importe: 1001, pagador: 'a', participantes: ['a', 'b'], fecha: '2026-12-02', categoria: 'rest' },
    { id: '1', concepto: '=1+1', importe: 4659, pagador: 'b', participantes: ['a', 'b'], fecha: '2026-12-01', categoria: 'otros', original: { moneda: 'USD', importe: 5000, cambio: 0.9317, fecha: '2026-12-01' } },
    { id: '3', concepto: 'Borrado', importe: 500, pagador: 'a', participantes: ['a'], fecha: '2026-12-03', eliminado: true },
    { id: '4', concepto: 'Deuda saldada', importe: 100, pagador: 'b', participantes: ['a'], fecha: '2026-12-04', saldada: true },
  ],
};
const k = saldos(['a', 'b'], g.gastos);
const csv = csvGastos(g, k, (x) => ({ rest: 'Restaurantes', otros: 'Otros' })[x.categoria]);
const lineas = csv.slice(1).trim().split('\r\n');

test('lleva la marca UTF-8 y separa con punto y coma', () => {
  assert.equal(csv[0], '﻿');
  assert.equal(lineas[0], 'Fecha;Concepto;Categoría;Tipo;Pagado por;Importe;Moneda;Importe original;Moneda original;Cambio;Ana;"Leo; el ""rápido"""');
});

test('de más antiguo a más reciente, sin los eliminados, con la otra moneda', () => {
  assert.equal(lineas.length, 1 + 3 + 1 + 1);
  assert.equal(lineas[1], `01/12/2026;'=1+1;Otros;Gasto;"Leo; el ""rápido""";46,59;EUR;50,00;USD;0,9317;23,30;23,29`);
  assert.equal(lineas[2], '02/12/2026;Cena;Restaurantes;Gasto;Ana;10,01;EUR;;;;5,01;5,00');
  assert.ok(lineas[3].startsWith('04/12/2026;"Leo; el ""rápido"" → Ana";;Deuda saldada;'));
});

test('la fila de saldos suma cero', () => {
  const s = lineas.at(-1).split(';');
  assert.equal(s[0], 'Saldo');
  const n = s.slice(-2).map((x) => Number(x.replace(',', '.')));
  assert.equal(Math.round((n[0] + n[1]) * 100), 0);
});

test('cifras y celdas', () => {
  assert.equal(cifra(123456), '1234,56');
  assert.equal(cifra(-5), '-0,05');
  assert.equal(celda('-12,50'), '-12,50');
  assert.equal(celda('@SUMA'), "'@SUMA");
  assert.equal(nombreCsv({ nombre: 'A/B: viaje' }, '2026-12-15'), 'TrikiTown-AB viaje-2026-12-15.csv');
});
