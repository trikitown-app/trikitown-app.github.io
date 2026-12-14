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
