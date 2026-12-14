// La nieve del tema claro solo sale en las fechas de Navidad que pidió Luis (SPEC 3.2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { esNavidad, vuelo } from '../src/ui/cielo.js';

test('nieva del 14/12/2026 al 6/1/2027, ambos incluidos', () => {
  assert.equal(esNavidad(new Date(2026, 11, 13, 23, 59)), false);
  assert.equal(esNavidad(new Date(2026, 11, 14, 0, 1)), true);
  assert.equal(esNavidad(new Date(2026, 11, 31)), true);
  assert.equal(esNavidad(new Date(2027, 0, 6, 23, 59)), true);
  assert.equal(esNavidad(new Date(2027, 0, 7)), false);
  assert.equal(esNavidad(new Date(2027, 11, 20)), false);
});

// Bola de nieve contra el cristal (SPEC 3.2): con perspectiva, lejos apenas se mueve y al final se echa encima.
test('la bola sale pequeña del bosque y llega a su tamaño justo al chocar', () => {
  assert.deepEqual(vuelo(0), { cerca: 0.1, avance: 0 });
  assert.deepEqual(vuelo(1), { cerca: 1, avance: 1 });
  assert.deepEqual(vuelo(-1), vuelo(0));
  assert.deepEqual(vuelo(2), vuelo(1));
});

test('la bola acelera hacia la pantalla: a mitad de vuelo ha recorrido menos de una décima', () => {
  assert.ok(vuelo(0.5).avance < 0.1);
  let antes = -1;
  for (let p = 0; p <= 1; p += 0.05) {
    const { avance } = vuelo(p);
    assert.ok(avance > antes);
    antes = avance;
  }
});
