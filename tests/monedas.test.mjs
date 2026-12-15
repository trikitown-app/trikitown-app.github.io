// Monedas (SPEC 3.25 y 3.26).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { monedaDePais, convierte, textoCambio, leeCambio, cambioEntre, buscaMonedas, MONEDAS, etiquetaMoneda } from '../src/domain/monedas.js';
import { formato, conSigno, ponMoneda } from '../src/domain/dinero.js';

const N = ' ';

test('las 30 monedas del BCE, más el euro', () => {
  assert.equal(Object.keys(MONEDAS).length, 31);
});

test('formato con la moneda del grupo', () => {
  assert.equal(formato(123456), `1.234,56${N}€`);
  assert.equal(formato(123456, 'USD'), `1.234,56${N}US$`);
  assert.equal(formato(500, 'CHF'), `5,00${N}CHF`);
  ponMoneda('GBP');
  assert.equal(conSigno(-500), `−5,00${N}£`);
  ponMoneda('XXX'); // desconocida → euro
  assert.equal(formato(1), `0,01${N}€`);
});

test('moneda de cada país', () => {
  assert.equal(monedaDePais('ES'), 'EUR');
  assert.equal(monedaDePais('gb'), 'GBP');
  assert.equal(monedaDePais('JP'), 'JPY');
  assert.equal(monedaDePais('AR'), 'EUR'); // sin cambio del BCE
  assert.equal(monedaDePais(null), 'EUR');
});

test('convertir redondea al céntimo', () => {
  assert.equal(convierte(5000, 0.93171), 4659);
  assert.equal(convierte(100000, 0.00618), 618);
  assert.equal(convierte(5000, 0), 0);
  assert.equal(convierte(5000, NaN), 0);
});

test('el cambio como texto y al revés', () => {
  assert.equal(textoCambio(0.93171), '0,9317');
  assert.equal(textoCambio(165.3), '165,3');
  assert.equal(textoCambio(0.00618), '0,00618');
  assert.equal(leeCambio('0,93'), 0.93);
  assert.equal(leeCambio('1.234,5'), 1234.5);
  assert.equal(leeCambio('abc'), 0);
  assert.equal(leeCambio('0'), 0);
});

test('cambio entre dos monedas con la tabla del BCE', () => {
  const t = { USD: 1.07, GBP: 0.84 };
  assert.equal(cambioEntre('EUR', 'EUR', t), 1);
  assert.equal(cambioEntre('USD', 'EUR', t), 1 / 1.07);
  assert.equal(cambioEntre('USD', 'GBP', t), 0.84 / 1.07);
  assert.equal(cambioEntre('JPY', 'EUR', t), 0);
});

test('buscar monedas sin tildes', () => {
  assert.ok(buscaMonedas('dolar').includes('USD'));
  assert.ok(buscaMonedas('£').includes('GBP'));
  assert.equal(buscaMonedas('').length, 31);
  assert.equal(etiquetaMoneda('EUR'), 'euro (€)');
});

test('importes a mano pasados a la moneda del grupo', async () => {
  const { convierteFijos, convierte, banderaMoneda } = await import('../src/domain/monedas.js');
  // 10 US$ entre tres a mano, 3,33 + 3,33 + 3,34, a 0,9317: deben sumar lo mismo que el total convertido.
  const total = convierte(1000, 0.9317);
  const r = convierteFijos({ a: 333, b: 333, c: 334 }, 0.9317, total, true);
  assert.equal(Object.values(r).reduce((x, y) => x + y, 0), total);
  // Solo algunos a mano: cada uno redondeado, sin tocar el total.
  assert.deepEqual(convierteFijos({ a: 1000 }, 0.5, 2500, false), { a: 500 });
  // Si se pasan del total por redondeo, se quita el céntimo.
  const p = convierteFijos({ a: 5, b: 5 }, 1.1, 10, false);
  assert.ok(p.a + p.b <= 10);
  assert.equal(banderaMoneda('USD'), '🇺🇸');
  assert.equal(banderaMoneda('EUR'), '🇪🇺');
});

test('el original guarda los importes a mano en su moneda', async () => {
  const { originalLimpio } = await import('../src/domain/limpieza.js');
  const o = originalLimpio({ moneda: 'USD', importe: 5000, cambio: 0.9317, fecha: '2026-12-15', fijos: { a: 1000, b: 'x', c: -5 } });
  assert.deepEqual(o.fijos, { a: 1000 });
  assert.equal('fijos' in originalLimpio({ moneda: 'USD', importe: 5000, cambio: 0.9317 }), false);
});
