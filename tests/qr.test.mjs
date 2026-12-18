// Código QR del enlace (SPEC 8, 18/12/2026). Que se lee de verdad se comprobó con el lector de códigos de Apple (Vision)
// en las 10 versiones; aquí, la estructura fija y lo que no puede cambiar sin que deje de leerse.
import test from 'node:test';
import assert from 'node:assert/strict';
import { codigoQR, qrSVG, MAX_VERSION } from '../src/domain/qr.js';

/** Huella del código de ENLACE comprobado con la cámara. */
const HUELLA = 2012168870;
const ENLACE = 'https://trikitown-app.github.io/?g=Ab3dEf9hJk';
const huella = (m) => m.map((f) => f.map((b) => (b ? 1 : 0)).join('')).join('\n');

test('el tamaño crece con el texto: 21 módulos la versión 1, 57 la 10', () => {
  assert.equal(codigoQR('Hola').length, 21);
  assert.equal(codigoQR(ENLACE).length, 33, 'un enlace de grupo cabe en la versión 4');
  assert.equal(codigoQR('x'.repeat(213)).length, 17 + 4 * MAX_VERSION);
  assert.throws(() => codigoQR('x'.repeat(214)));
});

test('lleva los tres cuadros de las esquinas y el patrón de tiempo', () => {
  const m = codigoQR(ENLACE);
  const n = m.length;
  const cuadro = ['1111111', '1000001', '1011101', '1011101', '1011101', '1000001', '1111111'];
  for (const [x0, y0] of [[0, 0], [n - 7, 0], [0, n - 7]]) {
    assert.deepEqual(cuadro.map((_, y) => m[y0 + y].slice(x0, x0 + 7).map((b) => (b ? 1 : 0)).join('')), cuadro);
  }
  for (let i = 8; i < n - 8; i++) {
    assert.equal(m[6][i], i % 2 === 0);
    assert.equal(m[i][6], i % 2 === 0);
  }
  assert.equal(m[n - 8][8], true, 'el módulo oscuro fijo');
});

test('el mismo texto da siempre el mismo código y otro texto, otro', () => {
  assert.equal(huella(codigoQR(ENLACE)), huella(codigoQR(ENLACE)));
  assert.notEqual(huella(codigoQR(ENLACE)), huella(codigoQR(ENLACE.replace('Ab3', 'Ab4'))));
});

test('el código del enlace no cambia: así se leyó con la cámara', () => {
  // Si esto cambia, hay que volver a comprobar que se lee (ver la cabecera).
  const h = huella(codigoQR(ENLACE));
  let x = 0;
  for (const c of h) x = (x * 31 + c.charCodeAt(0)) >>> 0;
  assert.equal(x, HUELLA);
});

test('el SVG lleva el margen blanco y su etiqueta, sin estilos en línea', () => {
  const s = qrSVG(ENLACE, 'Código QR para unirse a Casa');
  assert.match(s, /viewBox="0 0 41 41"/);
  assert.match(s, /aria-label="Código QR para unirse a Casa"/);
  assert.doesNotMatch(s, /style=|fill=/);
});
