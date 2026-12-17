// Pruebas del tipo de error que se cuenta en las estadísticas de uso: node --test tests
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { tipoError, TIPOS } from '../src/lib/errores.js';

test('los errores de JavaScript se cuentan por su clase', () => {
  assert.equal(tipoError(new TypeError('x is undefined')), 'tipo');
  assert.equal(tipoError(new ReferenceError('y')), 'referencia');
  assert.equal(tipoError(new SyntaxError('z')), 'sintaxis');
  assert.equal(tipoError(new RangeError('w')), 'rango');
  assert.equal(tipoError(new Error('algo raro')), 'otro');
});

test('sin conexión se reconoce en cada navegador', () => {
  assert.equal(tipoError(new TypeError('Failed to fetch')), 'red'); // Chrome
  assert.equal(tipoError(new TypeError('NetworkError when attempting to fetch resource.')), 'red'); // Firefox
  assert.equal(tipoError(new TypeError('Load failed')), 'red'); // Safari
  assert.equal(tipoError('The Internet connection appears to be offline.'), 'red');
});

test('sesión, servidor y otros casos del navegador', () => {
  assert.equal(tipoError(Object.assign(new Error('Invalid Refresh Token'), { name: 'AuthApiError', status: 400 })), 'sesion');
  assert.equal(tipoError({ code: 'PGRST116', message: 'no rows' }), 'servidor');
  assert.equal(tipoError({ code: '42501', message: 'permission denied' }), 'servidor');
  assert.equal(tipoError({ status: 500 }), 'servidor');
  assert.equal(tipoError(new DOMException('cancelado', 'AbortError')), 'abortado');
  assert.equal(tipoError(new DOMException('lleno', 'QuotaExceededError')), 'espacio');
  assert.equal(tipoError(new DOMException('no', 'NotAllowedError')), 'permiso');
  assert.equal(tipoError('Script error.'), 'externo');
  assert.equal(tipoError(undefined), 'otro');
  assert.equal(tipoError(42), 'otro');
});

test('el tipo nunca lleva el mensaje y cabe en el tramo del servidor', () => {
  for (const t of TIPOS) assert.match(t, /^[a-z0-9-]{1,20}$/);
  assert.ok(TIPOS.includes(tipoError(new Error('Ana debe 30 € a Luis'))));
});
