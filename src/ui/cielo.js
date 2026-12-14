// Diseño estilo Revolut (14/12/2026, SPEC 3.2): cielo de estrellas detrás del saldo, en la pantalla del grupo.
// Las estrellas giran despacio alrededor del saldo, como una galaxia vista un poco de lado, y las cercanas se unen con líneas
// finas (constelaciones) solo donde pasa el dedo o la onda que sale al tocar; en reposo no hay líneas. Arrastrar de lado hace girar la galaxia, que frena sola.
// Elegido por Luis el 14/12/2026 (mezcla 3 «Constelaciones ocultas» de docs/propuestas/estrellas-modo-oscuro.html). Solo en tema oscuro. Con movimiento reducido, quietas.
// Como en Revolut, alrededor del saldo queda un hueco ovalado sin estrellas: se apagan poco a poco al entrar, para que el número se lea limpio.
// En tema claro y en Navidad (fechas abajo, DECISIONS.md), en vez de estrellas caen copos de nieve con el mismo hueco,
// un bosque nevado al fondo, un abeto decorado a la derecha y de vez en cuando cruza el trineo de Papá Noel por encima de «Tu saldo».
// La posición de cada estrella sale solo de la hora, así que al repintar la pantalla el cielo sigue donde estaba.

const CUANTAS = 220;
const GIRO = 0.05;      // rad/s de una estrella a 100 px del centro; las de más lejos, más despacio
const APLANADO = 0.5;   // la órbita es una elipse: alto = ancho × APLANADO
const ORBITA = [70, 300]; // px: radio mínimo y lo que se le suma como máximo
const LINEA = { hasta: 58, alfa: 0.45, ancho: 0.6 }; // constelaciones: distancia máxima entre estrellas, opacidad cuando se encienden y grosor
const RASTRO = { radio: 110, dura: 2.5 }; // px alrededor del dedo donde se encienden y segundos que tardan en apagarse
const ONDA = { vel: 240, hasta: 420, grosor: 28 }; // px/s, radio final y ancho de la franja que ilumina
const EMPUJE = { porPx: 0.012, max: 4, frena: 0.25 }; // giro extra (rad/s) por px arrastrado, tope, y lo que queda tras 1 s
const PARPADEO = 0.7;   // cuánto baja el brillo de una estrella que parpadea
const MARGEN_X = 26;    // px que el hueco sobresale a los lados del texto del saldo
const MARGEN_Y = 18;    // y por arriba y por abajo
const NAVIDAD = ['2026-12-14', '2027-01-06']; // días en que nieva en tema claro, ambos incluidos (pedido por Luis)
const COPOS = 110;     // cuántas de las estrellas se usan como copos
const CAIDA = 0.06;    // fracción del alto por segundo que cae el copo más cercano
const VAIVEN = 6;      // px que se mece a cada lado
const TRINEO = { cada: 25, dura: 7, empieza: 2 }; // segundos: cada cuánto pasa, cuánto tarda en cruzar y cuándo pasa la primera vez
const ESCALA_TRINEO = 0.8; // el dibujo del trineo (120 × 44) se pinta a este tamaño
const ALTO_ARBOL = 140;  // px de alto del abeto decorado
const BORDE = [0.85, 1.15]; // las estrellas empiezan a apagarse al 115 % del óvalo y desaparecen al 85 %

// Números al azar repetibles: el mismo cielo en cada visita.
function azar(semilla) {
  let s = semilla >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

const r = azar(20261214);
const ESTRELLAS = Array.from({ length: CUANTAS }, () => {
  const fondo = r(); // 0 lejos (pequeña, tenue, lenta) … 1 cerca
  // Como en Revolut: unas pocas grandes y claras, muchas diminutas y tenues, casi ninguna a medio brillo.
  const grande = fondo > 0.82;
  return {
    x: r(), y: r(), fondo,
    radio: grande ? 1 + (fondo - 0.82) * 4 : 0.45 + fondo * 0.35,
    brillo: grande ? 1 : 0.32 + fondo * 0.4,
    fase: r() * Math.PI * 2, ritmo: 1 + r() * 2, parpadea: r() < 0.3,
    angulo: r() * Math.PI * 2, giro: 0.6 + r() * 0.8, orbita: ORBITA[0] + Math.pow(r(), 0.8) * ORBITA[1],
  };
});

const sinMovimiento = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
let lienzo = null;
let bucle = 0;

/** ¿Nieva en esta fecha? Del primer al último día de NAVIDAD, según el día local. */
export function esNavidad(fecha) {
  const p = (n) => String(n).padStart(2, '0');
  const dia = `${fecha.getFullYear()}-${p(fecha.getMonth() + 1)}-${p(fecha.getDate())}`;
  return dia >= NAVIDAD[0] && dia <= NAVIDAD[1];
}

const suave = (a, b, v) => {
  const q = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return q * q * (3 - 2 * q);
};

// El óvalo libre: rodea «Tu saldo», la cifra y la línea del total, medido en la pantalla (se adapta al largo del importe).
function hueco(c) {
  const textos = c.parentElement?.querySelectorAll('.heroe > :not(.acciones)');
  if (!textos?.length) return null;
  const base = c.getBoundingClientRect();
  let iz = Infinity, de = -Infinity, ar = Infinity, ab = -Infinity;
  for (const el of textos) {
    const b = el.getBoundingClientRect();
    if (!b.width) continue;
    // El ancho es el del texto, no el de la caja (que ocupa toda la fila).
    const rango = document.createRange();
    rango.selectNodeContents(el);
    const t = rango.getBoundingClientRect();
    iz = Math.min(iz, t.left); de = Math.max(de, t.right); ar = Math.min(ar, b.top); ab = Math.max(ab, b.bottom);
  }
  if (iz === Infinity) return null;
  return { cx: (iz + de) / 2 - base.left, cy: (ar + ab) / 2 - base.top, rx: (de - iz) / 2 + MARGEN_X, ry: (ab - ar) / 2 + MARGEN_Y };
}

function pinta(t) {
  const c = lienzo;
  const ancho = c.clientWidth;
  const alto = c.clientHeight;
  if (!ancho || !alto) return; // oculto (tema claro)
  const escala = Math.min(3, globalThis.devicePixelRatio || 1);
  if (c.width !== Math.round(ancho * escala) || c.height !== Math.round(alto * escala)) {
    c.width = Math.round(ancho * escala);
    c.height = Math.round(alto * escala);
  }
  const d = c.getContext('2d');
  d.setTransform(escala, 0, 0, escala, 0, 0);
  d.clearRect(0, 0, ancho, alto);
  d.fillStyle = getComputedStyle(c).color; // el color de las estrellas viene de tokens.css (--estrella)
  const s = t / 1000;
  const h = hueco(c);
  if (document.documentElement.dataset.tema === 'claro') return nieva(d, s, ancho, alto, h, c);
  galaxia(d, s, h);
}

// Dibujos de la escena (SVG propios en iconos/navidad/). Se cargan la primera vez que nieva.
const DIBUJOS = {};
function dibujo(nombre) {
  let img = DIBUJOS[nombre];
  if (!img) {
    img = DIBUJOS[nombre] = new Image();
    img.src = `iconos/navidad/${nombre}.svg`;
  }
  return img.complete && img.naturalWidth ? img : null;
}

// Escena de invierno (SPEC 3.2): bosque nevado al fondo a la altura de los botones, abeto decorado a la derecha,
// el trineo que cruza de vez en cuando con su estela y, delante de todo, los copos.
function nieva(d, s, ancho, alto, h, c) {
  const acciones = c.parentElement?.querySelector('.heroe .acciones');
  const suelo = acciones ? acciones.getBoundingClientRect().bottom - c.getBoundingClientRect().top + 26 : alto * 0.7;
  d.globalAlpha = 1;
  const bosque = dibujo('bosque');
  if (bosque) {
    const k = ancho / 400; // el dibujo mide 400 × 170 y su suelo está en y = 150
    d.globalAlpha = 0.72; // de fondo, para que los nombres de los botones se lean bien
    d.drawImage(bosque, 0, suelo - 150 * k, ancho, 170 * k);
    d.globalAlpha = 1;
  }
  const arbol = dibujo('arbol');
  if (arbol) {
    const k = ALTO_ARBOL / 150; // 90 × 150, la base en y = 141
    d.drawImage(arbol, ancho - 90 * k + 10, suelo - 141 * k, 90 * k, 150 * k);
  }
  if (h && !sinMovimiento.matches) trineo(d, s, ancho, h);
  copos(d, s, ancho, alto, h, getComputedStyle(c).getPropertyValue('--copo-sombra'));
}

// El trineo cruza de derecha a izquierda entre la cabecera y «Tu saldo», con los renos al galope y una estela de destellos.
function trineo(d, s, ancho, h) {
  const ciclo = (s - TRINEO.empieza) % TRINEO.cada;
  if (ciclo < 0 || ciclo > TRINEO.dura + 1) return;
  const k = ESCALA_TRINEO; // el dibujo mide 120 × 44 y los patines están en y = 34
  const encima = h.cy - h.ry + MARGEN_Y - 3; // los patines, unos px por encima de «Tu saldo»
  const donde = (t) => {
    const q = (t - TRINEO.empieza) % TRINEO.cada / TRINEO.dura;
    return { x: ancho + 12 - q * (ancho + 120 * k + 24), y: encima - 34 * k - Math.sin(q * Math.PI) * 3 + Math.sin(t * 5) * 0.8 };
  };
  // Estela: destellos dorados y blancos que deja la parte de atrás del trineo y se apagan.
  for (let i = 1; i <= 26; i++) {
    const t = s - i * 0.045;
    const cicloT = (t - TRINEO.empieza) % TRINEO.cada;
    if (cicloT < 0 || cicloT > TRINEO.dura) continue;
    const p = donde(t);
    const azar = Math.sin(i * 12.9898) * 43758.5453;
    const j = azar - Math.floor(azar);
    d.globalAlpha = (1 - i / 27) * 0.85;
    d.fillStyle = i % 3 ? '#F2C14E' : '#FFFFFF';
    d.beginPath();
    d.arc(p.x + 112 * k + i * 1.2, p.y + 30 * k + (j - 0.5) * 10 + i * 0.25, 0.5 + j * 1.3, 0, Math.PI * 2);
    d.fill();
  }
  if (ciclo > TRINEO.dura) return;
  const p = donde(s);
  const img = dibujo(`trineo-${Math.floor(s / 0.12) % 2}`);
  if (!img) return;
  d.globalAlpha = 1;
  d.drawImage(img, p.x, p.y, 120 * k, 44 * k);
}

// Estado de los gestos sobre el cielo oscuro.
const ondas = [];
const rastro = []; // por dónde ha pasado el dedo: { x, y, t }
let empuje = 0;   // giro extra que da el dedo, en rad/s; frena solo
let girado = 0;   // ángulo acumulado por ese giro extra
let antes = 0;    // hora del fotograma anterior, en s

// Órbita y constelaciones. Sin hueco (no hay saldo en pantalla) gira alrededor del centro de arriba.
function galaxia(d, s, h) {
  const c = lienzo;
  const dt = antes ? Math.min(0.05, s - antes) : 0;
  antes = s;
  girado += empuje * dt;
  empuje *= Math.pow(EMPUJE.frena, dt);
  while (rastro.length && (s - rastro[0].t > RASTRO.dura || rastro.length > 120)) rastro.shift();
  const cx = h ? h.cx : c.clientWidth / 2;
  const cy = h ? h.cy : c.clientHeight / 3;
  const quieto = sinMovimiento.matches;
  const puntos = [];
  for (const e of ESTRELLAS) {
    const w = quieto ? 0 : (GIRO * e.giro) / Math.sqrt(e.orbita / 100);
    const a = e.angulo + s * w + girado * (120 / e.orbita);
    const px = cx + Math.cos(a) * e.orbita;
    const py = cy + Math.sin(a) * e.orbita * APLANADO;
    const libre = h ? suave(BORDE[0], BORDE[1], Math.hypot((px - h.cx) / h.rx, (py - h.cy) / h.ry)) : 1;
    if (!libre) continue;
    let luz = 0; // lo que la ilumina una onda al pasar
    for (const o of ondas) luz += Math.max(0, 1 - Math.abs(Math.hypot(px - o.x, py - o.y) - o.r) / ONDA.grosor) * (1 - o.r / ONDA.hasta);
    let cerca = 0; // lo que la enciende el rastro del dedo
    for (const q of rastro) cerca = Math.max(cerca, (1 - Math.hypot(px - q.x, py - q.y) / RASTRO.radio) * (1 - (s - q.t) / RASTRO.dura));
    const lado = 0.75 + 0.25 * Math.sin(a); // las de la parte de atrás, algo más tenues: parece un disco
    const brillo = e.brillo * (e.parpadea && !quieto ? 1 - PARPADEO * (0.5 + 0.5 * Math.sin(s * e.ritmo + e.fase)) : 1);
    puntos.push({ px, py, libre, luz, cerca, e, alfa: libre * (brillo * lado + luz + cerca * 0.3) });
  }
  // Líneas entre estrellas medianas y grandes que quedan cerca, solo donde las enciende el dedo o una onda.
  d.strokeStyle = d.fillStyle;
  d.lineWidth = LINEA.ancho;
  for (const p of puntos) p.cerca = Math.max(0, p.cerca);
  const unibles = puntos.filter((p) => p.e.fondo > 0.55 && p.libre > 0.05);
  for (let i = 0; i < unibles.length; i++) {
    const p = unibles[i];
    for (let j = i + 1; j < unibles.length; j++) {
      const q = unibles[j];
      const dx = p.px - q.px, dy = p.py - q.py;
      if (Math.abs(dx) > LINEA.hasta || Math.abs(dy) > LINEA.hasta) continue;
      const dist = Math.hypot(dx, dy);
      if (dist > LINEA.hasta) continue;
      const enciende = (p.luz + q.luz) * 1.5 + Math.min(p.cerca, q.cerca) * 2.2;
      if (enciende < 0.02) continue;
      d.globalAlpha = Math.min(1, (1 - dist / LINEA.hasta) * LINEA.alfa * Math.min(p.libre, q.libre) * enciende);
      d.beginPath();
      d.moveTo(p.px, p.py);
      d.lineTo(q.px, q.py);
      d.stroke();
    }
  }
  for (const p of puntos) {
    d.globalAlpha = Math.min(1, p.alfa);
    d.beginPath();
    d.arc(p.px, p.py, p.e.radio * (1 + p.luz * 0.8 + Math.max(0, p.cerca) * 0.3), 0, Math.PI * 2);
    d.fill();
  }
  // Las ondas: un anillo muy tenue que se abre.
  for (let i = ondas.length - 1; i >= 0; i--) {
    const o = ondas[i];
    o.r += ONDA.vel * dt;
    if (o.r > ONDA.hasta) { ondas.splice(i, 1); continue; }
    d.globalAlpha = 0.18 * (1 - o.r / ONDA.hasta);
    d.lineWidth = 1;
    d.beginPath();
    d.arc(o.x, o.y, o.r, 0, Math.PI * 2);
    d.stroke();
  }
  d.globalAlpha = 1;
}

// ¿El dedo está sobre el cielo oscuro, fuera de botones y del borde izquierdo (volver)?
function sobreCielo(ev) {
  if (!lienzo?.isConnected || sinMovimiento.matches || document.documentElement.dataset.tema === 'claro') return null;
  if (!lienzo.parentElement.contains(ev.target) || ev.target.closest('button, a, input, .row, .card') || ev.clientX < 30) return null;
  const b = lienzo.getBoundingClientRect();
  const x = ev.clientX - b.left, y = ev.clientY - b.top;
  return y >= 0 && y < b.height * 0.8 ? { x, y } : null;
}

// Copos: caen despacio meciéndose; los cercanos, más grandes y rápidos, y unos pocos muy cerca, grandes y desenfocados.
function copos(d, s, ancho, alto, h, sombra) {
  d.fillStyle = '#FFFFFF';
  for (let i = 0; i < COPOS; i++) {
    const e = ESTRELLAS[i];
    const y = (((e.y + s * CAIDA * (0.45 + e.fondo * 0.55)) % 1) + 1) % 1;
    const px = e.x * ancho + Math.sin(s * (0.5 + e.ritmo * 0.3) + e.fase) * VAIVEN * (0.5 + e.fondo);
    const py = y * alto;
    const libre = h ? suave(BORDE[0], BORDE[1], Math.hypot((px - h.cx) / h.rx, (py - h.cy) / h.ry)) : 1;
    if (!libre) continue;
    if (e.fondo > 0.93) {
      // desenfocado: un círculo grande de borde suave, sin sombra
      const r = 5 + (e.fondo - 0.93) * 60;
      const g = d.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgb(255 255 255 / .55)');
      g.addColorStop(1, 'rgb(255 255 255 / 0)');
      d.globalAlpha = libre;
      d.fillStyle = g;
      d.beginPath();
      d.arc(px, py, r, 0, Math.PI * 2);
      d.fill();
      d.fillStyle = '#FFFFFF';
      continue;
    }
    d.shadowColor = sombra;
    d.shadowBlur = 3;
    d.globalAlpha = libre * (0.75 + e.fondo * 0.25);
    d.beginPath();
    d.arc(px, py, 1 + e.fondo * 1.8, 0, Math.PI * 2);
    d.fill();
  }
  d.shadowBlur = 0;
}

function paso(t) {
  bucle = 0;
  if (!lienzo?.isConnected) return (lienzo = null);
  pinta(t);
  if (!sinMovimiento.matches && !document.hidden) bucle = requestAnimationFrame(paso);
}

/** Enciende el cielo que haya en `raiz` (un `canvas.cielo`). Se llama tras cada repintado de la pantalla. */
export function enciendeCielo(raiz) {
  lienzo = raiz?.querySelector('canvas.cielo') ?? null;
  if (lienzo) marcaBajada(lienzo.parentElement);
  if (lienzo && !bucle) bucle = requestAnimationFrame(paso);
}

// Arriba del todo el cielo llega al borde de la pantalla; al bajar, la pantalla lleva .bajada y vuelve
// el fundido bajo la hora (app.css).
const BAJADA = 8; // px desplazados a partir de los que hay algo que fundir
function marcaBajada(lista) {
  lista?.closest?.('.view')?.classList.toggle('bajada', lista.scrollTop > BAJADA);
}

if (typeof document !== 'undefined') {
  let arrastre = null;
  document.addEventListener('pointerdown', (ev) => {
    const p = sobreCielo(ev);
    if (!p) return;
    if (ev.pointerType === 'mouse') ev.preventDefault(); // con ratón, arrastrar no selecciona el texto del saldo
    ondas.push({ x: p.x, y: p.y, r: 0 });
    if (ondas.length > 4) ondas.shift();
    arrastre = { x: ev.clientX };
    rastro.push({ ...p, t: antes });
  });
  document.addEventListener('pointermove', (ev) => {
    if (!arrastre) return;
    empuje = Math.max(-EMPUJE.max, Math.min(EMPUJE.max, empuje + (ev.clientX - arrastre.x) * EMPUJE.porPx));
    arrastre.x = ev.clientX;
    const b = lienzo?.getBoundingClientRect();
    if (b) rastro.push({ x: ev.clientX - b.left, y: ev.clientY - b.top, t: antes });
  });
  document.addEventListener('scroll', (ev) => {
    if (ev.target?.classList?.contains('con-cielo')) marcaBajada(ev.target);
  }, { capture: true, passive: true });
  const suelta = () => { arrastre = null; };
  document.addEventListener('pointerup', suelta);
  document.addEventListener('pointercancel', suelta);
  if (esNavidad(new Date())) document.documentElement.dataset.nieve = '';
  // Al volver a la app, o si cambia la opción de movimiento, se retoma (o se deja quieto).
  const retoma = () => lienzo && !bucle && (bucle = requestAnimationFrame(paso));
  document.addEventListener('visibilitychange', retoma);
  sinMovimiento.addEventListener?.('change', retoma);
}
