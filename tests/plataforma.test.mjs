import { test } from 'node:test';
import assert from 'node:assert/strict';
import { altoInstalada, baseWeb, esProtocoloApp, WEB } from '../src/lib/plataforma.js';

test('dentro de la app los enlaces apuntan a la web publicada', () => {
  assert.equal(esProtocoloApp('trikitown:'), true);
  assert.equal(baseWeb({ protocol: 'trikitown:', origin: 'null', pathname: '/index.html' }), WEB);
});

test('en el navegador los enlaces son los de la propia página, sin index.html', () => {
  assert.equal(esProtocoloApp('https:'), false);
  assert.equal(baseWeb({ protocol: 'https:', origin: 'https://luiszaorzoso98-max.github.io', pathname: '/trikitown/index.html' }), 'https://luiszaorzoso98-max.github.io/trikitown/');
  assert.equal(baseWeb({ protocol: 'http:', origin: 'http://localhost:8770', pathname: '/' }), 'http://localhost:8770/');
  assert.equal(baseWeb({ protocol: 'https:', origin: 'https://trikitown-app.github.io', pathname: '/' }), 'https://trikitown-app.github.io/');
  assert.equal(WEB, 'https://trikitown-app.github.io/');
});

test('acceso nativo: devuelve el comprobante que da la app', async () => {
  const { pideAccesoNativo } = await import('../src/lib/plataforma.js');
  const pedido = [];
  const puente = { postMessage: async (m) => (pedido.push(m), { token: 'abc', nonce: 'n1', nombre: 'Ana' }) };
  assert.deepEqual(await pideAccesoNativo('apple', puente), { token: 'abc', nonce: 'n1', nombre: 'Ana' });
  assert.deepEqual(pedido, [{ proveedor: 'apple' }]);
});

test('acceso nativo: cancelar no es un error, y sin puente o sin comprobante sí', async () => {
  const { pideAccesoNativo } = await import('../src/lib/plataforma.js');
  assert.deepEqual(await pideAccesoNativo('google', { postMessage: async () => ({ cancelado: true }) }), { cancelado: true });
  assert.ok('error' in (await pideAccesoNativo('google', { postMessage: async () => ({}) })));
  assert.ok('error' in (await pideAccesoNativo('google', { postMessage: async () => Promise.reject(new Error('x')) })));
  assert.ok('error' in (await pideAccesoNativo('apple', undefined)));
});

// La web puesta en la pantalla de inicio del iPhone a veces mide la página sin la zona de la hora (14/12/2026).
test('la web instalada ocupa la pantalla entera cuando iOS la mide corta', () => {
  const m = { instalada: true, vertical: true, altoPagina: 813, altoPantalla: 874 };
  assert.equal(altoInstalada(m), 874);
  assert.equal(altoInstalada({ ...m, altoPagina: 874 }), null); // bien medida: no se toca
  assert.equal(altoInstalada({ ...m, instalada: false }), null); // Safari y la app de iPhone
  assert.equal(altoInstalada({ ...m, vertical: false }), null); // tumbado, screen.height no vale
  assert.equal(altoInstalada({ ...m, altoPantalla: 0 }), null);
});
