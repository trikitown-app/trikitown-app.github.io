// Diseño estilo Revolut (14/12/2026, SPEC 3.2): cielo de estrellas detrás del saldo, en la pantalla del grupo.
// Las estrellas giran despacio alrededor del saldo, como una galaxia vista un poco de lado, y las cercanas se unen con líneas
// finas (constelaciones) solo donde pasa el dedo o la onda que sale al tocar; en reposo no hay líneas. Arrastrar de lado hace girar la galaxia, que frena sola.
// Elegido por Luis el 14/12/2026 (mezcla 3 «Constelaciones ocultas» de docs/propuestas/estrellas-modo-oscuro.html). Solo en tema oscuro. Con movimiento reducido, quietas.
// Como en Revolut, alrededor del saldo queda un hueco ovalado sin estrellas: se apagan poco a poco al entrar, para que el número se lea limpio.
// En tema claro y en Navidad (fechas abajo, DECISIONS.md), en vez de estrellas caen copos de nieve con el mismo hueco,
// un bosque nevado al fondo, un abeto decorado a la derecha y de vez en cuando cruza el trineo de Papá Noel por encima de «Tu saldo».
// Al tocar ese cielo nevado, una bola de nieve viene desde el bosque y revienta contra la pantalla.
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
const ESCALA_TRINEO = 0.62; // el dibujo del trineo (120 × 44) se pinta a este tamaño
const ALTO_ARBOL = 92;  // px de alto del abeto decorado
const BORDE = [0.85, 1.15]; // las estrellas empiezan a apagarse al 115 % del óvalo y desaparecen al 85 %
// Bola de nieve (SPEC 3.2, opción 2 de docs/propuestas/bola-de-nieve-modo-claro.html): al tocar el cielo nevado, una bola
// viene desde el bosque y revienta contra la pantalla. Se pinta en un segundo lienzo, «cristal», por delante de la pantalla.
const PERSPECTIVA = 9;  // la bola sale del bosque con su tamaño dividido entre 1 + PERSPECTIVA
const BOLA = { dura: 0.6, radio: 44, arco: 40 };     // segundos de vuelo, radio al chocar y altura de la parábola (px)
const MANCHA = { dura: 2.6, derrite: 0.7, abre: 0.22, resbala: 26 }; // segundos que dura, cuándo empieza a derretirse, lo que tarda en aplastarse y px que resbala
const SACUDIDA = { radio: 130, fuerza: 46, dura: 2 }; // los copos a menos de `radio` px del golpe saltan hasta `fuerza` px y vuelven en `dura` s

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
// Al bajar, la cifra sube a la cabecera (ui/saldo-arriba.js) pero el hueco se queda donde estaba, con el cielo:
// se mide arriba del todo y, ya bajada la lista, se reutiliza; si no hay medida, se mide sin la cifra.
let guardado = { c: null, h: null };
function hueco(c) {
  const bajada = (c.parentElement?.scrollTop ?? 0) > 1;
  if (bajada && guardado.c === c) return guardado.h;
  const textos = c.parentElement?.querySelectorAll(`.heroe > *${bajada ? ':not(.saldo)' : ''}`);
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
  const h = { cx: (iz + de) / 2 - base.left, cy: (ar + ab) / 2 - base.top, rx: (de - iz) / 2 + MARGEN_X, ry: (ab - ar) / 2 + MARGEN_Y };
  if (!bajada) guardado = { c, h };
  return h;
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
const ALTO_BOSQUE = 0.52; // del dibujo original, para que los pinos queden por debajo de «Total» y «Mi ficha»
/** Dónde empieza la nieve, en px del lienzo: justo encima del título «Gastos». */
function sueloDe(c) {
  const tit = c.parentElement?.querySelector('.tit-gastos, .banner, #lista');
  return tit ? tit.getBoundingClientRect().top - c.getBoundingClientRect().top + 4 : c.clientHeight * 0.7;
}
function nieva(d, s, ancho, alto, h, c) {
  const suelo = sueloDe(c);
  d.globalAlpha = 1;
  const bosque = dibujo('bosque');
  if (bosque) {
    const k = ancho / 400; // el dibujo mide 400 × 170 y su suelo está en y = 150
    d.globalAlpha = 0.72; // de fondo, para que los nombres de los botones se lean bien
    d.drawImage(bosque, 0, suelo - 150 * k * ALTO_BOSQUE, ancho, 170 * k * ALTO_BOSQUE);
    d.globalAlpha = 1;
  }
  const arbol = dibujo('arbol');
  if (arbol) {
    const k = ALTO_ARBOL / 150; // 90 × 150, la base en y = 141
    d.drawImage(arbol, ancho - 90 * k + 4, suelo - 141 * k, 90 * k, 150 * k);
  }
  if (h && !sinMovimiento.matches) trineo(d, s, ancho, h);
  while (golpes.length && s - golpes[0].t0 >= SACUDIDA.dura) golpes.shift();
  copos(d, s, ancho, alto, h, getComputedStyle(c).getPropertyValue('--copo-sombra'));
  nieveAlCristal(s);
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
  const lista = sueloDe(c); // las estrellas se apagan antes de «Gastos», para no caer sobre el texto
  const puntos = [];
  for (const e of ESTRELLAS) {
    const w = quieto ? 0 : (GIRO * e.giro) / Math.sqrt(e.orbita / 100);
    const a = e.angulo + s * w + girado * (120 / e.orbita);
    const px = cx + Math.cos(a) * e.orbita;
    const py = cy + Math.sin(a) * e.orbita * APLANADO;
    const libre = h ? suave(BORDE[0], BORDE[1], Math.hypot((px - h.cx) / h.rx, (py - h.cy) / h.ry)) * (1 - suave(lista - 34, lista - 4, py)) : 1;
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

/**
 * Dónde va una bola que viene hacia la pantalla cuando lleva la fracción `p` (0 … 1) de su vuelo.
 * La profundidad baja al mismo ritmo, así que en pantalla apenas se mueve al salir y al final se echa encima.
 * @returns {{ cerca: number, avance: number }} tamaño respecto al final (1 al chocar) y camino recorrido en pantalla (0 … 1)
 */
export function vuelo(p) {
  const q = Math.min(1, Math.max(0, p));
  const lejos = 1 / (1 + PERSPECTIVA);
  const cerca = 1 / (1 + PERSPECTIVA * (1 - q));
  return { cerca, avance: (cerca - lejos) / (1 - lejos) };
}

const bolas = [];    // en vuelo: { t0, x0, y0, x1, y1 } en px de la pantalla
const manchas = [];  // nieve pegada al cristal
const golpes = [];   // dónde y cuándo chocó cada bola, en px del cielo, para sacudir los copos
let cristal = null;

function manchaNueva(x, y, t) {
  const R = BOLA.radio;
  const al = Math.random;
  manchas.push({
    t0: t, x, y,
    // el pegote central: varios círculos solapados
    pegote: Array.from({ length: 10 }, () => { const a = al() * 6.28, q = al() * R * 0.55; return { x: Math.cos(a) * q, y: Math.sin(a) * q, r: R * (0.35 + al() * 0.35) }; }),
    // salpicaduras en todas direcciones: un reguero de tres pegotes cada vez más pequeños hacia el centro
    salpica: Array.from({ length: 12 }, () => ({ a: al() * 6.28, lejos: R * (1 + al() * 1.3), r: 3 + al() * 5 })),
    // goterones que resbalan hacia abajo
    gotas: Array.from({ length: 4 }, () => ({ x: (al() - 0.5) * R * 1.3, baja: 50 + al() * 90, r: 4 + al() * 4, espera: al() * 0.3 })),
  });
}

// Pinta las bolas en vuelo y las manchas. Devuelve si queda algo vivo.
function nieveAlCristal(s) {
  if (!bolas.length && !manchas.length) {
    cristal?.remove();
    cristal = null;
    return;
  }
  const vista = lienzo.closest('.view');
  if (!vista) return;
  if (!cristal?.isConnected || cristal.parentElement !== vista) {
    cristal?.remove();
    cristal = document.createElement('canvas');
    cristal.className = 'cristal';
    cristal.setAttribute('aria-hidden', 'true');
    vista.append(cristal);
  }
  const ancho = cristal.clientWidth, alto = cristal.clientHeight;
  const escala = Math.min(3, globalThis.devicePixelRatio || 1);
  if (cristal.width !== Math.round(ancho * escala) || cristal.height !== Math.round(alto * escala)) {
    cristal.width = Math.round(ancho * escala);
    cristal.height = Math.round(alto * escala);
  }
  const e = cristal.getContext('2d');
  e.setTransform(escala, 0, 0, escala, 0, 0);
  e.clearRect(0, 0, ancho, alto);
  const estilo = getComputedStyle(cristal);
  const blanco = estilo.color, luz = estilo.getPropertyValue('--bola-luz'), sombra = estilo.getPropertyValue('--bola-sombra'), suelo = estilo.getPropertyValue('--bola-suelo');
  const redondo = (x, y, r) => { e.beginPath(); e.arc(x, y, Math.max(0, r), 0, Math.PI * 2); e.fill(); };

  for (let i = bolas.length - 1; i >= 0; i--) {
    const b = bolas[i];
    const p = (s - b.t0) / BOLA.dura;
    if (p >= 1) {
      bolas.splice(i, 1);
      manchaNueva(b.x1, b.y1, s);
      const c = lienzo.getBoundingClientRect(), v = vista.getBoundingClientRect();
      golpes.push({ t0: s, x: b.x1 - (c.left - v.left), y: b.y1 - (c.top - v.top) });
      document.dispatchEvent(new CustomEvent('bola-golpe')); // app.js hace vibrar el móvil
      // la pantalla cede un pelo y vuelve
      const lista = lienzo.parentElement;
      lista.classList.remove('golpe');
      void lista.offsetWidth;
      lista.classList.add('golpe');
      continue;
    }
    const { cerca, avance } = vuelo(p);
    const x = b.x0 + (b.x1 - b.x0) * avance;
    const y = b.y0 + (b.y1 - b.y0) * avance - Math.sin(Math.PI * p) * BOLA.arco * cerca;
    const r = BOLA.radio * cerca;
    e.globalAlpha = Math.min(1, p * 8);
    e.fillStyle = suelo;
    redondo(x, y + r * 0.12, r * 1.04);
    const g = e.createRadialGradient(x - r * 0.35, y - r * 0.4, r * 0.1, x, y, r);
    g.addColorStop(0, blanco); g.addColorStop(0.65, luz); g.addColorStop(1, sombra);
    e.fillStyle = g;
    redondo(x, y, r);
  }

  for (let i = manchas.length - 1; i >= 0; i--) {
    const m = manchas[i];
    const edad = s - m.t0;
    if (edad >= MANCHA.dura) { manchas.splice(i, 1); continue; }
    const abre = 1 - Math.pow(1 - Math.min(1, edad / MANCHA.abre), 3); // se aplasta rápido y frena
    const derrite = Math.max(0, (edad - MANCHA.derrite) / (MANCHA.dura - MANCHA.derrite));
    const alfa = (1 - derrite * derrite) * 0.94;
    const cae = derrite * MANCHA.resbala; // todo resbala un poco al derretirse
    const talla = (0.5 + 0.5 * abre) * (1 - derrite * 0.35);
    e.globalAlpha = alfa;
    e.fillStyle = suelo;
    for (const z of m.pegote) redondo(m.x + z.x * abre, m.y + z.y * abre + cae + 2, z.r * talla + 1);
    e.fillStyle = blanco;
    for (const z of m.pegote) redondo(m.x + z.x * abre, m.y + z.y * abre + cae, z.r * talla);
    e.globalAlpha = alfa * 0.9;
    for (const z of m.salpica) {
      const lejos = z.lejos * abre;
      for (const [cuanto, parte] of [[1, 1], [0.78, 0.7], [0.58, 0.45]]) {
        redondo(m.x + Math.cos(z.a) * lejos * cuanto, m.y + Math.sin(z.a) * lejos * cuanto + cae * 1.6, z.r * parte * (1 - derrite * 0.5));
      }
    }
    e.globalAlpha = alfa * 0.85;
    e.strokeStyle = blanco;
    e.lineCap = 'round';
    for (const z of m.gotas) {
      const q = Math.max(0, Math.min(1, (edad - 0.25 - z.espera) / 1.6));
      if (!q) continue;
      const baja = (1 - Math.pow(1 - q, 2)) * z.baja;
      e.lineWidth = z.r * 1.1;
      e.beginPath(); e.moveTo(m.x + z.x, m.y + 10 + cae); e.lineTo(m.x + z.x, m.y + 10 + baja + cae); e.stroke();
      redondo(m.x + z.x, m.y + 10 + baja + cae, z.r);
    }
  }
  e.globalAlpha = 1;
}

// ¿El dedo está sobre el cielo nevado, con la lista arriba y fuera de botones y del borde izquierdo (volver)?
function sobreNieve(ev) {
  const raiz = document.documentElement.dataset;
  if (!lienzo?.isConnected || sinMovimiento.matches || raiz.tema !== 'claro' || !('nieve' in raiz)) return null;
  const lista = lienzo.parentElement;
  if (!lista.contains(ev.target) || ev.target.closest('button, a, input, .row, .card') || ev.clientX < 30 || lista.scrollTop > BAJADA) return null;
  const c = lienzo.getBoundingClientRect();
  if (ev.clientY < c.top || ev.clientY > c.top + c.height * 0.8) return null;
  const v = lienzo.closest('.view')?.getBoundingClientRect();
  if (!v) return null;
  // sale del bosque (bajo los botones), entre el punto tocado y el centro: el punto de fuga
  const x = ev.clientX - v.left, y = ev.clientY - v.top;
  return { x0: x + (v.width / 2 - x) * 0.6, y0: c.top + sueloDe(lienzo) - 14 - v.top, x1: x, y1: y };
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
    let px = e.x * ancho + Math.sin(s * (0.5 + e.ritmo * 0.3) + e.fase) * VAIVEN * (0.5 + e.fondo);
    let py = y * alto;
    for (const g of golpes) {
      // el golpe de una bola empuja a los copos cercanos, que vuelven poco a poco a su sitio
      const dx = px - g.x, dy = py - g.y, lejos = Math.hypot(dx, dy);
      if (lejos > SACUDIDA.radio || lejos < 1) continue;
      const empujon = (1 - lejos / SACUDIDA.radio) * SACUDIDA.fuerza * Math.pow(1 - (s - g.t0) / SACUDIDA.dura, 3);
      px += dx / lejos * empujon;
      py += dy / lejos * empujon;
    }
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
  if (!lienzo?.isConnected) {
    bolas.length = manchas.length = golpes.length = 0;
    cristal?.remove();
    cristal = null;
    return (lienzo = null);
  }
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
    const bola = sobreNieve(ev);
    if (bola) {
      if (ev.pointerType === 'mouse') ev.preventDefault();
      bolas.push({ t0: performance.now() / 1000, ...bola });
      if (bolas.length > 6) bolas.shift();
      return;
    }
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
