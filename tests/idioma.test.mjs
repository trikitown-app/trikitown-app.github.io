import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { elige, ponIdioma, txt, txtN, soportado } from '../src/lib/idioma.js';
import en from '../src/idiomas/en.js';

const raiz = new URL('..', import.meta.url).pathname;
function* ficheros(dir) {
  for (const f of readdirSync(dir)) {
    const ruta = join(dir, f);
    if (statSync(ruta).isDirectory()) yield* ficheros(ruta);
    else if (f.endsWith('.js')) yield ruta;
  }
}
/** Todas las claves txt('…') / txtN(n, '…', '…') escritas en el código. */
function claves() {
  const out = new Map();
  const lit = String.raw`'((?:[^'\\\n]|\\.)*)'`;
  const re = new RegExp(String.raw`\btxt(?:N|Yo)?\(\s*(?:[^,'()]+,\s*)?` + lit + String.raw`(?:\s*,\s*` + lit + ')?', 'g');
  const reCuantos = new RegExp(String.raw`\bcuantos\([^']*?,\s*` + lit + String.raw`\s*,\s*` + lit, 'g');
  for (const ruta of ficheros(join(raiz, 'src'))) {
    if (ruta.endsWith('idioma.js') || ruta.includes('/idiomas/')) continue;
    const codigo = readFileSync(ruta, 'utf8');
    for (const m of [...codigo.matchAll(re), ...codigo.matchAll(reCuantos)]) {
      for (const s of [m[1], m[2]]) if (s !== undefined) out.set(s.replace(/\\(.)/g, '$1'), ruta.slice(raiz.length));
    }
  }
  return out;
}

test('elige: la dirección manda, luego lo guardado, luego el móvil, y si no, español', () => {
  assert.equal(elige({ url: '?g=abc&lang=en', guardado: 'es', delMovil: ['es-ES'] }), 'en');
  assert.equal(elige({ guardado: 'en', delMovil: ['es-ES'] }), 'en');
  assert.equal(elige({ delMovil: ['fr-FR', 'en-GB'] }), 'en');
  assert.equal(elige({ delMovil: ['de-DE'] }), 'en');
  assert.equal(elige({}), 'es');
  assert.equal(soportado('EN-us'), 'en');
});

test('elige: un móvil solo en catalán, gallego o euskera va en español; francés sigue en inglés', () => {
  assert.equal(elige({ delMovil: ['ca-ES'] }), 'es');
  assert.equal(elige({ delMovil: ['gl-ES'] }), 'es');
  assert.equal(elige({ delMovil: ['eu-ES'] }), 'es');
  assert.equal(elige({ delMovil: ['ca-ES', 'en-GB'] }), 'es'); // manda el primero de la lista
  assert.equal(elige({ delMovil: ['fr-FR'] }), 'en');
});

test('txt: huecos, plurales y caída al español', () => {
  ponIdioma('en');
  assert.equal(txt('Clave que no existe {x}', { x: 1 }), 'Clave que no existe 1');
  ponIdioma('es');
  assert.equal(txtN(2, 'Te debe 1 persona', 'Te deben {n} personas'), 'Te deben 2 personas');
});

test('cada txt(…) del código tiene su inglés', () => {
  const falta = [...claves()].filter(([k]) => !(k in en)).map(([k, f]) => `${f}: ${k}`);
  assert.deepEqual(falta, []);
});

test('el inglés conserva los huecos {x} y no mete comillas rectas ni < & (van dentro de HTML)', () => {
  const mal = [];
  for (const [es, ing] of Object.entries(en)) {
    const h = (s) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort().join();
    if (h(es) !== h(ing)) mal.push(`huecos: ${es}`);
    if (/["<&]/.test(ing) && !/["<&]/.test(es)) mal.push(`caracteres: ${ing}`);
  }
  assert.deepEqual(mal, []);
});

test('ninguna traducción sobra (clave que ya no está en el código)', () => {
  const usadas = claves();
  assert.deepEqual(Object.keys(en).filter((k) => !usadas.has(k)), []);
});
