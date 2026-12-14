// Diseño estilo Revolut (14/12/2026, SPEC 3.2): cielo de estrellas detrás del saldo, en la pantalla del grupo.
// Las estrellas derivan hacia la izquierda (velocidad medida en el vídeo de Revolut) y algunas parpadean. Solo en tema oscuro. Con movimiento reducido, quietas.
// Como en Revolut, alrededor del saldo queda un hueco ovalado sin estrellas: se apagan poco a poco al entrar, para que el número se lea limpio.
// En tema claro y en Navidad (fechas abajo, DECISIONS.md), en vez de estrellas caen copos de nieve con el mismo hueco,
// un bosque nevado al fondo, un abeto decorado a la derecha y de vez en cuando cruza el trineo de Papá Noel por encima de «Tu saldo».
// La posición de cada estrella sale solo de la hora, así que al repintar la pantalla el cielo sigue donde estaba.

const CUANTAS = 220;
const DERIVA = 0.04;    // fracción del ancho por segundo que recorre la estrella más cercana (medido en el vídeo de Revolut)
const SUBIDA = 0.08;    // cuánto sube respecto a lo que avanza (casi en horizontal)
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
  for (const e of ESTRELLAS) {
    const avance = -s * DERIVA * (0.55 + e.fondo * 0.45); // hacia la izquierda
    const x = (((e.x + avance) % 1) + 1) % 1;
    const y = (((e.y - avance * SUBIDA) % 1) + 1) % 1;
    const px = x * ancho;
    const py = y * alto;
    const libre = h ? suave(BORDE[0], BORDE[1], Math.hypot((px - h.cx) / h.rx, (py - h.cy) / h.ry)) : 1;
    if (!libre) continue;
    d.globalAlpha = libre * e.brillo * (e.parpadea ? 1 - PARPADEO * (0.5 + 0.5 * Math.sin(s * e.ritmo + e.fase)) : 1);
    d.beginPath();
    d.arc(px, py, e.radio, 0, Math.PI * 2);
    d.fill();
  }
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
  if (lienzo && !bucle) bucle = requestAnimationFrame(paso);
}

if (typeof document !== 'undefined') {
  if (esNavidad(new Date())) document.documentElement.dataset.nieve = '';
  // Al volver a la app, o si cambia la opción de movimiento, se retoma (o se deja quieto).
  const retoma = () => lienzo && !bucle && (bucle = requestAnimationFrame(paso));
  document.addEventListener('visibilitychange', retoma);
  sinMovimiento.addEventListener?.('change', retoma);
}
