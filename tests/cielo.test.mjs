// La nieve del tema claro solo sale en las fechas de Navidad que pidió Luis (SPEC 3.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esNavidad } from '../src/ui/cielo.js';

test('nieva del 14/12/2026 al 6/1/2027, ambos incluidos', () => {
  assert.equal(esNavidad(new Date(2026, 11, 13, 23, 59)), false);
  assert.equal(esNavidad(new Date(2026, 11, 14, 0, 1)), true);
  assert.equal(esNavidad(new Date(2026, 11, 31)), true);
  assert.equal(esNavidad(new Date(2027, 0, 6, 23, 59)), true);
  assert.equal(esNavidad(new Date(2027, 0, 7)), false);
  assert.equal(esNavidad(new Date(2027, 11, 20)), false);
});
