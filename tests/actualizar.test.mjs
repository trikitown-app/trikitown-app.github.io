// La app de iPhone se actualiza sola con version.json (SPEC 3.33). Lo escribe ./version.sh con ios/manifiesto.mjs.
// Aquí no se comprueban las huellas (cambian al editar); solo que el fichero va con la versión y los ficheros de hoy.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { ficheros, nivelNativo, versionWeb, manifiesto } from '../ios/manifiesto.mjs';
import { ponActualizaciones, hayActualizaciones } from '../src/lib/plataforma.js';

const raiz = new URL('..', import.meta.url).pathname;
const leido = () => JSON.parse(readFileSync(join(raiz, 'version.json'), 'utf8'));

test('version.json existe y lleva la versión de Ajustes', () => {
  assert.ok(existsSync(join(raiz, 'version.json')), 'falta version.json: ejecuta ./version.sh');
  assert.equal(leido().version, versionWeb(raiz));
});

test('version.json lista los ficheros que lleva la app, y solo esos', () => {
  assert.deepEqual(Object.keys(leido().ficheros).sort(), ficheros(raiz).sort(), 'ejecuta ./version.sh otra vez');
});

test('version.json lleva el nivel nativo de Actualizador.swift', () => {
  assert.equal(leido().nativo, nivelNativo(raiz));
  assert.ok(Number.isInteger(nivelNativo(raiz)) && nivelNativo(raiz) >= 1);
});

test('las huellas son SHA-256 en hexadecimal y las rutas son sencillas', () => {
  const m = manifiesto(raiz);
  for (const [ruta, h] of Object.entries(m.ficheros)) {
    assert.match(h, /^[0-9a-f]{64}$/);
    // La app rechaza cualquier otra ruta (Actualizador.rutaValida).
    assert.match(ruta, /^[A-Za-z0-9._-]+(\/[A-Za-z0-9._-]+)*$/, ruta);
    assert.ok(!ruta.split('/').includes('..'));
  }
  assert.ok(m.ficheros['index.html'] && m.ficheros['src/app.js']);
  assert.ok(!('version.json' in m.ficheros));
});

test('la fase de compilación de la app copia version.json', () => {
  assert.match(readFileSync(join(raiz, 'ios/TrikiTown.xcodeproj/project.pbxproj'), 'utf8'), /manifest\.webmanifest version\.json; do/);
});

test('ponActualizaciones manda solo un sí o no a la app', () => {
  const enviados = [];
  const puente = { postMessage: (m) => enviados.push(m) };
  ponActualizaciones(true, puente);
  ponActualizaciones(false, puente);
  ponActualizaciones('si', puente);
  assert.deepEqual(enviados, [{ activas: true }, { activas: false }, { activas: false }]);
  assert.doesNotThrow(() => ponActualizaciones(true, { postMessage: () => { throw new Error('x'); } }));
  assert.doesNotThrow(() => ponActualizaciones(true, null));
  assert.equal(hayActualizaciones(), false); // fuera de la app no hay puente
});
