// La cámara del mapa de Inicio (SPEC 3.43): un punto del mundo en el centro, un zoom, cuánto hay de globo y cuánto de «estar dentro»
// de un país. Cálculo puro, sin página: el vuelo y los gestos solo cambian estos cinco números y el dibujo sale de ellos.
import { RAD } from './globo.js?v=0.9.47';

/** @typedef {{ x: number, y: number, k: number, g: number, foco: number }} Camara
 *  `x`, `y`: el punto del mundo en el centro; `k`: píxeles por unidad; `g`: de plano (0) a globo (1); `foco`: de ver el mundo (0) a estar en un país o un viaje (1) */

export const lim = (n, a, b) => Math.max(a, Math.min(b, n));
export const mezcla = (a, b, t) => a + (b - a) * t;
/** De 0 a 1 entre `a` y `b`, arrancando y frenando. */
export const suave = (t, a = 0, b = 1) => { const u = lim((t - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); };
/** La vuelta del mundo de `x` más cercana a `c`: el vuelo va siempre por el lado corto. */
export const cerca = (x, c) => x + 1000 * Math.round((c - x) / 1000);

export const ZOOM_MAX = 90;
/** Arriba y abajo no se pasa de aquí: más allá solo hay polo. */
export const SUR = 885, NORTE = 115;

/** El sitio que queda para el mapa entre la cabecera y el panel, y los dos zooms de ver el mundo entero. */
export function medidas(ancho, alto, arriba, abajo) {
  const radio = Math.min(ancho * 0.444, (alto - arriba - 94) * 0.455, 520);
  return { ancho, alto, arriba, abajo, cx: ancho / 2, cy: (arriba + abajo) / 2, kGlobo: radio / RAD, kPlano: Math.max(ancho / 1000, Math.min(ancho / 320, (abajo - arriba) / 425)) };
}

/**
 * Cuánto se ha enrollado el mapa a este zoom. Al alejar el plano se hace globo y al acercar el globo se hace plano; cada uno
 * cambia en su sitio, para que ninguno de los dos se quede a medias al mirarlo quieto.
 */
export const enrollado = (k, m, deGlobo) => 1 - (deGlobo ? suave(k, m.kGlobo * 1.7, m.kGlobo * 2.5) : suave(k, m.kGlobo * 0.74, m.kPlano * 0.92));

/**
 * La cámara que enseña unos puntos con aire alrededor. Con uno solo, su país si no es enorme.
 * @param {{ x: number, y: number }[]} puntos
 * @param {{ x0: number, y0: number, x1: number, y1: number }|null} caja la del país, por si hay un punto o ninguno
 * @returns {Camara|null}
 */
export function encuadre(puntos, caja, m) {
  if (!puntos.length && !caja) return null;
  const x = puntos.length ? puntos.map((p) => cerca(p.x, puntos[0].x)) : [caja.x0, caja.x1], y = puntos.length ? puntos.map((p) => p.y) : [caja.y0, caja.y1];
  let x0 = Math.min(...x), x1 = Math.max(...x), y0 = Math.min(...y), y1 = Math.max(...y);
  const uno = puntos.length < 2;
  if (uno && caja && caja.x1 - caja.x0 < 90 && caja.y1 - caja.y0 < 85) { x0 = Math.min(x0, caja.x0); x1 = Math.max(x1, caja.x1); y0 = Math.min(y0, caja.y0); y1 = Math.max(y1, caja.y1); }
  const w = Math.max(m.ancho * 0.5, m.ancho - 112), h = Math.max(100, m.abajo - m.arriba - 118);
  let k = Math.min(w / Math.max(1, x1 - x0), h / Math.max(1, y1 - y0)), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2;
  if (!uno && caja) { // con ciudades muy juntas no se acerca tanto que no se reconozca el país, mientras las paradas no se amontonen
    const cabe = Math.min(w / Math.max(1, caja.x1 - caja.x0), h / Math.max(1, caja.y1 - caja.y0));
    let junto = Infinity;
    for (let i = 0; i < x.length; i++) for (let j = 0; j < i; j++) { const d = Math.hypot(x[i] - x[j], y[i] - y[j]); if (d > 0.5) junto = Math.min(junto, d); }
    const tope = Math.max(cabe * 1.25, 60 / junto);
    if (k > tope) { // el aire que sobra se reparte hacia el centro del país
      const t = 1 - tope / k;
      k = tope;
      cx = lim(mezcla(cx, cerca((caja.x0 + caja.x1) / 2, cx), t * 0.7), x1 - w / 2 / k, x0 + w / 2 / k);
      cy = lim(mezcla(cy, (caja.y0 + caja.y1) / 2, t * 0.7), y1 - h / 2 / k, y0 + h / 2 / k);
    }
  }
  return { x: cx, y: cy, k: lim(k, 0.6, uno ? 17 : 32), g: 0, foco: 1 };
}

/** Prepara un vuelo. Si el destino queda lejos, a mitad de camino se aleja para que se vea por dónde va. */
export function vueloEntre(desde, hasta, ms, m) {
  const fin = { ...hasta, x: cerca(hasta.x, desde.x) }, lejania = Math.hypot(fin.x - desde.x, fin.y - desde.y);
  return { desde: { ...desde }, fin, ms, lejania, lejos: !desde.g && !fin.g && lejania * Math.min(desde.k, fin.k) > m.ancho * 0.8, ancho: m.ancho };
}
/** Dónde está la cámara en el momento `t` (de 0 a 1) del vuelo. */
export function enVuelo(v, t) {
  const a = v.desde, b = v.fin, u = suave(t), razon = b.k / a.k;
  let k = a.k * razon ** u;
  // El centro va al ritmo del zoom: el destino no se sale de la pantalla mientras se acerca.
  let h = Math.abs(razon - 1) < 0.01 ? u : (1 - a.k / k) / (1 - 1 / razon);
  if (v.lejos) {
    const medio = Math.sqrt(a.k * b.k), alto = Math.min(medio, Math.max(0.74, (v.ancho * 0.64) / v.lejania));
    k *= (alto / medio) ** (Math.sin(Math.PI * u) ** 2);
    h = suave(u, 0.12, 0.88);
  }
  return {
    x: mezcla(a.x, b.x, h), y: mezcla(a.y, b.y, h), k,
    g: mezcla(a.g, b.g, b.g > a.g ? suave(u, 0.36, 1) : suave(u, 0, 0.64)),
    foco: mezcla(a.foco, b.foco, b.foco > a.foco ? suave(t, 0.23, 0.96) : suave(t, 0, 0.58)),
  };
}

/**
 * Hacia qué lado se curva cada tramo de un camino. Alterna, para que la ida y la vuelta no se pisen, y si con esa curva pasaría
 * por encima de otra parada, se abre más. En unidades del mundo: vale para cualquier zoom.
 * @param {{ x: number, y: number }[]} nodos
 * @param {number[]} camino índices de `nodos`, en orden
 */
export function curvas(nodos, camino) {
  return camino.slice(1).map((hasta, n) => {
    const a = nodos[camino[n]], b = nodos[hasta], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1;
    const lados = n % 2 ? [-0.14, 0.15, -0.31, 0.31] : [0.15, -0.14, 0.31, -0.31];
    let mejor = lados[0], menos = Infinity;
    lados.forEach((c, i) => {
      let pisa = i * 0.4;
      for (const [j, p] of nodos.entries()) {
        if (j === camino[n] || j === hasta) continue;
        for (let t = 0.1; t < 0.95; t += 0.1) {
          const f = 2 * t * (1 - t) * c;
          if (Math.hypot(a.x + t * dx - dy * f - p.x, a.y + t * dy + dx * f - p.y) < d * 0.07) { pisa += 1; break; }
        }
      }
      if (pisa < menos) { menos = pisa; mejor = c; }
    });
    return mejor;
  });
}

// ---------- En un móvil que no llega ----------
const MUESTRA = 12, TOPE = 24; // cuántos fotogramas se miran cada vez, y a partir de qué media (ms) va a tirones
/** Cómo va el dibujo. `nivel`: 0, entero; 1, con menos detalle mientras se mueve; 2, además con menos resolución en la tierra y vuelos más cortos. */
export const marchaNueva = () => ({ nivel: 0, fija: false, n: 0, ms: 0, justos: 0 });
/** Al parar se empieza a contar otra vez. */
export const paraMarcha = (r) => { r.n = r.ms = r.justos = 0; };
/**
 * Apunta lo que ha tardado un fotograma en movimiento y, si la media no llega, recorta un nivel. Un tirón suelto no cuenta.
 * El ahorro de batería del iPhone deja el navegador en 30 imágenes por segundo: se nota en que todos duran lo mismo, y recortar no arregla nada: se vuelve a lo entero.
 */
export function anotaMarcha(r, dt) {
  if (r.fija || ++r.n <= 2) return; // los dos primeros llevan lo que tarda en arrancar
  r.ms += Math.min(dt, 80);
  if (dt > 31 && dt < 36) r.justos++;
  if (r.n < MUESTRA + 2) return;
  const media = r.ms / MUESTRA, clavado = r.justos >= MUESTRA - 1;
  r.n = 2; r.ms = r.justos = 0;
  if (media <= TOPE) return;
  if (r.nivel < 2) r.nivel++; else if (clavado) { r.nivel = 0; r.fija = true; }
}
