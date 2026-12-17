// Gastos que se repiten (grupos «Casa o recurrente»): fechas, textos, limpieza, fusión y almacén. Ejecutar con: node --test tests
import test from 'node:test';
import assert from 'node:assert/strict';

const caja = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, String(v)), removeItem: (k) => caja.delete(k) },
});

const { fechasEntre, siguiente, textoRegla, textoCorto, cadaValido, reglaLimpia, fusionaRepetidos, diaPara } = await import('../src/domain/repetir.js');
const { limpiaGrupo, CATEGORIAS } = await import('../src/domain/limpieza.js');
const { fusiona } = await import('../src/domain/fusion.js');
const A = await import('../src/lib/almacen.js');
const { hoy } = await import('../src/lib/fechas.js');

const regla = (o) => ({ cada: 1, unidad: 'm', dia: 1, desde: '2026-12-17', ...o });

test('cada mes, el día 1: empieza el mes siguiente si ya ha pasado', () => {
  assert.deepEqual(fechasEntre(regla(), '2026-12-17', '2027-03-15'), ['2027-01-01', '2027-02-01', '2027-03-01']);
});

test('cada mes, el día 31: en los meses cortos, el último día', () => {
  assert.deepEqual(fechasEntre(regla({ dia: 31, desde: '2027-01-31' }), '2027-01-31', '2027-05-31'), ['2027-02-28', '2027-03-31', '2027-04-30', '2027-05-31']);
  assert.deepEqual(fechasEntre(regla({ dia: 0, desde: '2028-01-10' }), null, '2028-03-01'), ['2028-01-31', '2028-02-29']);
});

test('cada 2 meses, el día 12', () => {
  assert.deepEqual(fechasEntre(regla({ cada: 2, dia: 12, desde: '2026-12-12' }), '2026-12-12', '2027-07-01'), ['2027-02-12', '2027-04-12', '2027-06-12']);
});

test('cada 2 semanas, el lunes; cada 10 días', () => {
  // 17/12/2026 es jueves: el primer lunes es el 21.
  assert.deepEqual(fechasEntre(regla({ unidad: 's', cada: 2, dia: 1 }), '2026-12-17', '2027-01-20'), ['2026-12-21', '2027-01-04', '2027-01-18']);
  assert.deepEqual(fechasEntre(regla({ unidad: 'd', cada: 10, dia: 0 }), '2026-12-17', '2027-01-10'), ['2026-12-27', '2027-01-06']);
  assert.equal(siguiente(regla({ unidad: 's', dia: 4 }), '2026-12-17'), '2026-12-24');
});

test('textos de la regla', () => {
  assert.equal(textoRegla(regla()), 'Cada mes, el día 1');
  assert.equal(textoRegla(regla({ cada: 2, unidad: 's', dia: 1 })), 'Cada 2 semanas, el lunes');
  assert.equal(textoRegla(regla({ cada: 10, unidad: 'd', dia: 0 })), 'Cada 10 días');
  assert.equal(textoRegla(regla({ dia: 0 })), 'Cada mes, el último día');
  assert.equal(textoCorto(regla({ cada: 2, dia: 12 })), 'día 12 · cada 2 meses');
  assert.equal(diaPara('s', '2026-12-17'), 4);
});

test('límites: hasta 30 días, 4 semanas o 12 meses', () => {
  assert.ok(cadaValido(30, 'd', 0));
  assert.ok(!cadaValido(31, 'd', 0));
  assert.ok(cadaValido(4, 's', 7));
  assert.ok(!cadaValido(5, 's', 1));
  assert.ok(!cadaValido(1, 's', 0));
  assert.ok(cadaValido(12, 'm', 0));
  assert.ok(!cadaValido(13, 'm', 1));
});

test('limpieza: una regla rara se quita; una buena pasa', () => {
  const es = (x) => (['a', 'b'].includes(x) ? x : null);
  const buena = { id: 'r1', concepto: 'Alquiler', importe: 120000, variable: false, cada: 1, unidad: 'm', dia: 1, desde: '2026-12-01', hasta: '2026-12-01', pagador: 'a', participantes: ['a', 'b', 'z'], categoria: 'aloj' };
  const l = reglaLimpia(buena, es, CATEGORIAS);
  assert.deepEqual(l.participantes, ['a', 'b']);
  assert.equal(l.activa, true);
  assert.equal(reglaLimpia({ ...buena, unidad: 'x' }, es, CATEGORIAS), null);
  assert.equal(reglaLimpia({ ...buena, pagador: 'z' }, es, CATEGORIAS), null);
  assert.equal(reglaLimpia({ ...buena, id: '"><img>' }, es, CATEGORIAS), null);
  assert.equal(reglaLimpia({ ...buena, importe: 0 }, es, CATEGORIAS).variable, true);
});

test('fusión: gana el último cambio y lo apuntado no se repite', () => {
  const r = { id: 'r1', hasta: '2027-01-01', modificado: '2026-12-01T00:00:00Z', cada: 1 };
  const [f] = fusionaRepetidos([{ ...r, hasta: '2027-02-01' }], [{ ...r, cada: 2, modificado: '2026-12-02T00:00:00Z' }]);
  assert.equal(f.cada, 2);
  assert.equal(f.hasta, '2027-02-01');
});

test('almacén: un gasto fijo se apunta solo una vez aunque se abra dos veces, y los variables esperan', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'], tipo: 'casa' });
  const g = A.grupo(gid);
  assert.ok(A.esCasa(g));
  const ids = g.miembros.map((m) => m.id);
  const hoyEs = hoy();
  A.creaRepetido(gid, { concepto: 'Internet', importe: 3000, pagador: ids[0], participantes: ids, categoria: 'ia' }, { cada: 1, unidad: 'd', dia: 0, variable: false });
  A.creaRepetido(gid, { concepto: 'Luz', importe: 6000, pagador: ids[1], participantes: ids, categoria: 'ia' }, { cada: 1, unidad: 'd', dia: 0, variable: true });
  assert.equal(g.gastos.length, 2);
  const [internet, luz] = g.repetidos;
  assert.equal(g.gastos[0].id, `${internet.id}-${hoyEs}`);
  const dentro = (n) => { const f = new Date(); f.setDate(f.getDate() + n); return hoy(f); };
  assert.equal(A.apuntaRepetidos(dentro(3)), 3);
  assert.equal(A.apuntaRepetidos(dentro(3)), 0, 'no se repite');
  assert.equal(g.gastos.filter((x) => x.repite === internet.id).length, 4);
  assert.equal(A.pendienteDe(luz, dentro(3)), dentro(1), 'la luz pregunta por el primero que falta');
  A.apuntaPendiente(gid, luz.id, dentro(1), { concepto: 'Luz', importe: 7100, pagador: ids[1], participantes: ids, categoria: 'ia' });
  assert.equal(A.pendienteDe(luz, dentro(3)), dentro(2));
  A.quitaRepetido(gid, internet.id);
  assert.equal(A.apuntaRepetidos(dentro(9)), 0);
  assert.equal(A.repetidos(g).length, 1);
  // El grupo pasa la limpieza y la fusión con sus reglas.
  const l = limpiaGrupo(structuredClone({ ...g, yo: undefined }));
  assert.equal(l.tipo, 'casa');
  assert.equal(l.repetidos.length, 2);
  assert.ok(l.gastos.every((x) => !x.repite || typeof x.repite === 'string'));
  const f = fusiona({ ...structuredClone(g), yo: ids[0] }, { ...structuredClone(g), repetidos: [], tipo: undefined });
  assert.equal(f.tipo, 'casa');
  assert.equal(f.repetidos.length, 2);
});

test('un grupo de viaje no tiene fijos', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Lisboa', yo: 'Luis', otros: [] });
  const g = A.grupo(gid);
  assert.ok(!A.esCasa(g));
  assert.equal(g.repetidos, undefined);
  A.creaRepetido(gid, { concepto: 'Cena', importe: 3000, pagador: g.yo, participantes: [g.yo], categoria: 'ia' }, { cada: 1, unidad: 'm', dia: 1 });
  assert.equal(g.repetidos, undefined);
  assert.equal(g.gastos.length, 1);
});
