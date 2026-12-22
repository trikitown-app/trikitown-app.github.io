// El dibujo del mapa del mundo en un lienzo (canvas). Antes era un SVG con máscaras y, al moverlo, Safari tenía que
// rehacerlo entero en cada fotograma: en el iPhone iba a tirones (22/12/2026). Aquí cada fotograma pinta solo los países
// que se ven y con el detalle que se nota a ese zoom.

/** Detalle del contorno según el zoom: hasta qué `k` vale y cuánto puede desviarse, en unidades del mundo (menos de un píxel).
 *  El primero solo se usa en ligero, mientras se mueve en un móvil lento. */
const DETALLES = [{ hasta: 0, salto: 0.9 }, { hasta: 1.5, salto: 0.5 }, { hasta: 3.5, salto: 0.22 }, { hasta: 9, salto: 0.09 }];
const ANCHO_MUNDO = 1000;

/** Las partes de un país como listas de puntos [x, y, x, y…]: cada una empieza en «M x,y» y sigue con trazos relativos. */
export function puntosDe(d) {
  const out = [];
  for (const t of String(d ?? '').split('M')) {
    const n = (t.match(/-?\d*\.?\d+/g) ?? []).map(Number);
    if (n.length < 2) continue;
    const p = [n[0], n[1]];
    for (let i = 2; i + 1 < n.length; i += 2) p.push(p[i - 2] + n[i], p[i - 1] + n[i + 1]);
    out.push(p);
  }
  return out;
}

/** El mismo contorno con menos puntos: se saltan los que están a menos de `salto` del último que queda. */
export function aligera(p, salto) {
  const out = [p[0], p[1]];
  for (let i = 2; i < p.length; i += 2) {
    const n = out.length;
    if (Math.abs(p[i] - out[n - 2]) + Math.abs(p[i + 1] - out[n - 1]) >= salto) out.push(p[i], p[i + 1]);
  }
  return out;
}

let preparado = null; // { de, paises: Map, tierra: Path2D[] }
/** Lee el dibujo del mundo una sola vez: por país, su caja y su contorno en cada detalle; y toda la tierra junta, para verla de lejos. */
export function preparaMundo(mundo) {
  if (preparado?.de === mundo) return preparado;
  const paises = new Map();
  const tierra = DETALLES.map(() => new Path2D());
  for (const iso in mundo) {
    const partes = puntosDe(mundo[iso][0]);
    const c = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
    for (const p of partes) for (let i = 0; i < p.length; i += 2) {
      c.x0 = Math.min(c.x0, p[i]); c.x1 = Math.max(c.x1, p[i]);
      c.y0 = Math.min(c.y0, p[i + 1]); c.y1 = Math.max(c.y1, p[i + 1]);
    }
    const trazos = DETALLES.map(({ salto }, j) => {
      const t = new Path2D();
      for (const p of partes) {
        const q = aligera(p, salto);
        if (q.length < 6) { if (p.length < 6) continue; q.push(p[2], p[3], p[4], p[5]); } // una isla pequeña no desaparece
        for (const destino of [t, tierra[j]]) {
          destino.moveTo(q[0], q[1]);
          for (let i = 2; i < q.length; i += 2) destino.lineTo(q[i], q[i + 1]);
          destino.closePath();
        }
      }
      return t;
    });
    paises.set(iso, { ...c, trazos, partes, entero: null, d: mundo[iso][0] }); // `partes`: para el globo (globo.js)
  }
  preparado = { de: mundo, paises, tierra };
  return preparado;
}

const detalleDe = (k) => DETALLES.findIndex((x) => k <= x.hasta); // -1: el contorno entero
const trazoDe = (p, j) => (j < 0 ? (p.entero ??= new Path2D(p.d)) : p.trazos[j]);

let prueba = null;
/** País que hay en un punto del mundo, o undefined si es mar. */
export function paisEnMundo(m, x, y) {
  prueba ??= document.createElement('canvas').getContext('2d');
  for (const [iso, p] of m.paises) {
    if (x < p.x0 || x > p.x1 || y < p.y0 || y > p.y1) continue;
    if (prueba.isPointInPath(trazoDe(p, -1), x, y)) return iso;
  }
}

/** Los colores del mapa, ya resueltos: un lienzo no entiende las variables de CSS. */
export function coloresMapa(raiz) {
  const s = document.createElement('i');
  s.hidden = true;
  raiz.append(s);
  const lee = (v) => { s.style.color = `var(--${v})`; return getComputedStyle(s).color; };
  const c = Object.fromEntries(['tierra', 'costa', 'mio', 'mio-costa', 'mio-halo', 'mio-toca', 'mio-tinta', 'relleno', 'globo-mar', 'globo-luz', 'globo-tierra', 'globo-aire', 'globo-red', 'globo-sombra'].map((v) => [v, lee(v)]));
  s.remove();
  return c;
}

/** Dónde caen en la pantalla las copias del mundo que se ven: el mapa da la vuelta de lado a lado. */
function copias(cam, ancho) {
  const vuelta = ANCHO_MUNDO * cam.k, out = [];
  for (let x = ((cam.x % vuelta) + vuelta) % vuelta - vuelta; x < ancho; x += vuelta) out.push(x);
  return out;
}

/**
 * Pinta tierra, costas y mis países.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ m: object, cam: { k: number, x: number, y: number }, ancho: number, alto: number, dpr: number, c: Record<string, string>,
 *   mios: string[], alfa: (iso: string) => number, toca?: string|null }} v `alfa`: de 0 a 1, para los países que acaban de iluminarse
 */
export function pintaMundo(ctx, { m, cam, ancho, alto, dpr, c, mios, alfa, toca = null, ligero = false }) {
  const { k } = cam;
  let j = detalleDe(k);
  if (ligero) j = (j < 0 ? DETALLES.length : j) - 1;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.lineJoin = 'round';
  for (const x of copias(cam, ancho)) {
    ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * cam.y);
    const margen = 8 / k; // lo que sobresale el halo
    const ve = { x0: -x / k - margen, y0: -cam.y / k - margen, x1: (ancho - x) / k + margen, y1: (alto - cam.y) / k + margen };
    const seVe = (p) => p.x1 > ve.x0 && p.x0 < ve.x1 && p.y1 > ve.y0 && p.y0 < ve.y1;
    ctx.fillStyle = c.tierra;
    ctx.strokeStyle = c.costa;
    ctx.lineWidth = 0.6 / k;
    if (j >= 0 && k <= DETALLES[1].hasta) { ctx.fill(m.tierra[j]); if (!ligero) ctx.stroke(m.tierra[j]); } else for (const p of m.paises.values()) {
      if (!seVe(p)) continue;
      const t = trazoDe(p, j);
      ctx.fill(t);
      if (!ligero) ctx.stroke(t);
    }
    const a = mios.map((iso) => [iso, m.paises.get(iso)]).filter(([, p]) => p && seVe(p));
    // Primero todos los halos y después los países, para que el halo de uno no manche al vecino.
    ctx.strokeStyle = c['mio-halo'];
    ctx.lineWidth = 9 / k;
    for (const [iso, p] of a) { ctx.globalAlpha = alfa(iso); ctx.stroke(trazoDe(p, j)); }
    ctx.strokeStyle = c['mio-costa'];
    ctx.lineWidth = 0.8 / k;
    for (const [iso, p] of a) {
      ctx.globalAlpha = alfa(iso);
      ctx.fillStyle = iso === toca ? c['mio-toca'] : c.mio;
      const t = trazoDe(p, j);
      ctx.fill(t);
      ctx.stroke(t);
    }
    ctx.globalAlpha = 1;
  }
}

/**
 * Pinta los caminos de los viajes y los puntos de las ciudades. Bajo cada nombre el camino se apaga, con el borde suave,
 * como en un mapa impreso.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ cam: { k: number, x: number, y: number }, ancho: number, alto: number, dpr: number, c: Record<string, string>,
 *   rutas: { trazo: Path2D, x0: number, y0: number, x1: number, y1: number }[], fuerza: number,
 *   huecos: { x: number, y: number, w: number, h: number }[],
 *   puntos: { x: number, y: number, r: number, color: string, alfa: number }[] }} v
 *   `rutas`, en unidades del mundo; `huecos` y `puntos`, en píxeles de la pantalla
 */
export function pintaCaminos(ctx, { cam, ancho, alto, dpr, c, rutas, fuerza, huecos, puntos }) {
  const { k } = cam;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  if (fuerza > 0) {
    ctx.strokeStyle = c['mio-tinta'];
    ctx.lineCap = ctx.lineJoin = 'round';
    ctx.globalAlpha = fuerza;
    ctx.lineWidth = 2 / k;
    ctx.setLineDash([5 / k, 5 / k]);
    for (const x of copias(cam, ancho)) {
      ctx.setTransform(dpr * k, 0, 0, dpr * k, dpr * x, dpr * cam.y);
      for (const r of rutas) if (r.x1 * k + x > 0 && r.x0 * k + x < ancho && r.y1 * k + cam.y > 0 && r.y0 * k + cam.y < alto) ctx.stroke(r.trazo);
    }
    ctx.setLineDash([]);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    for (const [mas, a] of [[3, 0.35], [1.5, 0.5], [0, 1]]) {
      ctx.globalAlpha = a;
      ctx.beginPath();
      for (const h of huecos) redondo(ctx, h.x - mas, h.y - mas, h.w + 2 * mas, h.h + 2 * mas, 6 + mas);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  for (const p of puntos) {
    ctx.globalAlpha = p.alfa;
    ctx.fillStyle = c.mio;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r * 1.45, 0, 7);
    ctx.fill();
    ctx.fillStyle = c[p.color];
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, 7);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

/** Un rectángulo de esquinas redondas en el trazo actual (`roundRect` no está en los iPhone con iOS 15). */
function redondo(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}
