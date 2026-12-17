// Pruebas del mensaje de invitación por WhatsApp: node --test tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { FRASES, disponibles, invitacion, otraInvitacion } from '../src/domain/invitacion.js';
import { FORMA } from '../src/lib/uso.js';

const datos = { quien: 'Ana', grupo: 'Lisboa', icono: '🏝️', gastos: 6, enlace: 'https://ejemplo.test/?g=ABC' };

test('cada frase dice quién invita y el grupo, y acaba con el enlace solo en su línea', () => {
  for (let i = 0; i < FRASES.length; i++) {
    const { texto } = invitacion(datos, i);
    assert.ok(texto.includes('Ana'), `frase ${i}: falta quién invita`);
    assert.ok(texto.includes('«Lisboa»'), `frase ${i}: falta el grupo`);
    assert.ok(texto.endsWith('\n\nhttps://ejemplo.test/?g=ABC'), `frase ${i}: el enlace no va al final`);
    assert.ok(!/[{}]/.test(texto), `frase ${i}: queda un hueco sin rellenar`);
  }
});

test('los tonos son únicos y con el formato que acepta el servidor', () => {
  const tonos = FRASES.map((f) => f.tono);
  assert.equal(new Set(tonos).size, tonos.length);
  for (const t of tonos) assert.match(t, FORMA.pantalla); // va en «pantalla», que no admite cifras
});

test('la frase de los gastos solo sale si el grupo tiene gastos, y nunca lleva importes', () => {
  assert.equal(disponibles(0).some((f) => f.conGastos), false);
  assert.equal(disponibles(3).length, FRASES.length);
  const conGastos = FRASES.findIndex((f) => f.conGastos);
  const { texto } = invitacion(datos, conGastos);
  assert.ok(texto.includes('6 gastos'));
  assert.ok(!texto.includes('€'));
  assert.ok(invitacion({ ...datos, gastos: 1 }, conGastos).texto.includes('1 gasto '));
  for (let i = 0; i < 10; i++) assert.ok(!/\d+ gastos?/.test(invitacion({ ...datos, gastos: 0 }, i).texto));
});

test('sin icono no quedan espacios raros, y sin nombre no queda vacío', () => {
  const { texto } = invitacion({ ...datos, icono: null, quien: '  ' }, 1);
  assert.ok(texto.startsWith('Alguien ha abierto un Triki para «Lisboa». '));
});

test('el índice da la vuelta y no se rompe con negativos', () => {
  assert.deepEqual(invitacion(datos, FRASES.length), invitacion(datos, 0));
  assert.deepEqual(invitacion(datos, -1), invitacion(datos, FRASES.length - 1));
});

test('«Otra frase» nunca repite la anterior', () => {
  for (const n of [2, 4, 5]) {
    for (let anterior = 0; anterior < n; anterior++) {
      for (const r of [0, 0.3, 0.6, 0.999]) {
        const i = otraInvitacion(anterior, n, () => r);
        assert.notEqual(i, anterior);
        assert.ok(i >= 0 && i < n);
      }
    }
  }
  assert.equal(otraInvitacion(0, 1), 0);
  assert.ok(otraInvitacion(null, 5, () => 0.999) < 5);
});
