// Llevar el viaje al mapa (SPEC 3.36): «El camino del viaje» (quien cierra el Triki lo ordena para todos)
// y «Tu viaje en el mapa» (cada uno lo lleva al suyo). Las paradas se ordenan arrastrando desde el asa.
import * as A from '../../lib/almacen.js?v=0.9.46';
import { formato } from '../../domain/dinero.js?v=0.9.46';
import { partesDe } from '../../domain/saldos.js?v=0.9.46';
import { cifrasParadas, colocaNombres, tramos } from '../../domain/viaje.js?v=0.9.46';
import { cargaMundo, cargaCiudades, elMundo, hayCiudades, posCiudad, bandera, nombrePais } from '../../lib/lugares.js?v=0.9.46';
import { rango } from '../../lib/fechas.js?v=0.9.46';
import { editaLugar } from './lugar.js?v=0.9.46';
import { esc, icono, cuantos, I } from '../../ui/html.js?v=0.9.46';
import { txt } from '../../lib/idioma.js?v=0.9.46';

const ASPECTO = 5 / 4;      // ancho / alto del mapa del viaje (el mismo que .vj-mapa en app.css)
const ANCHO_PX = 360;       // ancho aproximado del mapa en pantalla, para que el trazo mida unos 2,5 px
const dibujados = new Set(); // grupos cuyo camino ya se ha trazado con animación en esta sesión

/**
 * Lo que se dibuja del viaje, en unidades del mundo: la caja con aire alrededor (proporción ASPECTO), los países que se ven
 * (los del viaje marcados) y el camino con una curva suave en cada tramo, país a país: no cruza de un país a otro (SPEC 3.37).
 * null si el mundo no ha llegado o ninguna ciudad tiene sitio.
 * Lo usan el mapa del panel (SVG) y el informe (lienzo).
 * @param {{pais: string, ciudad: string}[]} ps
 */
export function geometriaViaje(ps) {
  const mundo = elMundo();
  if (!mundo || !hayCiudades()) return null;
  const pts = ps.map((p, i) => ({ ...p, n: i + 1, pos: posCiudad(p.pais, p.ciudad) })).filter((p) => p.pos).map((p) => ({ ...p, x: p.pos[1], y: p.pos[2] }));
  if (!pts.length) return null;
  // Caja de las ciudades con aire alrededor, ajustada a la forma del mapa.
  let x0 = Math.min(...pts.map((p) => p.x)), x1 = Math.max(...pts.map((p) => p.x));
  let y0 = Math.min(...pts.map((p) => p.y)), y1 = Math.max(...pts.map((p) => p.y));
  const aire = Math.max(x1 - x0, y1 - y0, 12) * 0.3;
  x0 -= aire; x1 += aire; y0 -= aire; y1 += aire;
  let w = x1 - x0, h = y1 - y0;
  if (w / h < ASPECTO) { x0 -= (h * ASPECTO - w) / 2; w = h * ASPECTO; } else { y0 -= (w / ASPECTO - h) / 2; h = w / ASPECTO; }
  const paises = new Set(ps.map((p) => p.pais));
  const cruza = (m) => m[1] < x0 + w && m[3] > x0 && m[2] < y0 + h && m[4] > y0;
  const tierra = Object.entries(mundo).filter(([iso, m]) => paises.has(iso) || cruza(m)).map(([iso, m]) => ({ d: m[0], mio: paises.has(iso) }));
  // Cada tramo, una curva suave hacia un lado: el camino se lee como un viaje y no como una línea de metro.
  const d = tramos(pts).map((t) => t.map((p, i) => {
    if (!i) return `M${p.x} ${p.y}`;
    const a = t[i - 1], cx = (a.x + p.x) / 2 - (p.y - a.y) * 0.22, cy = (a.y + p.y) / 2 + (p.x - a.x) * 0.22;
    return `Q${cx.toFixed(2)} ${cy.toFixed(2)} ${p.x} ${p.y}`;
  }).join(' ')).join(' ');
  return { pts, x0, y0, w, h, d, tierra };
}

/** Mapa de la zona con las ciudades unidas en orden: en «El camino del viaje» y en la pantalla que pide la ubicación (SPEC 3.35 y 3.36).
    Si el dibujo del mundo aún no ha llegado, lo pide y se rellena después. */
export function mapaViaje(id, ps) {
  const mundo = elMundo();
  if (!mundo || !hayCiudades()) {
    Promise.all([cargaMundo(), cargaCiudades()]).then(() => {
      const el = document.getElementById('vj-mapa');
      if (el?.dataset.g === id) el.outerHTML = mapaViaje(id, ps);
    }, () => {});
    return `<div class="vj-mapa" id="vj-mapa" data-g="${esc(id)}"></div>`;
  }
  const geo = geometriaViaje(ps);
  if (!geo) return '';
  const { pts, x0, y0, w, h, d } = geo;
  const tierra = geo.tierra.map((t) => `<path${t.mio ? ' class="mio"' : ''} d="${t.d}"/>`).join('');
  // Cada nombre, donde no pise otro punto ni otro nombre. Se mide en píxeles aproximados del mapa (ANCHO_PX de ancho).
  const H_PX = ANCHO_PX / ASPECTO;
  const vistas = new Set();
  const enPx = pts.map((p) => {
    const nuevo = !vistas.has(p.ciudad);
    vistas.add(p.ciudad);
    return { x: ((p.x - x0) / w) * ANCHO_PX, y: ((p.y - y0) / h) * H_PX, an: nuevo ? p.ciudad.length * 6.4 + 4 : 0, al: 14 };
  });
  const lados = colocaNombres(enPx, 12, { ancho: ANCHO_PX, alto: H_PX });
  const puntos = pts.map((p, i) => {
    const c = enPx[i];
    const nombre = lados[i] ? `<span class="vj-nombre ${lados[i]}">${esc(p.ciudad)}</span>` : '';
    return `<span class="vj-punto" style="left:${((c.x / ANCHO_PX) * 100).toFixed(2)}%;top:${((c.y / H_PX) * 100).toFixed(2)}%;--f:${pts.length > 1 ? (i / (pts.length - 1)).toFixed(3) : 0}">${p.n}${nombre}</span>`;
  }).join('');
  const anima = !dibujados.has(id);
  dibujados.add(id);
  return `<div class="vj-mapa${anima ? ' anima' : ''}" id="vj-mapa" data-g="${esc(id)}" role="img" aria-label="${txt('Mapa del viaje: {ciudades}', { ciudades: esc(pts.map((p) => p.ciudad).join(', ')) })}">
    <svg viewBox="${x0.toFixed(2)} ${y0.toFixed(2)} ${w.toFixed(2)} ${h.toFixed(2)}" aria-hidden="true"><g class="vj-tierra">${tierra}</g>
      ${anima ? `<mask id="vj-mascara" maskUnits="userSpaceOnUse" x="${x0.toFixed(2)}" y="${y0.toFixed(2)}" width="${w.toFixed(2)}" height="${h.toFixed(2)}"><path class="vj-traza" pathLength="1" stroke="#fff" stroke-width="${((w / ANCHO_PX) * 8).toFixed(3)}" d="${d}"/></mask>` : ''}
      <path class="vj-camino"${anima ? ' mask="url(#vj-mascara)"' : ''} d="${d}"/></svg>${puntos}</div>`;
}

/**
 * @typedef {{ gid: string, modo: 'grupo'|'mio', paradas: {pais: string, ciudad: string}[], anade: any }} Camino
 *   `modo`: 'grupo' al cerrar el Triki (totales del grupo), 'mio' para llevarlo a mi mapa (mi parte).
 *   `anade`: el buscador de país y ciudad abierto para añadir una parada, o null.
 */

/** Lo que cuenta de cada gasto: el importe entero (grupo) o mi parte (mi mapa). */
export function cuentaDe(g, modo) {
  if (modo !== 'mio') return (x) => x.importe;
  const orden = A.cuentas(g).orden;
  return (x) => partesDe(x, orden)[g.yo] ?? 0;
}

/**
 * El panel del camino.
 * @param {any} g el grupo
 * @param {Camino} C
 * @param {string[]} mios países con Trikis, para el buscador
 */
export function hojaCamino(g, C, mios = []) {
  const mio = C.modo === 'mio';
  const filas = cifrasParadas(C.paradas, A.cuentas(g).vivos, cuentaDe(g, C.modo));
  const casa = C.paradas[0]?.pais;
  const yaEsta = mio && !!A.miMapa(g);
  // En mi mapa se iluminan los países de las paradas y los destinos del viaje (SPEC 3.37); con destinos se puede guardar sin ninguna parada.
  const paises = mio ? [...new Set([...C.paradas.map((p) => p.pais), ...A.destinosDe(g)])] : [];
  const lista = filas.map((p, i) => `<li class="cm-fila">
      <button class="cm-asa" data-i="${i}" aria-label="${txt('Mover {ciudad}', { ciudad: esc(p.ciudad) })}" aria-describedby="cm-ayuda">${icono(I.asa)}</button>
      <i>${i + 1}</i>
      <span class="g"><span class="t">${esc(p.ciudad)}</span>
        <span class="mut">${p.gastos ? `${rango(p.desde, p.hasta)} · ${cuantos(p.gastos, 'gasto', 'gastos')}` : txt('Añadida a mano')}${p.pais !== casa ? ` · ${bandera(p.pais)} ${esc(nombrePais(p.pais))}` : ''}</span></span>
      ${p.gastos ? `<b>${formato(p.total, A.monedaDe(g))}</b>` : ''}
      <button class="round cm-quita" data-a="camino-quita" data-v="${i}" aria-label="${txt('Quitar {ciudad}', { ciudad: esc(p.ciudad) })}">${icono(I.quitar)}</button></li>`).join('');
  const anade = C.anade
    ? `<div class="col cm-anade">${editaLugar(C.anade, mios)}
        ${C.anade.pais && C.anade.ciudad ? `<button class="btn pri alto" data-a="camino-anade-ok">${txt('Añadir {ciudad}', { ciudad: esc(C.anade.ciudad) })}</button>` : ''}
        <button class="enlace" data-a="camino-anade">${txt('Cancelar')}</button></div>`
    : `<button class="btn alto cm-mas" data-a="camino-anade">${icono(I.mas)}${txt('Añadir ciudad')}</button>`;
  const ejemplo = A.esEjemplo(g);
  const pie = mio
    ? `<div class="botones">${yaEsta ? `<button class="btn" data-a="camino-quitar-mapa">${txt('Quitar de mi mapa')}</button>` : `<button class="btn" data-a="cerrar">${txt('Cancelar')}</button>`}
        <button class="btn pri" data-a="camino-guardar"${paises.length ? '' : ' disabled'}>${txt('Guardar en mi mapa')}</button></div>`
    : `<div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn pri" data-a="camino-guardar">${txt('Hacer informe')}</button></div>`;
  return `<div class="grab"></div><h1>${mio ? txt('Tu viaje en el mapa') : txt('El camino del viaje')}</h1>
    <p class="mut peq">${mio
      ? txt('Así saldrá «{nombre}» en tu mapa de Inicio, con lo que gastaste tú en cada ciudad. Solo lo ves tú.', { nombre: esc(g.nombre) })
      : txt('Ordena las ciudades antes de hacer el informe. El camino irá en la imagen y cada uno podrá llevarlo a su mapa con el enlace.')}</p>
    ${C.paradas.length ? mapaViaje(`cm-${C.modo}-${g.id}`, C.paradas) : ''}
    ${filas.length ? `<ol class="cm-lista" id="cm-lista">${lista}</ol>
      <p class="mut peq" id="cm-ayuda">${txt('Arrastra desde el asa para cambiar el orden.')}</p>`
      : `<p class="mut">${paises.length ? txt('Ningún gasto tiene ciudad todavía. Puedes guardarlo así o añadir a mano las ciudades del viaje.') : txt('Ningún gasto tiene ciudad todavía. Añade a mano las ciudades del viaje.')}</p>`}
    ${paises.length ? `<p class="mut peq cm-paises">${txt('Se iluminará en tu mapa: {paises}', { paises: paises.map((p) => `${bandera(p)} ${esc(nombrePais(p))}`).join(' · ') })}</p>` : ''}
    ${anade}
    ${ejemplo ? `<p class="mut peq">${txt('Es el Triki de ejemplo: puedes probarlo, pero no se guarda.')}</p>` : ''}
    ${pie}`;
}

/**
 * Ordenar arrastrando: la fila sigue al dedo y las demás le hacen hueco. Con el teclado, flechas arriba y abajo.
 * @param {HTMLElement} raiz el panel
 * @param {(de: number, a: number) => void} mueve
 */
export function enciendeCamino(raiz, mueve) {
  const lista = raiz.querySelector('#cm-lista');
  if (!lista) return;
  lista.addEventListener('keydown', (ev) => {
    const asa = ev.target.closest?.('.cm-asa');
    if (!asa || !['ArrowUp', 'ArrowDown'].includes(ev.key)) return;
    ev.preventDefault();
    const i = +asa.dataset.i, j = i + (ev.key === 'ArrowUp' ? -1 : 1);
    if (j >= 0 && j < lista.children.length) mueve(i, j);
  });
  lista.addEventListener('pointerdown', (ev) => {
    const asa = ev.target.closest('.cm-asa');
    if (!asa) return;
    ev.preventDefault();
    ev.stopPropagation();
    const filas = [...lista.children];
    const fila = asa.closest('li');
    const i = filas.indexOf(fila);
    const alto = fila.offsetHeight;
    const y0 = ev.clientY;
    let j = i;
    asa.setPointerCapture(ev.pointerId);
    fila.classList.add('arrastra');
    const sigue = (e) => {
      const dy = e.clientY - y0;
      fila.style.transform = `translateY(${dy}px)`;
      j = Math.max(0, Math.min(filas.length - 1, i + Math.round(dy / alto)));
      filas.forEach((f, k) => {
        if (f === fila) return;
        const hueco = i < j && k > i && k <= j ? -alto : i > j && k < i && k >= j ? alto : 0;
        f.style.transform = hueco ? `translateY(${hueco}px)` : '';
      });
    };
    const suelta = () => {
      asa.removeEventListener('pointermove', sigue);
      asa.removeEventListener('pointerup', suelta);
      asa.removeEventListener('pointercancel', suelta);
      fila.classList.remove('arrastra');
      if (j === i) filas.forEach((f) => (f.style.transform = ''));
      else mueve(i, j);
    };
    asa.addEventListener('pointermove', sigue);
    asa.addEventListener('pointerup', suelta);
    asa.addEventListener('pointercancel', suelta);
  });
}
