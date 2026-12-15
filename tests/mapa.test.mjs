import test from 'node:test';
import assert from 'node:assert/strict';
import { porPais, lugarLimpio, mismoLugar, recuerdoLimpio } from '../src/domain/mapa.js';
import { fusiona } from '../src/domain/fusion.js';

test('suma lo gastado por país, de más a menos, y cuenta las ciudades una vez', () => {
  const r = porPais([
    { id: 'a', pais: 'ES', ciudad: 'Vigo', mio: 24910 },
    { id: 'b', pais: 'IN', ciudad: 'Delhi', mio: 43210 },
    { id: 'c', pais: 'ES', ciudad: 'Madrid', mio: 116000 },
    { id: 'd', pais: 'ES', ciudad: 'madrid', mio: 100 },
    { id: 'e', pais: 'PT', mio: 0 },
    { id: 'f', mio: 2600 },
  ]);
  assert.equal(r.total, 184220);
  assert.deepEqual(r.paises.map((p) => [p.iso, p.gastado]), [['ES', 141010], ['IN', 43210], ['PT', 0]]);
  assert.deepEqual(r.paises[0].ciudades, ['Vigo', 'Madrid']);
  assert.deepEqual(r.paises[0].grupos, ['a', 'c', 'd']);
  assert.equal(r.ciudades, 3);
  assert.deepEqual(r.sinLugar, ['f']);
});

test('sin grupos con lugar no hay nada en el mapa', () => {
  assert.deepEqual(porPais([{ id: 'x', mio: 500 }]), { total: 0, paises: [], ciudades: 0, sinLugar: ['x'] });
});

test('un lugar se guarda limpio y sin país no hay lugar', () => {
  assert.deepEqual(lugarLimpio({ pais: 'pt', ciudad: '  Lisboa ' }), { pais: 'PT', ciudad: 'Lisboa' });
  assert.deepEqual(lugarLimpio({ pais: 'IN', ciudad: '' }), { pais: 'IN' });
  assert.equal(lugarLimpio({ pais: '', ciudad: 'Lisboa' }), null);
  assert.equal(lugarLimpio(null), null);
  assert.ok(mismoLugar({ pais: 'PT' }, { pais: 'PT' }));
  assert.ok(!mismoLugar({ pais: 'PT', ciudad: 'Lisboa' }, { pais: 'PT' }));
  assert.ok(mismoLugar(null, undefined));
});

const base = () => ({ id: 'g', codigo: 'c', nombre: 'Viaje', miembros: [{ id: 'yo', nombre: 'Luis' }], gastos: [], historial: [{ id: 'h0', tipo: 'grupo', hora: '2026-12-01T10:00:00.000Z' }], pagados: [] });

test('al fusionar, el lugar que acabo de poner aquí gana al de la base de datos', () => {
  const remoto = { ...base(), lugar: { pais: 'PT' } };
  const local = { ...base(), yo: 'yo', lugar: { pais: 'IT', ciudad: 'Roma' } };
  local.historial.push({ id: 'h1', tipo: 'lugar', hora: '2026-12-02T10:00:00.000Z' });
  assert.deepEqual(fusiona(local, remoto).lugar, { pais: 'IT', ciudad: 'Roma' });
});

test('al fusionar, si no lo he tocado, vale el lugar de la base de datos (o su falta)', () => {
  const local = { ...base(), yo: 'yo' };
  assert.deepEqual(fusiona(local, { ...base(), lugar: { pais: 'PT' } }).lugar, { pais: 'PT' });
  assert.equal('lugar' in fusiona({ ...local, lugar: { pais: 'IT' } }, base()), false);
});

test('al fusionar, quitar el lugar aquí también gana', () => {
  const local = { ...base(), yo: 'yo' };
  local.historial.push({ id: 'h1', tipo: 'lugar', hora: '2026-12-02T10:00:00.000Z' });
  assert.equal('lugar' in fusiona(local, { ...base(), lugar: { pais: 'PT' } }), false);
});

test('recuerdoLimpio: deja solo lo que hace falta para el mapa', () => {
  assert.deepEqual(recuerdoLimpio('g1', { nombre: ' Lisboa ', icono: '✈️', pais: 'pt', ciudad: ' Lisboa ', mio: 4510, otra: 'x' }), { id: 'g1', nombre: 'Lisboa', pais: 'PT', ciudad: 'Lisboa', mio: 4510, icono: '✈️' });
  assert.deepEqual(recuerdoLimpio('g2', { nombre: 'Sin ciudad', pais: 'ES', mio: 0 }), { id: 'g2', nombre: 'Sin ciudad', pais: 'ES', mio: 0 });
});

test('recuerdoLimpio: rechaza lo que no vale', () => {
  assert.equal(recuerdoLimpio('g', { nombre: 'X', mio: 1 }), null); // sin país
  assert.equal(recuerdoLimpio('g', { nombre: '  ', pais: 'ES', mio: 1 }), null); // sin nombre
  assert.equal(recuerdoLimpio('g', { nombre: 'X', pais: 'ES', mio: 1.5 }), null); // dinero en céntimos enteros
  assert.equal(recuerdoLimpio('g', { nombre: 'X', pais: 'ES', mio: -3 }), null);
  assert.equal(recuerdoLimpio('', { nombre: 'X', pais: 'ES', mio: 1 }), null);
  assert.equal(recuerdoLimpio('g', null), null);
  assert.equal(recuerdoLimpio('g', { nombre: 'X', pais: 'ES', mio: 1, icono: 'x'.repeat(40) }).icono, undefined);
});

test('porPais: un recuerdo suma como un grupo más', () => {
  const r = porPais([{ id: 'a', pais: 'PT', ciudad: 'Lisboa', mio: 1000 }, { id: 'r:b', pais: 'PT', ciudad: 'Oporto', mio: 500 }]);
  assert.equal(r.total, 1500);
  assert.equal(r.ciudades, 2);
  assert.deepEqual(r.paises[0].grupos, ['a', 'r:b']);
});
