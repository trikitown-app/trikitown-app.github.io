// Saldo arriba al bajar (SPEC 3.2): la cifra sube con el dedo, frena al llegar y se posa en pequeño.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pose, destino } from '../src/ui/saldo-arriba.js';

const M = { posa: 120, freno: 26, sFin: 19 / 40, kFin: 40 / 22, wC: 50 };
const cerca = (a, b) => Math.abs(a - b) < 1e-9;

test('arriba del todo todo está en su sitio y a su tamaño', () => {
  const q = pose(0, M);
  assert.equal(q.dy, 0);
  assert.equal(q.s, 1);
  assert.equal(q.k, 1);
  assert.equal(q.x, 0);
  assert.equal(q.eti, 1);
  assert.equal(q.sub, 1);
  assert.equal(q.nombre, 1);
  assert.equal(q.velo, 0);
});

test('lejos de la cabecera la cifra va pegada al dedo, sin desplazamiento propio', () => {
  for (const y of [10, 50, 90, M.posa - M.freno]) assert.equal(pose(y, M).dy, 0);
});

test('al llegar frena sin saltos y, pasada la frenada, se queda quieta en la cabecera', () => {
  // Posición en pantalla = la natural (se mueve con el scroll mientras no llega) más dy.
  const enPantalla = (y) => Math.max(M.posa - y, 0) + pose(y, M).dy;
  for (let y = M.posa - M.freno; y <= M.posa + M.freno + 40; y += 0.5) {
    assert.ok(Math.abs(enPantalla(y) - enPantalla(y - 0.5)) <= 0.5 + 1e-9);
  }
  assert.ok(cerca(pose(M.posa + M.freno, M).dy, 0));
  assert.ok(cerca(pose(M.posa + 300, M).dy, 0));
});

test('posada: pequeña, céntimos al tamaño de los euros y todo lo demás desvanecido', () => {
  const q = pose(M.posa + M.freno, M);
  assert.equal(q.p, 1);
  assert.ok(cerca(q.s, M.sFin));
  assert.ok(cerca(q.k, M.kFin));
  assert.ok(cerca(q.x, (M.wC - M.kFin * M.wC) / 2)); // se corre lo que crecen los céntimos, para seguir centrada
  assert.ok(q.x < 0);
  assert.equal(q.eti, 0);
  assert.equal(q.sub, 0);
  assert.equal(q.nombre, 0);
  assert.equal(q.velo, 1);
});

test('el tamaño cambia poco a poco y siempre en el mismo sentido', () => {
  let antes = 1;
  for (let y = 0; y <= M.posa + M.freno; y += 2) {
    const { s } = pose(y, M);
    assert.ok(s <= antes + 1e-9);
    antes = s;
  }
});

test('al estirar arriba del todo la cifra crece un poco, como mucho un 10 %', () => {
  assert.ok(pose(-45, M).s > 1);
  assert.equal(pose(-5000, M).s, 1.1);
});

test('si se suelta a medias, termina de subir o vuelve a su sitio', () => {
  const fin = M.posa + M.freno;
  assert.equal(destino(0, fin), null);
  assert.equal(destino(fin, fin), null);
  assert.equal(destino(fin + 200, fin), null);
  assert.equal(destino(20, fin), 0);
  assert.equal(destino(fin * 0.6, fin), fin);
});

test('en inglés el símbolo pequeño de delante crece igual y los euros se corren detrás de él', () => {
  const C = { ...M, wM: 30 };
  const q = pose(C.posa + C.freno, C);
  assert.ok(cerca(q.k, C.kFin));
  assert.ok(cerca(q.x, (C.wC + C.wM - C.kFin * (C.wC + C.wM)) / 2)); // crece todo lo pequeño y sigue centrada
  assert.ok(cerca(q.xd - q.x, (C.kFin - 1) * C.wM)); // los euros dejan sitio al símbolo
  const s = pose(C.posa + C.freno, M); // sin símbolo delante (español) no cambia nada
  assert.equal(s.xd, s.x);
});
