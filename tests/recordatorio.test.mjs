// Pruebas del mensaje de recordatorio por WhatsApp (SPEC 3.5): node --test tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRASES, NIVELES, recordatorio, otraFrase, nivelDe, anotaEnvio, OLVIDO } from '../src/domain/recordatorio.js';
import { FORMA } from '../src/lib/uso.js';

const datos = { deudor: 'Leo', cobra: 'Ana', importe: 1250, grupo: 'Lisboa', enlace: 'https://ejemplo.test/?g=ABC' };
const DIA = 86_400_000;

test('cada frase de cada nivel lleva quién debe, quién cobra, el importe bien escrito, el grupo y el enlace', () => {
  assert.equal(FRASES.length, NIVELES.length);
  for (const n of NIVELES) assert.match(n, FORMA.pantalla); // va en «pantalla», que no admite cifras
  for (let nivel = 0; nivel < FRASES.length; nivel++) {
    for (let i = 0; i < FRASES[nivel].length; i++) {
      const t = recordatorio(datos, i, nivel);
      for (const trozo of ['Leo', 'Ana', '12,50 €', '«Lisboa»', 'https://ejemplo.test/?g=ABC']) assert.ok(t.includes(trozo), `nivel ${nivel} frase ${i}: falta ${trozo}`);
      assert.ok(!/[{}]/.test(t), `nivel ${nivel} frase ${i}: queda un hueco sin rellenar`);
    }
  }
});

test('el índice da la vuelta, no se rompe con negativos y un nivel raro se queda en los extremos', () => {
  assert.equal(recordatorio(datos, FRASES[0].length), recordatorio(datos, 0));
  assert.equal(recordatorio(datos, -1), recordatorio(datos, FRASES[0].length - 1));
  assert.equal(recordatorio(datos, 0, 9), recordatorio(datos, 0, 2));
  assert.equal(recordatorio(datos, 0, -3), recordatorio(datos, 0, 0));
});

test('los días desde el primer aviso solo salen a partir del segundo nivel y con 2 días o más', () => {
  assert.ok(!recordatorio({ ...datos, dias: 7 }, 0, 0).includes('días'));
  assert.ok(!recordatorio({ ...datos, dias: 1 }, 0, 1).includes('días'));
  assert.ok(recordatorio({ ...datos, dias: 7 }, 0, 1).includes('Van 7 días desde el primer aviso'));
});

test('el tono sube con cada recordatorio y se olvida tras un mes sin recordar', () => {
  const t0 = Date.UTC(2026, 11, 1);
  assert.deepEqual(nivelDe(null, t0), { nivel: 0, dias: 0 });
  let h = anotaEnvio(null, t0);
  assert.deepEqual(nivelDe(h, t0 + 3 * DIA), { nivel: 1, dias: 3 });
  h = anotaEnvio(h, t0 + 3 * DIA);
  assert.deepEqual(nivelDe(h, t0 + 7 * DIA), { nivel: 2, dias: 7 });
  h = anotaEnvio(h, t0 + 7 * DIA);
  assert.equal(nivelDe(h, t0 + 8 * DIA).nivel, 2);
  assert.equal(h.veces, 3);
  assert.equal(h.primero, t0);
  const tarde = t0 + 7 * DIA + OLVIDO + 1;
  assert.deepEqual(nivelDe(h, tarde), { nivel: 0, dias: 0 });
  assert.deepEqual(anotaEnvio(h, tarde), { veces: 1, primero: tarde, ultimo: tarde });
});

test('dos recordatorios seguidos nunca repiten frase', () => {
  for (const n of FRASES.map((l) => l.length)) {
    for (let anterior = 0; anterior < n; anterior++) {
      for (const r of [0, 0.3, 0.6, 0.999]) {
        const i = otraFrase(anterior, n, () => r);
        assert.notEqual(i, anterior);
        assert.ok(i >= 0 && i < n);
      }
    }
  }
  assert.ok(otraFrase(null, 4, () => 0.999) < 4);
  assert.ok(otraFrase(7, 3, () => 0.5) < 3);
});
