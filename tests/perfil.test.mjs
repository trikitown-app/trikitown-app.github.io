// Pruebas de la foto de perfil (SPEC 3.24): node --test web/tests
import test from 'node:test';
import assert from 'node:assert/strict';

// Un localStorage de mentira antes de cargar el almacén (sin servidor: todos los grupos son del móvil).
const caja = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => caja.get(k) ?? null, setItem: (k, v) => caja.set(k, String(v)), removeItem: (k) => caja.delete(k) },
});

const { recorteCuadrado, fotoValida, esRutaPerfil, esFotoLocal, duenoDe, rutaPerfil, perfilesSobrantes, fotoEnGrupos, LADO, MAX_LOCAL } = await import('../src/domain/perfil.js');
const { limpiaGrupo } = await import('../src/domain/limpieza.js');
const A = await import('../src/lib/almacen.js');
const { avatar, ponUrlFoto } = await import('../src/ui/html.js');

const YO = '11111111-2222-4333-8444-555555555555';
const OTRA = '99999999-2222-4333-8444-555555555555';
const F = (n, u = YO) => rutaPerfil(u, `${String(n).padStart(8, '0')}-aaaa-4aaa-8aaa-aaaaaaaaaaaa`);
const DATOS = 'data:image/jpeg;base64,/9j/4AAQSkZJRg==';

test('el recorte es el cuadrado más grande, centrado', () => {
  assert.deepEqual(recorteCuadrado(4032, 3024), { x: 504, y: 0, s: 3024, lado: LADO }, 'foto apaisada: se quitan los lados');
  assert.deepEqual(recorteCuadrado(3024, 4032), { x: 0, y: 504, s: 3024, lado: LADO }, 'foto vertical: se quitan arriba y abajo');
  assert.deepEqual(recorteCuadrado(1000, 1000), { x: 0, y: 0, s: 1000, lado: LADO }, 'ya cuadrada');
  assert.deepEqual(recorteCuadrado(101, 100), { x: 0, y: 0, s: 100, lado: 100 }, 'el píxel que sobra va a la derecha');
});

test('se reduce a 256 px como mucho y nunca se agranda', () => {
  assert.equal(LADO, 256);
  assert.equal(recorteCuadrado(4000, 3000).lado, 256);
  assert.equal(recorteCuadrado(200, 120).lado, 120, 'una foto pequeña se queda como está');
  assert.equal(recorteCuadrado(0, 0).lado, 1, 'una foto rota no da medidas de cero');
  assert.equal(recorteCuadrado(300, 300, 64).lado, 64, 'otro lado si se pide');
});

test('el tamaño máximo cabe dentro de un grupo y en el almacén', () => {
  assert.ok(MAX_LOCAL <= 60_000, 'dentro de un grupo, como mucho 60 KB');
  assert.ok(esFotoLocal('data:image/jpeg;base64,' + 'A'.repeat(MAX_LOCAL)), 'una foto del máximo, en base64, vale');
  assert.ok(!esFotoLocal('data:image/jpeg;base64,' + 'A'.repeat(MAX_LOCAL * 2)), 'una más grande no');
});

test('solo vale una ruta del almacén de perfiles o una foto JPEG pequeña', () => {
  assert.equal(fotoValida(F(1)), F(1));
  assert.equal(fotoValida(DATOS), DATOS);
  assert.equal(fotoValida('https://ejemplo.com/yo.jpg'), null);
  assert.equal(fotoValida(`${YO}/../x.jpg`), null);
  assert.equal(fotoValida('data:image/svg+xml;base64,PHN2Zz4='), null, 'nada de SVG');
  assert.equal(fotoValida(7), null);
  assert.ok(esRutaPerfil(F(2)));
  assert.equal(duenoDe(F(2, OTRA)), OTRA);
  assert.equal(duenoDe(DATOS), null);
});

test('un grupo que llega de fuera solo conserva fotos válidas', () => {
  const g = limpiaGrupo({ id: 'g', codigo: 'c', miembros: [{ id: 'a', nombre: 'Ana', foto: F(1) }, { id: 'b', nombre: 'Bea', foto: 'javascript:alert(1)' }], gastos: [] });
  assert.equal(g.miembros[0].foto, F(1));
  assert.equal('foto' in g.miembros[1], false);
});

test('al cambiar la foto se borran de mi carpeta todas menos la que uso', () => {
  const archivos = [{ name: F(1).split('/')[1] }, { name: F(2).split('/')[1] }, { name: '.emptyFolderPlaceholder' }];
  assert.deepEqual(perfilesSobrantes(YO, archivos, F(2)), [F(1)]);
  assert.deepEqual(perfilesSobrantes(YO, archivos, null), [F(1), F(2)], 'al quitarla, todas');
});

test('otro móvil toma mi foto de mis grupos, solo si está en mi carpeta', () => {
  const grupos = [
    { yo: 'a', miembros: [{ id: 'a', foto: F(1, OTRA) }] },
    { yo: 'b', miembros: [{ id: 'b' }, { id: 'c', foto: F(3) }] },
    { yo: 'd', miembros: [{ id: 'd', foto: F(4) }] },
  ];
  assert.equal(fotoEnGrupos(grupos, YO), F(4));
  assert.equal(fotoEnGrupos(grupos.slice(0, 2), YO), null);
});

test('una foto para todos mis grupos; en los del móvil va dentro del grupo; al quitarla vuelve el avatar', () => {
  A.borraTodo();
  const g1 = A.creaGrupo({ nombre: 'Piso', yo: 'Luis', otros: ['Carla'], avatar: '🦊' });
  const g2 = A.creaGrupo({ nombre: 'Viaje', yo: 'Luis', otros: ['Nacho'] });
  A.ponMiFoto({ ruta: F(1), datos: DATOS });
  for (const gid of [g1, g2]) {
    const g = A.grupo(gid);
    assert.equal(A.miembro(g, g.yo).foto, DATOS, 'sin servidor el grupo es del móvil: la foto va dentro');
    assert.equal(g.miembros.filter((m) => m.foto).length, 1, 'solo en el miembro que soy');
  }
  const g3 = A.creaGrupo({ nombre: 'Cumple', yo: 'Luis', otros: ['Ana'] });
  assert.equal(A.miembro(A.grupo(g3), A.grupo(g3).yo).foto, DATOS, 'un grupo nuevo ya la lleva');
  const ej = A.grupo(A.cargaDemo());
  assert.equal(A.miembro(ej, ej.yo).foto, DATOS, 'también el grupo de ejemplo');
  A.ponMiFoto(null);
  const g = A.grupo(g1);
  assert.equal('foto' in A.miembro(g, g.yo), false);
  assert.equal(A.miembro(g, g.yo).avatar, '🦊');
  assert.equal(A.ajuste('miFoto'), null);
});

test('el avatar pinta la foto si ya está y, si no, el emoji esperando la foto', () => {
  const m = { nombre: 'Ana', color: 2, avatar: '🦊', foto: F(1) };
  ponUrlFoto(() => null);
  const espera = avatar(m, 32);
  assert.match(espera, /data-foto="[^"]+\.jpg"/);
  assert.match(espera, /🦊/);
  ponUrlFoto(() => 'blob:x');
  assert.match(avatar(m, 32), /class="av av-32 foto".*<img src="blob:x" alt="">/);
  assert.doesNotMatch(avatar({ nombre: 'Bea', color: 1 }), /img|data-foto/, 'sin foto, como antes');
});
