// Lo que va dibujado encima del mapa de Inicio (SPEC 3.43): las rutas de colores, sus paradas y los nombres con lo gastado.
// Todo en un lienzo: al mover el mapa no se toca la página, solo se vuelve a pintar.
import { proyecta } from './globo.js?v=0.9.45';
import { cerca, lim, mezcla, suave } from './mapa-camara.js?v=0.9.45';

/**
 * @typedef {{ x: number, y: number, nombre: string, cifra: string, color: number }} Nodo
 * @typedef {{ nodos: Nodo[], caminos: { orden: number[], curvas: number[] }[], menudos?: { x: number, y: number, color: number }[], rotulos?: Map<number, object> }} Dibujo
 */
export const COLORES = 9;
const ALTO = 44; // un nombre con su cifra
const SOLO = 28; // un nombre sin cifra

/** @param {CanvasRenderingContext2D} ctx */
export function creaPincel(ctx) {
  let m = null, dpr = 1, c = null, letra = 'system-ui';
  const anchos = new Map();
  let toques = []; // dónde ha quedado cada cosa que se puede tocar

  const color = (i) => c.paradas[i % COLORES];
  const pon = (a) => { ctx.globalAlpha = a; };
  function bola(x, y, r, relleno, borde, grosor = 1) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fillStyle = relleno; ctx.fill();
    if (borde) { ctx.lineWidth = grosor; ctx.strokeStyle = borde; ctx.stroke(); }
  }
  function capsula(x, y, w, h, relleno) {
    ctx.save();
    ctx.shadowColor = c.sombra; ctx.shadowBlur = 10 * dpr; ctx.shadowOffsetY = 3 * dpr;
    ctx.beginPath(); ctx.roundRect(x - w / 2, y - h / 2, w, h, h / 2);
    ctx.fillStyle = relleno; ctx.fill();
    ctx.restore();
  }
  const fuente = (peso, px) => `${peso} ${px}px ${letra}`;
  const F_NOMBRE = () => fuente(600, 13), F_CIFRA = () => fuente(500, 12);
  function mide(n) {
    const clave = `${n.nombre}|${n.cifra}`;
    if (!anchos.has(clave)) {
      ctx.font = F_NOMBRE();
      const a = ctx.measureText(n.nombre).width;
      ctx.font = F_CIFRA();
      anchos.set(clave, { w: Math.ceil(Math.max(a, n.cifra ? ctx.measureText(n.cifra).width : 0)) + 18, h: n.cifra ? ALTO : SOLO });
    }
    return anchos.get(clave);
  }
  /** Lo que se lee sobre el mapa lleva un borde del color del mar: así se separa de la costa. */
  function escribe(texto, x, y, tinta, conBorde) {
    if (conBorde) { ctx.strokeStyle = c.halo; ctx.lineWidth = 4; ctx.strokeText(texto, x, y); }
    ctx.fillStyle = tinta; ctx.fillText(texto, x, y);
  }

  function prepara(medidas, puntos, colores, familia) {
    m = medidas; dpr = puntos; c = colores;
    if (familia !== letra) { letra = familia; anchos.clear(); }
    toques = [];
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, m.ancho, m.alto);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  }
  const enPantalla = (v, p) => { const [x, y, z] = proyecta(v, p.x, p.y); return { x, y, z: mezcla(1, z, v.g), p }; };

  /** El mundo entero: un punto por ciudad y el nombre del último sitio. */
  function mundo(v, puntos, ultimo, alfa) {
    for (const p of puntos) {
      const a = enPantalla(v, p);
      if (a.z <= 0.04 || a.x < 0 || a.x > m.ancho || a.y < 0 || a.y > m.alto) continue;
      pon(alfa * suave(a.z, 0.04, 0.22));
      bola(a.x, a.y, 3.2, c.punto, c.puntoBorde, 1.25);
      toques.push({ x: a.x, y: a.y, iso: p.iso });
    }
    if (ultimo) {
      const a = enPantalla(v, ultimo);
      if (a.z > 0.12 && a.x > 15 && a.x < m.ancho - 15 && a.y > m.arriba + 32 && a.y < m.alto - 100) {
        pon(alfa * suave(a.z, 0.12, 0.24));
        ctx.font = F_NOMBRE();
        const w = ctx.measureText(ultimo.nombre).width + 26, x = lim(a.x, w / 2 + 10, m.ancho - w / 2 - 10);
        bola(a.x, a.y, 12, c.latido);
        bola(a.x, a.y, 5.5, c.punto, c.borde, 2);
        capsula(x, a.y - 34, w, 32, c.borde);
        escribe(ultimo.nombre, x, a.y - 34, c.tinta);
        toques.push({ x, y: a.y - 34, w, h: 44, iso: ultimo.iso });
      }
    }
    pon(1);
  }

  /** Un tramo, de una parada a la siguiente. `t`: cuánto se ha trazado ya. */
  function tramo(a, b, curva, t) {
    const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy);
    if (d < 1 || t <= 0) return;
    const mx = (a.x + b.x) / 2 - dy * curva, my = (a.y + b.y) / 2 + dx * curva;
    const en = (n) => ({ x: (1 - n) ** 2 * a.x + 2 * n * (1 - n) * mx + n * n * b.x, y: (1 - n) ** 2 * a.y + 2 * n * (1 - n) * my + n * n * b.y });
    const fin = en(t), tinte = ctx.createLinearGradient(a.x, a.y, b.x, b.y);
    tinte.addColorStop(0, color(a.p.color)); tinte.addColorStop(1, color(b.p.color));
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(mezcla(a.x, mx, t), mezcla(a.y, my, t), fin.x, fin.y);
    ctx.strokeStyle = c.funda; ctx.lineWidth = 5; ctx.stroke();
    ctx.strokeStyle = tinte; ctx.lineWidth = 2.8; ctx.stroke();
    if (d <= 68 || t <= 0.49) return;
    const q = en(0.5); // hacia dónde va
    ctx.save();
    ctx.globalAlpha *= suave(t, 0.49, 0.59);
    ctx.translate(q.x, q.y); ctx.rotate(Math.atan2(dy, dx));
    ctx.beginPath(); ctx.moveTo(-2.8, -3.6); ctx.lineTo(1.4, 0); ctx.lineTo(-2.8, 3.6);
    ctx.strokeStyle = c.borde; ctx.lineWidth = 4; ctx.stroke();
    ctx.strokeStyle = color(b.p.color); ctx.lineWidth = 2.1; ctx.stroke();
    ctx.restore();
  }

  /** Dónde va cada nombre: cerca de su punto y sin pisar otro punto, otro nombre ni, si se puede, el camino. Devuelve lo que se aparta de su punto. */
  function reparte(nodos, dibujo) {
    const cajas = new Map(), camino = [];
    for (const { orden, curvas } of dibujo.caminos) for (let i = 1; i < orden.length; i++) {
      const a = nodos[orden[i - 1]], b = nodos[orden[i]], dx = b.x - a.x, dy = b.y - a.y;
      for (let n = 1; n < 14; n++) { const t = n / 14, f = 2 * t * (1 - t) * curvas[i - 1]; camino.push({ x: a.x + t * dx - dy * f, y: a.y + t * dy + dx * f }); }
    }
    // Primero los que tienen a otro más cerca: son los que menos sitio donde elegir tienen.
    dibujo.turnos ??= dibujo.nodos.map((p, i) => [i, Math.min(...dibujo.nodos.map((q, j) => (i === j ? Infinity : Math.hypot(p.x - q.x, p.y - q.y))))]).sort((a, b) => a[1] - b[1]).map(([i]) => i);
    dibujo.turnos.forEach((i) => {
      const { x, y, p } = nodos[i];
      if (!p.nombre || x < -10 || x > m.ancho + 10 || y < m.arriba - 24 || y > m.abajo + 22) return;
      const { w, h } = mide(p), r = w / 2 + 13, d = h / 2 + 18;
      let mejor = null, menos = Infinity;
      const prueba = (dx, dy, orden) => {
        const X = lim(x + dx, w / 2 + 5, m.ancho - w / 2 - 5), Y = lim(y + dy, m.arriba + h / 2 + 2, m.abajo - h / 2);
        for (const o of cajas.values()) if (Math.abs(X - o.x) < (o.w + w) / 2 + 1 && Math.abs(Y - o.y) < (o.h + h) / 2 + 1) return;
        if (nodos.some((o) => Math.abs(X - o.x) < w / 2 + 6 && Math.abs(Y - o.y) < h / 2 + 7)) return;
        let n = orden * 0.6 + Math.hypot(X - x, Y - y) / 20;
        if (n >= menos) return;
        // Un nombre más cerca de otro punto que del suyo engaña, y su línea fina no pasa por encima de otra parada.
        const suyo = Math.hypot(X - x, Y - y), L = suyo || 1;
        nodos.forEach((o, j) => {
          if (j === i) return;
          if (Math.hypot(X - o.x, Y - o.y) < suyo * 1.1) n += 7;
          const t = ((o.x - x) * (X - x) + (o.y - y) * (Y - y)) / (L * L);
          if (t > 0 && t < 1 && Math.abs((o.x - x) * (Y - y) - (o.y - y) * (X - x)) / L < 9) n += 5;
        });
        if (n >= menos) return;
        let pisa = 0;
        for (const z of camino) if (Math.abs(X - z.x) < w / 2 && Math.abs(Y - z.y) < h / 2 - 2) pisa++;
        if (pisa) n += 2.4 + pisa * 0.8;
        if (n < menos) { menos = n; mejor = { x: X, y: Y, w, h, dx: X - x, dy: Y - y }; }
      };
      const lados = [[0, -d], [0, d], [r, 0], [-r, 0], [r - 8, -d], [-r + 8, d], [-r + 8, -d], [r - 8, d], [0, -74], [0, 74], [r, -73], [-r, 73], [-r, -73], [r, 73]];
      // El lado en que ya está va primero y con ventaja: un nombre no salta de sitio por mover el mapa un poco.
      const antes = dibujo.rotulos?.get(i);
      if (antes) prueba(antes.quiereX, antes.quiereY, -0.8);
      for (let j = 0; j < lados.length && menos >= 2.8; j++) prueba(...lados[j], j);
      if (!mejor) for (let dy = -100; dy <= 100; dy += 20) for (let dx = -120; dx <= 120; dx += 20) prueba(dx, dy, 15);
      if (mejor) cajas.set(i, mejor);
    });
    return cajas;
  }

  /**
   * Las rutas y las paradas de lo que se está viendo.
   * @param {Dibujo} dibujo
   * @param {{ alfa: number, trazo: number, foco: number, elegida: number, pulso: number, destino: object|null, saliendo?: boolean, dt: number }} o
   *   `trazo`: de 0 a 1, cuánto camino se ha dibujado; `destino`: la cámara a la que se vuela (los nombres se colocan para ella y no saltan al llegar)
   * @returns {boolean} si algún nombre se sigue moviendo
   */
  function ruta(v, dibujo, o) {
    const nodos = dibujo.nodos.map((p) => enPantalla(v, p));
    const meta = o.destino ? dibujo.nodos.map((p) => ({ p, x: m.cx + (cerca(p.x, o.destino.x) - o.destino.x) * o.destino.k, y: m.cy + (p.y - o.destino.y) * o.destino.k })) : nodos;
    const rotulos = (dibujo.rotulos ??= new Map());
    let mueve = false;
    if (!o.saliendo) {
      const cajas = reparte(meta, dibujo), s = o.dt ? 1 - Math.exp(-o.dt / 70) : 1; // sin movimiento (`dt` 0), al sitio de una vez
      for (const [i, q] of cajas) {
        const r = rotulos.get(i);
        if (!r) { rotulos.set(i, { dx: q.dx, dy: q.dy, a: 0, w: q.w, h: q.h, quiereX: q.dx, quiereY: q.dy, ve: true }); continue; }
        Object.assign(r, { quiereX: q.dx, quiereY: q.dy, ve: true });
      }
      for (const [i, r] of rotulos) {
        if (!cajas.has(i)) r.ve = false;
        r.dx = mezcla(r.dx, r.quiereX, s); r.dy = mezcla(r.dy, r.quiereY, s);
      }
    }
    for (const q of dibujo.menudos ?? []) {
      const a = enPantalla(v, q);
      pon(o.alfa * 0.85);
      if (a.z > 0) bola(a.x, a.y, 2.6, color(q.color), c.borde, 1);
    }
    pon(o.alfa);
    for (const { orden, curvas } of dibujo.caminos) for (let i = 1; i < orden.length; i++) tramo(nodos[orden[i - 1]], nodos[orden[i]], curvas[i - 1], lim(o.trazo * (orden.length - 1) - i + 1, 0, 1));
    const deNombre = o.alfa * (o.saliendo ? 1 : suave(o.foco, 0.58, 0.94)), deCifra = o.saliendo ? 1 : suave(o.foco, 0.73, 0.99);
    const puestos = [];
    for (const [i, r] of rotulos) {
      const a = nodos[i], x = a.x + r.dx, y = a.y + r.dy;
      // Al acercarse, los puntos aún están juntos: un nombre sale cuando ya no tapa nada.
      const libre = r.ve && !puestos.some((q) => Math.abs(q.x - x) < (q.r.w + r.w) / 2 && Math.abs(q.y - y) < (q.r.h + r.h) / 2) && !nodos.some((n) => Math.abs(n.x - x) < r.w / 2 + 2 && Math.abs(n.y - y) < r.h / 2 + 4);
      const quiere = libre || (o.saliendo && r.a > 0) ? 1 : 0;
      r.a = o.dt ? mezcla(r.a, quiere, 1 - Math.exp(-o.dt / 60)) : quiere;
      if (Math.abs(r.a - quiere) < 0.02) r.a = quiere;
      if (r.a !== quiere || Math.abs(r.dx - r.quiereX) + Math.abs(r.dy - r.quiereY) > 0.4) mueve = true;
      if (r.a > 0) puestos.push({ i, r, a, x, y });
    }
    for (const { r, a, x, y } of puestos) { // la línea fina de un nombre que ha quedado lejos de su punto
      const dx = a.x - x, dy = a.y - y, f = Math.min(1, (r.w / 2 + 1) / Math.max(0.1, Math.abs(dx)), (r.h / 2 + 1) / Math.max(0.1, Math.abs(dy)));
      if (Math.hypot(dx, dy) * (1 - f) <= 12) continue;
      pon(deNombre * r.a);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(x + dx * f, y + dy * f);
      ctx.strokeStyle = c.guia; ctx.lineWidth = 1; ctx.stroke();
    }
    for (const { i, r, a, x, y } of puestos) {
      const si = !o.saliendo && i === o.elegida, conCifra = !!a.p.cifra;
      pon(deNombre * r.a);
      if (si) capsula(x, y, r.w, r.h - 1, c.tinta);
      ctx.font = F_NOMBRE();
      escribe(a.p.nombre, x, conCifra ? y - 7 : y, si ? c.borde : c.tinta, !si);
      if (conCifra) {
        pon(deNombre * r.a * deCifra);
        ctx.font = F_CIFRA();
        escribe(a.p.cifra, x, y + 9, si ? c.borde : c.tinta2, !si);
      }
      if (!o.saliendo && o.foco > 0.67) toques.push({ x, y, w: r.w, h: Math.max(44, r.h), i });
    }
    pon(o.alfa);
    nodos.forEach(({ x, y, p }, i) => {
      if (x < -20 || y < -20 || x > m.ancho + 20 || y > m.alto + 20) return;
      const si = !o.saliendo && i === o.elegida, tinte = color(p.color);
      ctx.save(); ctx.globalAlpha *= si ? 0.26 : 0.19; bola(x, y, si ? 16 + o.pulso * 7 : 11, tinte); ctx.restore();
      ctx.save(); ctx.shadowColor = c.sombra; ctx.shadowOffsetY = dpr; ctx.shadowBlur = 4 * dpr; bola(x, y, si ? 8 : 6, tinte, c.borde, 2.3); ctx.restore();
      if (si) bola(x, y, 2.4, c.borde);
      if (!o.saliendo) toques.push({ x, y, i });
    });
    pon(1);
    return mueve;
  }

  /** Lo que hay bajo un dedo: primero un nombre, después el punto más cercano a menos de 22 px. */
  function tocado(x, y) {
    const nombre = toques.find((t) => t.w && Math.abs(t.x - x) < t.w / 2 && Math.abs(t.y - y) < t.h / 2);
    if (nombre) return nombre;
    const lejos = (t) => Math.hypot(t.x - x, t.y - y);
    return toques.filter((t) => !t.w && lejos(t) < 22).sort((a, b) => lejos(a) - lejos(b))[0] ?? null;
  }
  return { prepara, mundo, ruta, tocado, olvida: () => anchos.clear(), toques: () => toques };
}
