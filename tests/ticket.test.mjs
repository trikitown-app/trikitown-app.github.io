// Leer el ticket y repartirlo por líneas (SPEC 3.30). Los tickets son inventados, con las formas vistas en fotos reales.
import test from 'node:test';
import assert from 'node:assert/strict';
import { leeTicket, verificaTicket, cifrasDe, enFilas } from '../src/domain/ticket-lector.js';
import * as R from '../src/domain/ticket-reparto.js';

const ALTO = 20;
const LETRA = 10;
/** Un trozo de texto en (x, y), con el papel girado `g` radianes. */
function trozo(t, x, y, g = 0) {
  const p = (a, b) => [a * Math.cos(g) - b * Math.sin(g), a * Math.sin(g) + b * Math.cos(g)];
  const d = x + t.length * LETRA;
  return { t, tl: p(x, y), tr: p(d, y), bl: p(x, y + ALTO), br: p(d, y + ALTO) };
}
/** Filas de columnas separadas por «|», como las daría el lector: un trozo por columna, en cualquier orden. */
const COLUMNAS = [0, 60, 420, 560];
const ticket = (texto, g = 0) => texto.trim().split('\n').flatMap((f, i) => f.split('|').map((t, k) => trozo(t.trim(), COLUMNAS[k], i * 32, g)).filter((x) => x.t)).reverse();
const lineas = (r) => r.lineas.map((l) => `${l.uds} ${l.n} ${l.cent}`);

const BAR = `
|CASA RUFINO
|Calle Mayor 3
Uds|Descripción|Precio|Importe
4|CAÑA|2,20|8,80
1|AGUA 50CL||2,10
2|COPA RIBERA|3,60|7,20
1|ENTRECOT 300G||21,50
|TOTAL||39,60
|Base 10%|36,00|3,60
|VISA||39,60`;

test('lee un ticket de bar con unidades, precio e importe', () => {
  const r = leeTicket(ticket(BAR));
  assert.deepEqual(lineas(r), ['4 CAÑA 880', '1 AGUA 50CL 210', '2 COPA RIBERA 720', '1 ENTRECOT 300G 2150']);
  assert.equal(r.total, 3960);
  assert.deepEqual(verificaTicket(r), { bien: true, pegas: [], lineas: [[], [], [], []] });
});

test('el papel torcido se lee igual', () => {
  for (const g of [-0.08, -0.03, 0.03, 0.08]) assert.deepEqual(lineas(leeTicket(ticket(BAR, g))), lineas(leeTicket(ticket(BAR))), `girado ${g}`);
});

test('una foto tumbada o del revés se endereza sola', () => {
  for (const g of [1, 2, 3]) {
    const r = leeTicket(ticket(BAR, (g * Math.PI) / 2 + 0.02));
    assert.deepEqual(lineas(r), lineas(leeTicket(ticket(BAR))), `${g * 90} grados`);
    assert.equal(verificaTicket(r).bien, true);
  }
});

test('cada trozo acaba en su fila aunque lleguen desordenados', () => {
  const f = enFilas(ticket('a|b\nc|d')).map((x) => x.map((c) => c.t));
  assert.deepEqual(f, [['a', 'b'], ['c', 'd']]);
});

test('importes: miles, coma o punto, negativos, porcentajes y medidas', () => {
  const v = (t, dec) => cifrasDe(t, dec).map((c) => c.v);
  assert.deepEqual(v('12,50 1.234,56 3.40'), [1250, 123456, 340]);
  assert.deepEqual(v('-1,00'), [-100]);
  assert.deepEqual(v('2,50-'), [-250]);
  assert.deepEqual(v('10,00% 1,25l'), []);
  assert.deepEqual(v('12,000 x 24.500', 0), [12000, 24500]);
});

test('formas de escribir cantidades que fallaban en las fotos', () => {
  const r = leeTicket(ticket(`
|1 x Pizza||14,90
|Cerveza|2 x 4€50|9,00
|Tomates 0,968 kg|2,89 €/kg|2,80
|Agua con gas
|2 x 1,50||3,00
|x4 Bola de helado||8,00
|TOTAL||37,70`));
  assert.deepEqual(lineas(r), ['1 Pizza 1490', '2 Cerveza 900', '1 Tomates 280', '2 Agua con gas 300', '4 Bola de helado 800']);
  assert.equal(r.lineas[2].peso, true);
  assert.equal(r.total, 3770);
});

test('el descuento resta aunque pierda el signo', () => {
  const r = leeTicket(ticket('|MENU||15,00\n|CAFE||1,50\n|PROMO CAFE||1,50\n|TOTAL||15,00'));
  assert.deepEqual(r.lineas.map((l) => l.cent), [1500, 150, -150]);
  assert.equal(verificaTicket(r).bien, true);
});

test('cabecera italiana y «Total HT» no son artículos', () => {
  const it = leeTicket(ticket('|DESCRIZIONE|IVA|Prezzo(€)\n|2 x|3,59\n|Crema nocciola|10,00%|7,18\n|TOTALE COMPLESSIVO||7,18'));
  assert.deepEqual(lineas(it), ['2 Crema nocciola  10,00% 718']);
  const fr = leeTicket(ticket('|SANDWICH||6,80\n|Total HT|6,45|6,80\n|Total TTC||6,80'));
  assert.deepEqual(lineas(fr), ['1 SANDWICH 680']);
});

test('sin tic cuando algo no cuadra, y dice el qué', () => {
  const pegas = (t) => verificaTicket(leeTicket(ticket(t))).pegas;
  assert.deepEqual(pegas('|CAFE||1,50\n|TOTAL||2,50'), ['no-suma']);
  assert.deepEqual(pegas('|CAFE||1,50\n|TE||1,20'), ['sin-total']);
  assert.deepEqual(pegas('2|TARTA|6,20|18,40\n|TOTAL||18,40'), ['cuenta']);
  assert.deepEqual(pegas('|CAFE||1,50\n|TE||1,20\n|TOTAL||2,70\n|Número de artículos: 3'), ['articulos']);
  assert.deepEqual(pegas('|Hola\n|Qué tal'), ['sin-lineas', 'sin-total']);
});

test('una foto sin texto no rompe nada', () => {
  assert.deepEqual(leeTicket([]), { lineas: [], ajustes: [], total: null, articulos: null, sueltos: [] });
});

// ---------- Reparto ----------

const ANA = 'ana', LEO = 'leo', EVA = 'eva';
const GENTE = [ANA, LEO, EVA];
const reparto = (texto = BAR, gente = GENTE) => R.nuevoReparto(leeTicket(ticket(texto)), gente);
/** Un reparto hecho a mano: [importe, de quién]. */
const aMano = (lineas, gente = GENTE) => ({ gente, lineas: lineas.map(([cent, ...de], i) => ({ id: i + 1, n: 'x', uds: 1, cent, uni: null, q: null, de, pegas: [], tuya: false })), total: lineas.reduce((a, [c]) => a + c, 0), deTicket: true, articulos: null, suelto: null, tocado: false, sig: 100 });
const total = (o) => Object.values(o).reduce((a, b) => a + b, 0);

test('todo empieza entre todos, con nombres legibles', () => {
  const r = reparto();
  assert.equal(R.comunes(r).length, 4);
  assert.deepEqual(r.lineas.map((l) => l.n), ['Caña', 'Agua 50cl', 'Copa ribera', 'Entrecot 300g']);
  assert.equal(R.estadoDe(r), 'bien');
  assert.deepEqual(R.alGasto(r), { importe: 3960, participantes: GENTE, fijos: null });
});

test('tocar a una persona, a varias y volver a todos', () => {
  const r = reparto();
  const l = r.lineas[3];
  R.alternaPersona(r, l, LEO);
  assert.deepEqual(l.de, [LEO]);
  R.alternaPersona(r, l, ANA);
  assert.deepEqual(l.de, [ANA, LEO], 'en el orden del grupo');
  R.alternaPersona(r, l, EVA);
  assert.deepEqual(l.de, [], 'todos marcados es entre todos');
  R.alternaPersona(r, l, LEO);
  R.alternaPersona(r, l, LEO);
  assert.deepEqual(l.de, [], 'quitar a todos, también');
  R.alternaPersona(r, l, LEO);
  R.alternaPersona(r, l, 'todos');
  assert.deepEqual(l.de, []);
});

test('lo de cada uno suma siempre el total, con cualquier reparto', () => {
  let s = 7;
  const azar = (n) => (s = (s * 48271) % 2147483647) % n;
  for (let k = 0; k < 400; k++) {
    const gente = Array.from({ length: 1 + azar(13) }, (_, i) => `p${i}`);
    const r = aMano(Array.from({ length: 1 + azar(15) }, () => [1 + azar(5000), ...gente.filter(() => azar(3) === 0)]), gente);
    if (azar(2)) r.lineas.push({ ...r.lineas[0], cent: -azar(r.lineas[0].cent), de: [] });
    const c = R.cadaUno(r);
    assert.equal(total(c), R.sumaDe(r.lineas));
    assert.ok(Object.values(c).every((x) => Number.isInteger(x) && x >= 0));
  }
});

test('los céntimos no se pierden línea a línea', () => {
  // Tres líneas de 1,00 € entre tres son 1,00 € cada uno, no 1,02 € el primero.
  assert.deepEqual(R.cadaUno(aMano([[100], [100], [100]])), { ana: 100, leo: 100, eva: 100 });
  assert.deepEqual(R.cadaUno(aMano([[100]])), { ana: 34, leo: 33, eva: 33 });
});

test('un descuento de todos va en proporción a lo que paga cada uno', () => {
  assert.deepEqual(R.cadaUno(aMano([[3000, ANA], [1000, LEO], [-400]])), { ana: 2700, leo: 900, eva: 0 });
  const r = aMano([[500, ANA], [2000, LEO], [-900, ANA]]);
  assert.equal(R.enNegativo(r), ANA);
  assert.equal(R.enNegativo(aMano([[500, ANA]])), null);
});

test('quien no paga nada queda fuera del gasto', () => {
  const r = aMano([[500, ANA], [700, ANA, LEO]]);
  assert.deepEqual(R.alGasto(r), { importe: 1200, participantes: [ANA, LEO], fijos: { ana: 850, leo: 350 } });
});

test('separar conserva el importe, la persona y lo que haya que mirar', () => {
  const r = aMano([[1000, LEO]]);
  r.lineas[0].uds = 3;
  R.separaLinea(r, r.lineas[0]);
  assert.deepEqual(r.lineas.map((l) => [l.cent, l.uds, l.de]), [[334, 1, [LEO]], [333, 1, [LEO]], [333, 1, [LEO]]]);
  assert.equal(new Set(r.lineas.map((l) => l.id)).size, 3);
});

test('una cuenta mal leída se arregla a un toque', () => {
  const r = reparto('2|TARTA|6,20|18,40\n1|CAFE||1,50\n|TOTAL||13,90');
  assert.equal(R.estadoDe(r), 'sobra');
  assert.deepEqual(r.lineas[0].pegas, ['cuenta']);
  assert.equal(R.cuentaDe(r.lineas[0]), 1240);
  R.ponCuenta(r, r.lineas[0]);
  assert.equal(R.estadoDe(r), 'bien');
  assert.equal(R.lineaProbada(r, r.lineas[0]), false, 'lo corregido a mano lleva lápiz, no tic');
  assert.equal(R.lineaProbada(r, r.lineas[1]), true);
});

test('falta una línea: añadirla o usar la suma', () => {
  const r = reparto('|CAFE||1,50\n|TOTAL||2,70');
  assert.equal(R.estadoDe(r), 'falta');
  assert.equal(R.diferencia(r), 120);
  const b = structuredClone(r);
  R.anadeLinea(r, 'Té', 120);
  assert.equal(R.estadoDe(r), 'bien');
  R.usaSuma(b);
  assert.equal(R.estadoDe(b), 'tuyo', 'un total que sale de la suma no comprueba nada');
  assert.equal(R.cuadra(b), true);
  R.anadeLinea(b, 'Propina', 100);
  assert.equal(b.total, 250, 'y sigue a la suma');
  assert.equal(R.estadoDe(b), 'tuyo');
  R.corrigeTotal(b, 251);
  assert.equal(R.estadoDe(b), 'falta');
});

test('corregir el nombre no da por buenos los números', () => {
  const r = reparto('2|TARTA|6,20|18,40\n|TOTAL||18,40');
  R.corrigeLinea(r, r.lineas[0], { n: 'Tarta de queso', uds: 2, cent: 1840 });
  assert.equal(R.estadoDe(r), 'marcadas');
  R.daPorBuena(r, r.lineas[0]);
  assert.equal(R.estadoDe(r), 'bien');
  const antes = structuredClone(r);
  R.corrigeLinea(r, r.lineas[0], { n: 'Tarta de queso', uds: 2, cent: 1840 });
  assert.deepEqual(r, antes, 'sin cambios no pasa nada');
});

test('el número de artículos deja de molestar al añadir el que faltaba o al darlo por bueno', () => {
  const t = '|CAFE||1,50\n|TE||1,20\n|TOTAL||2,70\n|Número de artículos: 3';
  const a = reparto(t);
  assert.equal(R.estadoDe(a), 'articulos');
  R.daPorBuenoElTicket(a);
  assert.equal(R.estadoDe(a), 'bien');
  const b = reparto(t);
  R.corrigeLinea(b, b.lineas[0], { n: 'Café', uds: 2, cent: 150 });
  assert.equal(R.estadoDe(b), 'bien');
});

test('el servicio de después del subtotal entra como una línea de todos', () => {
  const r = reparto('|PAELLA||30,00\n|VINO||10,00\n|SUBTOTAL||40,00\n|Servicio 10%||4,00\n|TOTAL||44,00');
  assert.deepEqual(r.lineas.map((l) => l.cent), [3000, 1000, 400]);
  assert.equal(R.estadoDe(r), 'bien');
});

test('monedas sin céntimos: se guardan en céntimos como las demás', () => {
  const r = R.nuevoReparto(leeTicket(ticket('|RAMEN||1.200\n|GYOZA||450\n|TOTAL||1.650'), { dec: 0 }), GENTE, 100);
  assert.deepEqual(r.lineas.map((l) => l.cent), [120000, 45000]);
  assert.equal(r.total, 165000);
  assert.equal(R.estadoDe(r), 'bien');
});

test('al cambiar entre quién se reparte, quien sale deja sus líneas', () => {
  const r = aMano([[500, ANA], [700, ANA, LEO], [300, EVA]]);
  R.cambiaGente(r, [ANA, LEO]);
  assert.deepEqual(r.lineas.map((l) => l.de), [[ANA], [], []]);
});

test('lo escrito a mano: coma, punto, miles y lo que no vale', () => {
  assert.deepEqual(['12,50', '12.5', '1.234,56', '1.200', '8', ' 3,2 €', '', 'abc', '1,2,3', '0'].map(R.leeImporte), [1250, 1250, 123456, 120000, 800, 320, 0, 0, 0, 0]);
});

// 18/12/2026: en una foto real el total salió como una línea más. Lo que dice «total» nunca es un gasto.
const TOTAL_COLADO = `
|BAR LA ESQUINA
1|CERVEZA||3,50
2|TINTO VERANO|3,00|6,00
1|BRAVAS||5,20
|TOTAL (IMPUESTOS INC.)||14,70
|EFECTIVO||20,00`;

test('una fila que dice «total» nunca es una línea, aunque parezca de impuestos', () => {
  const r = leeTicket(ticket(TOTAL_COLADO));
  assert.deepEqual(lineas(r), ['1 CERVEZA 350', '2 TINTO VERANO 600', '1 BRAVAS 520']);
  assert.equal(r.total, 1470);
});

// 18/12/2026: el gasto guarda sus líneas para reabrir el reparto al editarlo.
test('un reparto guardado se recupera igual y no comparte nada con el original', () => {
  const r = R.nuevoReparto(leeTicket(ticket(BAR)), ['a', 'b', 'c']);
  R.alternaPersona(r, r.lineas[3], 'b');
  const g = R.paraGuardar(r);
  const vuelta = R.desdeGuardado(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(vuelta, g);
  assert.deepEqual(R.cadaUno(vuelta), R.cadaUno(r));
  g.lineas[3].de.push('c');
  assert.deepEqual(r.lineas[3].de, ['b']);
});

test('un reparto guardado que no vale no se usa', () => {
  const bueno = R.paraGuardar(R.nuevoReparto(leeTicket(ticket(BAR)), ['a', 'b']));
  const con = (cambio) => { const x = structuredClone(bueno); cambio(x); return R.desdeGuardado(x); };
  assert.equal(R.desdeGuardado(null), null);
  assert.equal(R.desdeGuardado('hola'), null);
  assert.equal(con((x) => { x.lineas = []; }), null);
  assert.equal(con((x) => { x.lineas[0].cent = 1.5; }), null, 'céntimos con decimales');
  assert.equal(con((x) => { x.lineas[0].uds = 0; }), null);
  assert.equal(con((x) => { x.lineas[0].de = ['z']; }), null, 'alguien que no está en el reparto');
  assert.equal(con((x) => { x.lineas[1].id = x.lineas[0].id; }), null, 'dos líneas con el mismo id');
  assert.equal(con((x) => { x.lineas[0].n = 'x'.repeat(500); }).lineas[0].n.length, R.MAX_NOMBRE);
  assert.deepEqual(con((x) => { x.lineas[0].pegas = ['cuenta', '<script>']; }).lineas[0].pegas, ['cuenta']);
  assert.equal(con((x) => { x.sig = 1; }).sig, bueno.lineas.length + 1, 'el siguiente id no pisa a ninguno');
});

test('las mismas líneas con las claves en otro orden son las mismas; cambiar de quién es una, no', () => {
  const r = R.nuevoReparto(leeTicket(ticket(BAR)), ['a', 'b']);
  const guardado = R.paraGuardar(r);
  // Como lo devuelve la base de datos: mismas claves, otro orden.
  const desordena = (o) => (Array.isArray(o) ? o.map(desordena) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).reverse().map(([k, v]) => [k, desordena(v)])) : o);
  assert.equal(R.mismasLineas(guardado, desordena(guardado)), true);
  const otro = R.paraGuardar(r);
  otro.lineas[0].de = ['b'];
  assert.equal(R.mismasLineas(guardado, otro), false);
  assert.equal(R.mismasLineas(guardado, undefined), false);
  assert.equal(R.mismasLineas(undefined, null), true, 'dos gastos sin líneas');
});

// 18/12/2026: una línea ya pagada aparte se tacha. Sigue contando para comprobar el ticket, no para repartir.
test('tachar una línea la saca del reparto y del importe, sin descuadrar el ticket', () => {
  const r = aMano([[600], [900, ANA], [300]]);
  assert.equal(R.alternaFuera(r, r.lineas[1]), true);
  assert.equal(r.lineas[1].fuera, true);
  assert.equal(R.cuadra(r), true, 'las tachadas cuentan para el total del ticket');
  assert.equal(R.estadoDe(r), 'bien');
  assert.equal(R.pagadoAparte(r), 900);
  assert.equal(R.aRepartir(r), 900);
  assert.deepEqual(R.cadaUno(r), { ana: 300, leo: 300, eva: 300 }, 'Ana ya no paga lo suyo');
  assert.equal(total(R.cadaUno(r)), R.aRepartir(r));
  assert.deepEqual(R.alGasto(r), { importe: 900, participantes: GENTE, fijos: null }, 'lo que queda es todo de todos');
  assert.deepEqual(R.comunes(r).map((l) => l.id), [1, 3]);
  assert.equal(r.tocado, true);
});

test('incluir otra vez una tachada la devuelve como estaba', () => {
  const r = aMano([[600], [900, ANA, LEO], [300]]);
  const antes = R.cadaUno(r);
  R.alternaFuera(r, r.lineas[1]);
  assert.equal(R.alternaFuera(r, r.lineas[1]), true);
  assert.equal(r.lineas[1].fuera, false);
  assert.deepEqual(r.lineas[1].de, [ANA, LEO], 'con las mismas personas');
  assert.deepEqual(R.cadaUno(r), antes);
  assert.equal(R.pagadoAparte(r), 0);
  assert.equal(R.aRepartir(r), r.total);
});

test('tiene que quedar al menos una línea sin tachar', () => {
  const r = aMano([[600], [300]]);
  assert.equal(R.alternaFuera(r, r.lineas[0]), true);
  assert.equal(R.alternaFuera(r, r.lineas[1]), false);
  assert.equal(!!r.lineas[1].fuera, false);
});

test('con líneas de una persona y una tachada, cada uno paga lo suyo de lo que queda', () => {
  const r = aMano([[1000, ANA], [500, LEO], [700, EVA], [300]]);
  R.alternaFuera(r, r.lineas[2]);
  const c = R.cadaUno(r);
  assert.deepEqual(c, { ana: 1100, leo: 600, eva: 100 });
  assert.deepEqual(R.alGasto(r), { importe: 1800, participantes: GENTE, fijos: c });
});

test('las tachadas se guardan y se recuperan; un reparto con todas tachadas no deja ninguna fuera', () => {
  const r = aMano([[600], [900, ANA], [300]]);
  R.alternaFuera(r, r.lineas[1]);
  const g = R.paraGuardar(r);
  assert.equal(g.lineas[1].fuera, true);
  assert.equal('fuera' in g.lineas[0], false, 'sin tachar no se guarda nada de más');
  const vuelta = R.desdeGuardado(JSON.parse(JSON.stringify(g)));
  assert.deepEqual(vuelta, g);
  assert.equal(R.aRepartir(vuelta), 900);
  assert.equal(R.mismasLineas(g, R.paraGuardar(aMano([[600], [900, ANA], [300]]))), false, 'tachar cambia las líneas');
  const todas = structuredClone(g);
  todas.lineas.forEach((l) => (l.fuera = true));
  assert.equal(R.desdeGuardado(todas).lineas.some((l) => l.fuera), false);
  const raro = structuredClone(g);
  raro.lineas[0].fuera = 'sí';
  assert.equal('fuera' in R.paraGuardar(R.desdeGuardado(raro)).lineas[0], false, 'solo vale true');
});

test('separar o quitar una línea no deja todas tachadas ni cambia lo ya pagado', () => {
  const r = aMano([[600], [900]]);
  r.lineas[1].uds = 3;
  R.alternaFuera(r, r.lineas[1]);
  R.separaLinea(r, r.lineas[1]);
  assert.equal(R.pagadoAparte(r), 900, 'sus partes siguen tachadas');
  assert.equal(r.lineas.filter((l) => l.fuera).length, 3);
});
