import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  claveTricount, deTricount, deSplitwise, leeCsv, saldosBorrador, resumen, buscaFijos, raizConcepto, proporcional, aCentimos, nombreDeFichero,
} from '../src/domain/importa.js';

const dato = (f) => readFileSync(new URL(`./datos/${f}`, import.meta.url), 'utf8');
const sumaPartes = (x) => Object.values(x.partes).reduce((a, c) => a + c, 0);

test('claveTricount saca la clave de los enlaces y de la clave sola', () => {
  assert.equal(claveTricount('https://tricount.com/tAbCdEfGhIjK'), 'tAbCdEfGhIjK');
  assert.equal(claveTricount('tricount.com/es/tAbCdEfGhIjK'), 'tAbCdEfGhIjK');
  assert.equal(claveTricount('https://tricount.com/?key=tXyZ123456'), 'tXyZ123456');
  assert.equal(claveTricount(' tAbCdEfGhIjK '), 'tAbCdEfGhIjK');
  assert.equal(claveTricount('https://evil.com/tAbCdEfGhIjK'), null);
  assert.equal(claveTricount('hola que tal'), null);
});

test('aCentimos y proporcional no pierden céntimos', () => {
  assert.equal(aCentimos('-12.50'), 1250);
  assert.equal(aCentimos('12,5'), 1250);
  assert.equal(aCentimos('1,234.56'), 123456);
  assert.deepEqual(proporcional(100, [1, 1, 1]), [34, 33, 33]);
  assert.equal(proporcional(1001, [3, 5, 7]).reduce((a, c) => a + c, 0), 1001);
});

test('Tricount: personas, gastos, pagos, ingresos, moneda original y borrados', () => {
  const b = deTricount(JSON.parse(dato('tricount-ejemplo.json')));
  assert.equal(b.nombre, 'Piso Lavapiés');
  assert.equal(b.moneda, 'EUR');
  assert.deepEqual(b.personas, ['Ana', 'Bruno', 'Carla']);
  assert.ok(!b.gastos.some((x) => x.concepto === 'Borrado'));
  for (const x of b.gastos) assert.equal(sumaPartes(x), x.importe, x.concepto);
  const taxi = b.gastos.find((x) => x.concepto === 'Taxi aeropuerto');
  assert.equal(taxi.original.moneda, 'USD');
  assert.equal(taxi.original.importe, 4950);
  assert.equal(taxi.categoria, 'taxi');
  const pago = b.gastos.find((x) => x.tipo === 'pago');
  assert.deepEqual([pago.pagador, pago.partes], ['Ana', { Carla: 4000 }]);
  assert.equal(b.gastos.filter((x) => x.concepto.endsWith('(ingreso)')).length, 2);
});

test('Tricount: los saldos quedan como en Tricount', () => {
  const json = JSON.parse(dato('tricount-ejemplo.json'));
  // Saldo en Tricount: lo que paga cada uno menos su parte; en un ingreso, al revés.
  const esperado = { Ana: 0, Bruno: 0, Carla: 0 };
  for (const { RegistryEntry: e } of json.Response[0].Registry.all_registry_entry) {
    if (e.status === 'DELETED') continue;
    const s = e.type_transaction === 'INCOME' ? -1 : 1;
    esperado[e.membership_owned.RegistryMembershipNonUser.alias.display_name] += s * aCentimos(e.amount.value);
    for (const a of e.allocations) esperado[a.membership.RegistryMembershipNonUser.alias.display_name] -= s * aCentimos(a.amount.value);
  }
  assert.deepEqual(saldosBorrador(deTricount(json)), esperado);
});

test('Tricount: un JSON que no es de Tricount da error', () => {
  assert.throws(() => deTricount({ hola: 1 }), /no-es-tricount/);
});

test('leeCsv: comillas, comas dentro y líneas vacías', () => {
  assert.deepEqual(leeCsv('a,b\n"x, y","di ""hola"""\n\n'), [['a', 'b'], ['x, y', 'di "hola"']]);
  assert.deepEqual(leeCsv('\uFEFFa;b\n1,5;2'), [['a', 'b'], ['1,5', '2']]);
});

test('Splitwise: un pagador, varios pagadores, pagos y filas que no se traen', () => {
  const b = deSplitwise(dato('splitwise-ejemplo.csv'), 'Piso');
  assert.deepEqual(b.personas, ['Ana García', 'Bruno', 'Carla']);
  assert.equal(b.moneda, 'EUR');
  const netflix = b.gastos.filter((x) => x.concepto === 'Netflix');
  assert.equal(netflix.length, 3);
  assert.deepEqual([netflix[0].pagador, netflix[0].importe, netflix[0].partes], ['Ana García', 1799, { Bruno: 600, Carla: 599, 'Ana García': 600 }]);
  const cena = b.gastos.find((x) => x.concepto === 'Cena, con vino');
  assert.equal(cena.categoria, 'rest');
  assert.equal(b.gastos.filter((x) => x.concepto === 'Gasolina').length, 2); // pagaron dos
  const pago = b.gastos.find((x) => x.tipo === 'pago');
  assert.deepEqual([pago.pagador, pago.partes], ['Bruno', { 'Ana García': 2500 }]);
  assert.equal(b.avisos.length, 2); // la fila en dólares y la que no cambia nada
  for (const x of b.gastos) assert.equal(sumaPartes(x), x.importe, x.concepto);
});

test('Splitwise: los saldos quedan como en Splitwise', () => {
  const filas = leeCsv(dato('splitwise-ejemplo.csv'));
  const esperado = { 'Ana García': 0, Bruno: 0, Carla: 0 };
  const nombres = Object.keys(esperado);
  for (const f of filas.slice(1)) {
    if (!/^\d{4}-/.test(f[0]) || f[4] !== 'EUR') continue;
    nombres.forEach((n, i) => (esperado[n] += Math.round(Number(f[5 + i]) * 100)));
  }
  assert.deepEqual(saldosBorrador(deSplitwise(dato('splitwise-ejemplo.csv'))), esperado);
});

test('Splitwise: un CSV que no es de Splitwise da error', () => {
  assert.throws(() => deSplitwise('a,b\n1,2'), /no-es-splitwise/);
});

test('resumen y nombre del fichero', () => {
  const r = resumen(deSplitwise(dato('splitwise-ejemplo.csv')));
  assert.equal(r.pagos, 1);
  assert.equal(r.desde, '2026-01-03');
  assert.equal(nombreDeFichero('viaje-a-roma_2026-03-01_export.csv'), 'Viaje a roma');
});

test('raizConcepto quita meses, años y números', () => {
  assert.equal(raizConcepto('Alquiler Marzo 2026'), 'alquiler');
  assert.equal(raizConcepto('Luz - abril'), 'luz');
});

test('buscaFijos: alquiler mensual fijo, luz variable y nada en gastos sueltos', () => {
  const fijos = buscaFijos(deTricount(JSON.parse(dato('tricount-ejemplo.json'))));
  const alquiler = fijos.find((f) => f.concepto === 'Alquiler');
  assert.ok(alquiler, JSON.stringify(fijos));
  assert.deepEqual([alquiler.veces, alquiler.unidad, alquiler.dia, alquiler.importe, alquiler.variable, alquiler.pagador], [4, 'm', 1, 90000, false, 'Ana']);
  const luz = fijos.find((f) => f.concepto === 'Luz');
  assert.equal(luz.variable, true);
  assert.equal(luz.pagador, 'Bruno');
  assert.ok(!fijos.some((f) => /cena|taxi/i.test(f.concepto)));
  const sw = buscaFijos(deSplitwise(dato('splitwise-ejemplo.csv')));
  assert.deepEqual(sw.map((f) => [f.concepto, f.dia, f.variable]), [['Netflix', 3, false]]);
});

test('buscaFijos: semanal', () => {
  const g = (fecha) => ({ tipo: 'gasto', concepto: 'Limpieza', fecha, importe: 3000, pagador: 'A', partes: { A: 1500, B: 1500 }, categoria: 'otros' });
  const f = buscaFijos({ personas: ['A', 'B'], gastos: ['2026-03-02', '2026-03-09', '2026-03-16', '2026-03-23'].map(g) });
  assert.deepEqual([f[0].unidad, f[0].dia], ['s', 1]); // los lunes
});
