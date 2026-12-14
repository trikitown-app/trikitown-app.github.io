// Fusión de dos copias de un grupo. Ejecutar con: node --test web/tests
import test from 'node:test';
import assert from 'node:assert/strict';
import { fusiona } from '../src/domain/fusion.js';

const gasto = (id, importe, creado, modificado = creado) => ({ id, importe, creado, modificado });
const base = () => ({
  id: 'g1',
  nombre: 'Lisboa',
  codigo: 'ABC123',
  miembros: [{ id: 'a', nombre: 'Ana', avatar: null }, { id: 'b', nombre: 'Luis', avatar: null }],
  gastos: [gasto('x1', 1000, '2026-12-01T10:00:00Z')],
  historial: [{ id: 'h1', hora: '2026-12-01T10:00:00Z' }],
  pagados: [],
});

test('fusión: dos móviles apuntan un gasto cada uno y no se pierde ninguno', () => {
  const local = { ...base(), yo: 'b' };
  local.gastos.push(gasto('x2', 2000, '2026-12-01T11:00:00Z'));
  local.historial.push({ id: 'h2', hora: '2026-12-01T11:00:00Z' });
  const remoto = base();
  remoto.gastos.push(gasto('x3', 3000, '2026-12-01T10:30:00Z'));
  remoto.historial.push({ id: 'h3', hora: '2026-12-01T10:30:00Z' });

  const r = fusiona(local, remoto);
  assert.deepEqual(r.gastos.map((x) => x.id), ['x1', 'x3', 'x2']);
  assert.deepEqual(r.historial.map((h) => h.id), ['h1', 'h3', 'h2']);
  assert.equal(r.gastos.reduce((a, x) => a + x.importe, 0), 6000);
});

test('fusión: si los dos cambian el mismo gasto, gana el cambio más reciente', () => {
  const local = { ...base(), yo: 'b' };
  local.gastos[0] = gasto('x1', 1500, '2026-12-01T10:00:00Z', '2026-12-01T12:00:00Z');
  const remoto = base();
  remoto.gastos[0] = gasto('x1', 900, '2026-12-01T10:00:00Z', '2026-12-01T13:00:00Z');
  assert.equal(fusiona(local, remoto).gastos[0].importe, 900);
  assert.equal(fusiona({ ...remoto, yo: 'a' }, local).gastos[0].importe, 900);
});

test('fusión: nombre y código son los del servidor; mi persona, como la tengo yo', () => {
  const local = { ...base(), yo: 'b', nombre: 'Viejo', codigo: 'VIEJO1' };
  local.miembros[1] = { id: 'b', nombre: 'Luis', avatar: '🦊' };
  local.miembros.push({ id: 'c', nombre: 'Marta', avatar: null });
  const remoto = base();
  remoto.miembros[0] = { id: 'a', nombre: 'Ana', avatar: '🐙' };

  const r = fusiona(local, remoto);
  assert.equal(r.nombre, 'Lisboa');
  assert.equal(r.codigo, 'ABC123');
  assert.deepEqual(r.miembros.map((m) => [m.id, m.avatar]), [['a', '🐙'], ['b', '🦊'], ['c', null]]);
  assert.equal('yo' in r, false);
});

test('fusión: los pagos marcados de los dos lados se suman sin repetirse', () => {
  const local = { ...base(), yo: 'b', pagados: ['a>b:500', 'b>a:100'] };
  const remoto = { ...base(), pagados: ['a>b:500', 'c>a:200'] };
  assert.deepEqual(fusiona(local, remoto).pagados.sort(), ['a>b:500', 'b>a:100', 'c>a:200']);
});

test('fusión: el nombre y el icono cambiados aquí y sin subir ganan a los del servidor', () => {
  const local = { ...base(), yo: 'b', nombre: 'Lisboa 2027', icono: '✈️' };
  local.historial.push({ id: 'h2', tipo: 'nombre', hora: '2026-12-02T10:00:00Z' }, { id: 'h3', tipo: 'icono', hora: '2026-12-02T10:00:01Z' });
  const remoto = base();
  remoto.gastos.push(gasto('x3', 3000, '2026-12-02T09:00:00Z'));

  const r = fusiona(local, remoto);
  assert.equal(r.nombre, 'Lisboa 2027');
  assert.equal(r.icono, '✈️');
  assert.equal(r.gastos.length, 2);
});

test('fusión: si el último cambio de nombre o icono ya está en el servidor, vale el del servidor', () => {
  const local = { ...base(), yo: 'b', nombre: 'Lisboa', icono: '🏠' };
  const remoto = { ...base(), nombre: 'Oporto' };
  remoto.historial.push({ id: 'h2', tipo: 'nombre', hora: '2026-12-02T10:00:00Z' }, { id: 'h3', tipo: 'icono', hora: '2026-12-02T10:00:01Z' });

  const r = fusiona(local, remoto);
  assert.equal(r.nombre, 'Oporto');
  assert.equal('icono' in r, false, 'en el servidor se quitó el icono');
});

test('fusión: quitar el icono aquí gana al que sigue puesto en el servidor', () => {
  const local = { ...base(), yo: 'b' };
  local.historial.push({ id: 'h2', tipo: 'icono', hora: '2026-12-02T10:00:00Z' });
  const remoto = { ...base(), icono: '🏠' };

  const r = fusiona(local, remoto);
  assert.equal('icono' in r, false);
  assert.equal(r.nombre, 'Lisboa');
});
