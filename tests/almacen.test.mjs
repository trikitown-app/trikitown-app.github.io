// Pruebas del almacén de datos, las categorías por reglas y las fechas. Ejecutar con: node --test web/tests
import test from 'node:test';
import assert from 'node:assert/strict';

// Un localStorage de mentira antes de cargar el almacén.
const caja = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, String(v)), removeItem: (k) => caja.delete(k) },
});

const A = await import('../src/lib/almacen.js');
const { categoriaPorReglas, CATS } = await import('../src/lib/categorias.js');
const { diaLargo, diaCorto, rango, momento, hoy } = await import('../src/lib/fechas.js');

const suma = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test('grupo nuevo: quien lo crea es miembro, creador y autor de la primera entrada', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla', 'Nacho'] });
  const g = A.grupo(gid);
  assert.equal(g.miembros.length, 3);
  assert.equal(g.yo, g.creador);
  assert.equal(A.quien(g, g.yo), 'Tú');
  assert.match(g.codigo, /^[A-Z2-9]{12}$/);
  assert.deepEqual(g.historial.map((h) => h.tipo), ['grupo']);
  assert.equal(A.porCodigo(g.codigo).id, gid);
  assert.ok(JSON.parse(caja.get('trikitown-v1')).grupos.length === 1, 'se guarda en el dispositivo');
});

test('gasto: alta, edición con valor anterior y nuevo, borrado lógico y restauración', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'] });
  const g = A.grupo(gid);
  const ids = g.miembros.map((m) => m.id);
  const x = A.guardaGasto(gid, { concepto: 'Cena', importe: 3001, pagador: ids[0], participantes: ids, categoria: 'ia' });
  assert.equal(x.fecha, hoy());
  assert.equal(A.catDe(x), 'rest');
  let k = A.cuentas(g);
  assert.deepEqual([k.saldo[ids[0]], k.saldo[ids[1]]], [1500, -1500]);
  assert.equal(suma(k.saldo), 0);

  A.guardaGasto(gid, { concepto: 'Cena', importe: 4000, pagador: ids[0], participantes: ids, categoria: 'noche' }, x.id);
  assert.equal(g.gastos.length, 1);
  assert.equal(x.editado, true);
  assert.equal(A.catDe(x), 'noche', 'la categoría elegida a mano se respeta');
  const edicion = g.historial.at(-1);
  assert.deepEqual([edicion.tipo, edicion.antes, edicion.despues], ['edicion', 3001, 4000]);

  A.eliminaGasto(gid, x.id);
  assert.equal(g.gastos.length, 1, 'el gasto eliminado se conserva');
  assert.equal(A.cuentas(g).total, 0);
  A.restauraGasto(gid, x.id);
  assert.equal(A.cuentas(g).total, 4000);
  assert.deepEqual(g.historial.map((h) => h.tipo), ['grupo', 'alta', 'edicion', 'borrado', 'restauracion']);
  assert.ok(g.historial.every((h) => h.autor === g.yo && h.hora));
});

test('categoría automática: los conceptos del primer grupo real ya no caen en Otros', () => {
  const casos = {
    sup: ['Pollos', 'Compra Merca', 'Tarta', 'Pulpo', 'Super', 'Carne', 'Limas', 'Embutidos', 'Compras extra', 'Hielos', 'Pan', 'Aguacates'],
    rest: ['Chino', 'Cena', 'Uber Eats', 'Cafetería', 'Paella'],
    taxi: ['Voltio', 'Uber', 'Uber ida disco 1', 'Taxi Dani', 'Alquiler coche', 'Gasolina'],
    noche: ['Copa', 'Cañas', 'Botellón'],
    aloj: ['Alquiler apartamento', 'Hotel'],
    visit: ['Entradas museo', 'Parque acuático'],
    otros: ['Otro', 'Cuenta pendiente', 'Canarias', 'Carnet', 'Pantalones', 'Clímax', 'Regalo Ana', 'Farmacia'],
  };
  for (const [cat, conceptos] of Object.entries(casos)) for (const c of conceptos) assert.equal(categoriaPorReglas(c), cat, c);
});

test('categoría automática: se calcula del concepto al mostrar, así que un gasto antiguo mejora solo', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Cena', yo: 'Luis', otros: ['Ana'] });
  const ids = A.grupo(gid).miembros.map((m) => m.id);
  const x = A.guardaGasto(gid, { concepto: 'Embutidos', importe: 1200, pagador: ids[0], participantes: ids, categoria: 'ia' });
  x.catIA = 'otros'; // como lo guardó una versión anterior
  assert.equal(A.catDe(x), 'sup');
  const mano = A.guardaGasto(gid, { concepto: 'Carne', importe: 900, pagador: ids[0], participantes: ids, categoria: 'noche' });
  assert.equal(A.catDe(mano), 'noche', 'la elegida a mano no se toca');
});

test('pagos: marcar añade una deuda saldada que cambia el saldo, y un gasto nuevo no la borra', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const antes = A.cuentas(g);
  assert.equal(antes.pagos.filter((p) => p.hecho).length, 1, 'el ejemplo trae un pago ya hecho');
  assert.equal(antes.saldadas.length, 1);
  assert.equal(antes.vivos.length, 36);
  const p = antes.pagos.find((x) => !x.hecho);
  assert.equal(A.alternaPago(gid, p.clave), true);
  const tras = A.cuentas(g);
  assert.equal(tras.saldo[p.de], antes.saldo[p.de] + p.importe);
  assert.equal(tras.saldo[p.a], antes.saldo[p.a] - p.importe);
  assert.deepEqual([tras.total, tras.vivos.length, tras.saldadas.length], [antes.total, 36, 2]);
  assert.ok(!tras.pagos.some((x) => !x.hecho && x.clave === p.clave), 'ya no está pendiente');
  // Un gasto nuevo recalcula los pendientes pero los pagos hechos siguen hechos.
  A.guardaGasto(gid, { concepto: 'Peaje', importe: 700, pagador: 'tu', participantes: ['tu', 'ana'], categoria: 'ia' });
  assert.equal(A.cuentas(g).pagos.filter((x) => x.hecho).length, 2);
  // Desmarcar quita la deuda (borrado lógico) y el saldo vuelve.
  const hecho = A.cuentas(g).pagos.find((x) => x.hecho && x.de === p.de && x.a === p.a && x.importe === p.importe);
  assert.equal(A.alternaPago(gid, hecho.clave), false);
  assert.equal(A.cuentas(g).saldadas.length, 1);
  assert.equal(g.gastos.find((x) => x.id === hecho.gasto).eliminado, true);
  // Saldadas todas, todos a cero.
  for (let n = 0; n < 20 && A.cuentas(g).pagos.some((x) => !x.hecho); n++) A.alternaPago(gid, A.cuentas(g).pagos.find((x) => !x.hecho).clave);
  assert.ok(Object.values(A.cuentas(g).saldo).every((v) => v === 0));
  assert.equal(g.pagados.length, 0);
});

test('editar deja el gasto en revisión con el gasto de antes; aprobar lo deja así y no lo aprueba quien editó', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const x = g.gastos.find((y) => !y.revision && !y.eliminado && !y.fijos);
  const antes = { concepto: x.concepto, importe: x.importe, pagador: x.pagador, participantes: [...x.participantes], fijos: x.fijos ?? null, categoria: x.categoria };
  A.guardaGasto(gid, { ...antes });
  A.guardaGasto(gid, { ...antes }, x.id);
  assert.equal(x.revision, null, 'guardar sin cambios no es una edición');
  A.guardaGasto(gid, { ...antes, importe: antes.importe + 500 }, x.id);
  assert.deepEqual(x.revision, { tipo: 'edicion', autor: 'tu', antes });
  assert.equal(A.cuentas(g).vivos.find((y) => y.id === x.id).importe, antes.importe + 500, 'cuenta ya con el importe nuevo');
  A.guardaGasto(gid, { ...antes, importe: antes.importe + 900 }, x.id);
  assert.deepEqual(x.revision.antes, antes, 'al volver a editar se compara con el de antes de la primera edición');
  assert.equal(A.apruebaEdicion(gid, x.id), false, 'quien editó no la aprueba');
  g.yo = 'ana';
  assert.equal(A.apruebaEdicion(gid, x.id), true);
  assert.equal(x.revision, null);
  assert.equal(x.importe, antes.importe + 900);
  assert.equal(g.historial.at(-1).tipo, 'edicion-aprobada');
});

test('volver a como estaba recupera el gasto de antes; si la edición lo deja igual, no hay revisión', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const x = g.gastos.find((y) => y.concepto === 'Almuerzo en el palacio');
  assert.equal(x.revision.autor, 'marcos');
  const antes = x.revision.antes;
  assert.equal(A.deshaceEdicion(gid, x.id), true);
  assert.deepEqual([x.importe, x.participantes, x.revision], [antes.importe, antes.participantes, null]);
  const h = g.historial.at(-1);
  assert.deepEqual([h.tipo, h.antes, h.despues, h.vuelta], ['edicion', 9600, antes.importe, true]);
  assert.equal(suma(A.cuentas(g).saldo), 0);

  const copas = g.gastos.find((y) => y.concepto === 'Cervezas en la azotea');
  A.guardaGasto(gid, { ...copas.revision.antes }, copas.id); // la dejo como estaba
  assert.equal(copas.revision, null);
});

test('un grupo de una persona no pone nada en revisión; las peticiones antiguas se siguen resolviendo', () => {
  A.borraTodo();
  const solo = A.creaGrupo({ nombre: 'Solo', yo: 'Luis', otros: [] });
  const g1 = A.grupo(solo);
  const x = A.guardaGasto(solo, { concepto: 'Pan', importe: 300, pagador: g1.yo, participantes: [g1.yo], categoria: 'ia' });
  A.guardaGasto(solo, { concepto: 'Pan', importe: 400, pagador: g1.yo, participantes: [g1.yo], categoria: 'ia' }, x.id);
  assert.equal(x.revision, null);

  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const y = g.gastos.find((z) => !z.revision && !z.eliminado && z.participantes.includes('lucia') && z.participantes.length > 1);
  y.revision = { autor: 'ana', mensaje: 'Lucía no vino', quitar: 'lucia', importe: null };
  assert.equal(A.aceptaCambio(gid, y.id), true);
  assert.equal(y.participantes.includes('lucia'), false);
  assert.equal(y.revision, null);
  y.revision = { autor: 'ana', mensaje: 'Mirad el ticket', quitar: null, importe: null };
  A.cierraRevision(gid, y.id);
  assert.equal(y.revision, null);
});

test('pagos: marcar y desmarcar quedan en el historial con quién paga a quién', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const p = A.cuentas(g).pagos.find((x) => !x.hecho);
  assert.equal(A.alternaPago(gid, p.clave), true);
  assert.deepEqual([g.historial.at(-1).tipo, g.historial.at(-1).despues, g.historial.at(-1).pago], ['pago', p.importe, { de: p.de, a: p.a }]);
  assert.equal(A.alternaPago(gid, A.cuentas(g).pagos.findLast((x) => x.hecho).clave), false);
  assert.equal(g.historial.at(-1).tipo, 'pago-quitado');
  assert.equal(A.alternaPago(gid, 'no>existe:1'), false);
});

test('entrar por enlace: elegir un nombre de la lista o añadirse; el nombre repetido se avisa', () => {
  A.borraTodo();
  const gid = A.cargaDemo({ invitado: true });
  const g = A.grupo(gid);
  assert.equal(g.yo, null);
  assert.deepEqual(A.unirse(gid, { nombre: ' ana ' }), { error: 'repetido' });
  const { id } = A.unirse(gid, { nombre: 'Sergio' });
  assert.equal(g.miembros.length, 7);
  assert.equal(g.yo, id);
  assert.equal(g.historial.at(-1).tipo, 'miembro');
  A.unirse(gid, { id: 'ana' });
  assert.equal(g.yo, 'ana');
});

test('deshacer: se vuelve al estado anterior exacto', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const foto = A.instantanea();
  A.eliminaGasto(gid, A.grupo(gid).gastos[0].id);
  assert.notEqual(A.instantanea(), foto);
  A.restaura(foto);
  assert.equal(A.instantanea(), foto);
});

test('solo el creador cambia el enlace', () => {
  A.borraTodo();
  const gid = A.cargaDemo();
  const g = A.grupo(gid);
  const viejo = g.codigo;
  assert.equal(A.regeneraEnlace(gid), true);
  assert.notEqual(g.codigo, viejo);
  A.unirse(gid, { id: 'ana' });
  assert.equal(A.regeneraEnlace(gid), false);
});

test('categorías por palabras clave, con y sin tildes; lo que no encaja va a Otros', () => {
  assert.equal(categoriaPorReglas('Apartamento Alfama, 4 noches'), 'aloj');
  assert.equal(categoriaPorReglas('Cena marisquería'), 'rest');
  assert.equal(categoriaPorReglas('Café y pasteles'), 'sup');
  assert.equal(categoriaPorReglas('Tranvía 28, billetes'), 'taxi');
  assert.equal(categoriaPorReglas('Entradas Palacio da Pena'), 'visit');
  assert.equal(categoriaPorReglas('Copas'), 'noche');
  assert.equal(categoriaPorReglas('Farmacia'), 'otros');
  assert.equal(categoriaPorReglas(''), 'otros');
  assert.ok(Object.keys(CATS).length <= 8, 'como mucho 7 categorías más Otros');
});

test('fechas en español', () => {
  assert.equal(diaLargo('2026-11-12'), 'Jueves 12 nov');
  assert.equal(diaCorto('2026-11-14'), 'Sáb 14');
  assert.equal(rango('2026-11-12', '2026-11-16'), '12 - 16 nov');
  assert.equal(rango('2026-11-30', '2026-12-02'), '30 nov - 2 dic');
  assert.equal(rango('2026-11-12', '2026-11-12'), '12 nov');
  assert.equal(momento('2026-11-16T09:12:00', new Date('2026-11-20T10:00:00').getTime()), 'Lun 16 nov · 09:12');
  assert.equal(momento(new Date().toISOString()), 'Ahora mismo');
});

test('foto del ticket: añadirla pone el gasto en revisión y quitarla lo devuelve a como era', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'] });
  const g = A.grupo(gid);
  const ids = g.miembros.map((m) => m.id);
  const datos = { concepto: 'Súper', importe: 2000, pagador: ids[0], participantes: ids, categoria: 'ia' };
  const x = A.guardaGasto(gid, { ...datos, ticket: null });
  assert.ok(!('ticket' in x), 'sin foto no se guarda el campo');
  const ruta = `${gid}/00000001-aaaa-4aaa-8aaa-aaaaaaaaaaaa.jpg`;
  A.guardaGasto(gid, { ...datos, ticket: ruta }, x.id);
  assert.equal(x.ticket, ruta);
  assert.equal(x.revision?.tipo, 'edicion');
  assert.ok(!('ticket' in x.revision.antes));
  A.guardaGasto(gid, { ...datos, ticket: null }, x.id);
  assert.ok(!('ticket' in x));
  assert.equal(x.revision, null, 'vuelve a ser como era');
});

test('nombre e icono del grupo: solo quien lo creó; cada cambio queda en el historial con el valor nuevo', () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'], icono: '🏠' });
  const g = A.grupo(gid);
  assert.equal(g.icono, '🏠');
  assert.ok(A.soyCreador(g));

  assert.equal(A.renombra(gid, { nombre: '  Piso de Lavapiés ', icono: '🏠' }), true);
  assert.equal(g.nombre, 'Piso de Lavapiés');
  assert.deepEqual(g.historial.map((h) => h.tipo), ['grupo', 'nombre']);
  assert.equal(g.historial.at(-1).nota, 'Piso de Lavapiés');

  assert.equal(A.renombra(gid, { nombre: 'Piso de Lavapiés', icono: '' }), true, 'quitar el icono vuelve a la inicial');
  assert.equal('icono' in g, false);
  assert.equal(g.historial.at(-1).tipo, 'icono');
  assert.equal(g.historial.at(-1).nota, null);

  assert.equal(A.renombra(gid, { nombre: 'Piso de Lavapiés' }), false, 'sin cambios no anota nada');
  assert.equal(A.renombra(gid, { nombre: '   ', icono: '🍕' }), false, 'el nombre no puede quedar vacío');
  assert.equal(g.historial.length, 3);

  g.yo = g.miembros[1].id; // otra persona del grupo
  assert.equal(A.soyCreador(g), false);
  assert.equal(A.renombra(gid, { nombre: 'Otro' }), false);
  assert.equal(g.nombre, 'Piso de Lavapiés');
});

test('eliminar o salir de un grupo: solo archivado; eliminar, solo quien lo creó', async () => {
  A.borraTodo();
  const gid = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'] });
  const g = A.grupo(gid);
  assert.ok((await A.eliminaGrupo(gid)).error, 'sin archivar no se elimina');
  assert.ok(A.grupo(gid));

  A.archiva(gid, true);
  g.yo = g.miembros[1].id;
  assert.ok((await A.eliminaGrupo(gid)).error, 'quien no lo creó no lo elimina');
  assert.ok(A.grupo(gid));
  assert.deepEqual(await A.saleGrupo(gid), {}, 'pero sí puede salir');
  assert.equal(A.grupo(gid), null);
  assert.equal(A.ajuste('archivados')[gid], undefined, 'no queda la marca de archivado');

  const otro = A.creaGrupo({ nombre: 'Viaje', yo: 'Luis', otros: [] });
  A.archiva(otro, true);
  assert.deepEqual(await A.eliminaGrupo(otro), {});
  assert.equal(A.grupos().length, 0);
  assert.equal(JSON.parse(caja.get('trikitown-v1')).grupos.length, 0, 'tampoco queda guardado en el dispositivo');

  const demo = A.cargaDemo();
  A.archiva(demo, true);
  assert.ok((await A.eliminaGrupo(demo)).error, 'el ejemplo se quita con su propio botón');
});

test('importar: el Triki sale con los saldos de la app de origen, quien importa es «yo» y los fijos siguen desde hoy', async () => {
  const { readFileSync } = await import('node:fs');
  const I = await import('../src/domain/importa.js');
  const b = I.deTricount(JSON.parse(readFileSync(new URL('./datos/tricount-ejemplo.json', import.meta.url), 'utf8')));
  A.borraTodo();
  const fijos = I.buscaFijos(b);
  const gid = A.importaGrupo(b, { yo: 'Bruno', fijos });
  const g = A.grupo(gid);
  assert.equal(g.nombre, 'Piso Lavapiés');
  assert.equal(A.quien(g, g.yo), 'Tú');
  assert.equal(g.miembros.find((m) => m.id === g.yo).nombre, 'Bruno');
  assert.equal(g.gastos.length, b.gastos.length);
  const k = A.cuentas(g);
  const esperado = I.saldosBorrador(b);
  for (const m of g.miembros) assert.equal(k.saldo[m.id], esperado[m.nombre], m.nombre);
  assert.equal(g.tipo, 'casa');
  assert.equal(g.repetidos.length, fijos.length);
  assert.ok(g.repetidos.every((r) => r.hasta >= hoy()));
  assert.equal(A.apuntaRepetidos(hoy()), 0, 'no se apuntan meses atrasados');
  assert.ok(g.gastos.some((x) => x.saldada));
  assert.deepEqual(g.historial.map((h) => [h.tipo, h.nota]), [['importado', 'Tricount']]);
  // Al guardarlo y volver a leerlo (limpieza) no se pierde nada.
  const sinFijos = A.grupo(A.importaGrupo(I.deSplitwise(readFileSync(new URL('./datos/splitwise-ejemplo.csv', import.meta.url), 'utf8')), { yo: 'Carla' }));
  assert.equal(sinFijos.tipo, undefined);
  // Casa elegido a mano, sin fijos: tipo Casa con la lista de repetidos vacía.
  const casa = A.grupo(A.importaGrupo(I.deSplitwise(readFileSync(new URL('./datos/splitwise-ejemplo.csv', import.meta.url), 'utf8')), { yo: 'Carla', tipo: 'casa' }));
  assert.equal(casa.tipo, 'casa');
  assert.deepEqual(casa.repetidos, []);
});
