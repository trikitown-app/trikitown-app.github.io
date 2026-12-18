import { test } from 'node:test';
import assert from 'node:assert/strict';
import { elige, ponIdioma, t, faltan, soportado } from '../src/lib/idioma.js';

test('elige: la dirección manda, luego lo guardado, luego el móvil, y si no, español', () => {
  assert.equal(elige({ url: '?g=abc&lang=en', guardado: 'es', delMovil: ['es-ES'] }), 'en');
  assert.equal(elige({ guardado: 'en', delMovil: ['es-ES'] }), 'en');
  assert.equal(elige({ delMovil: ['fr-FR', 'en-GB'] }), 'en');
  assert.equal(elige({ delMovil: ['de-DE'] }), 'es');
  assert.equal(soportado('EN-us'), 'en');
});

test('t: huecos, plurales y caída al español', () => {
  ponIdioma('en');
  assert.equal(t('saldos.debesA', { nombre: 'Ana' }), 'You owe Ana');
  assert.equal(t('saldos.teDeben', { n: 1 }), '1 person owes you');
  assert.equal(t('saldos.teDeben', { n: 3 }), '3 people owe you');
  assert.equal(t('no.existe'), 'no.existe');
  ponIdioma('es');
  assert.equal(t('saldos.teDeben', { n: 2 }), 'Te deben 2 personas');
});

test('el inglés tiene todas las claves del español', () => {
  assert.deepEqual(faltan('en'), []);
});
