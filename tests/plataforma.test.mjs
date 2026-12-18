import { test } from 'node:test';
import assert from 'node:assert/strict';
import { baseWeb, esProtocoloApp, WEB } from '../src/lib/plataforma.js';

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

test('lector de tickets: manda la foto y solo deja pasar textos con sus esquinas', async () => {
  const { leeTextosNativo } = await import('../src/lib/plataforma.js');
  const bien = { t: 'CAFE', tl: [0, 0], tr: [40, 0], bl: [0, 20], br: [40, 20] };
  const pedido = [];
  const puente = { postMessage: async (m) => (pedido.push(m), [bien, { t: 'sin esquinas' }, { ...bien, tl: [0, null] }, null]) };
  assert.deepEqual(await leeTextosNativo('abc', puente), [bien]);
  assert.deepEqual(pedido, [{ foto: 'abc' }]);
});

test('lector de tickets: sin puente o con fallo no hay textos, pero no rompe', async () => {
  const { leeTextosNativo, hayLector } = await import('../src/lib/plataforma.js');
  assert.deepEqual(await leeTextosNativo('abc', undefined), []);
  assert.deepEqual(await leeTextosNativo('abc', { postMessage: async () => Promise.reject(new Error('x')) }), []);
  assert.equal(hayLector(), false);
});

test('leeTricountNativo: el grupo de la app, o el error que dice', async () => {
  const { leeTricountNativo } = await import('../src/lib/plataforma.js');
  const ok = { postMessage: async (m) => ({ Registry: { title: m.clave } }) };
  assert.deepEqual(await leeTricountNativo('tAbC123', ok), { Registry: { title: 'tAbC123' } });
  const falla = (txt) => ({ postMessage: async () => { throw new Error(txt); } });
  assert.deepEqual(await leeTricountNativo('tAbC123', falla('no-existe')), { error: 'no-existe' });
  assert.deepEqual(await leeTricountNativo('tAbC123', falla('red')), { error: 'red' });
  assert.deepEqual(await leeTricountNativo('tAbC123', falla('otra cosa')), { error: 'tricount' });
  assert.deepEqual(await leeTricountNativo('tAbC123', null), { error: 'tricount' });
});
