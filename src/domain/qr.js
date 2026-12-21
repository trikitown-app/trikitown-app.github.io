// Código QR del enlace de un grupo (SPEC 8, 18/12/2026): se genera en el propio móvil, sin servicios de fuera.
// Puro: sin interfaz ni red. Modo byte (UTF-8), corrección de errores M (un 15 %), versiones 1 a 10 (hasta 213 bytes).
// Sigue la norma ISO/IEC 18004; la estructura es la de la implementación de referencia de Project Nayuki (MIT).

/** Por versión (índice 0 = versión 1), con corrección M: palabras en total, de corrección por bloque y bloques. */
const TOTAL = [26, 44, 70, 100, 134, 172, 196, 242, 292, 346];
const CORR = [10, 16, 26, 18, 24, 16, 18, 22, 22, 26];
const BLOQUES = [1, 1, 1, 2, 2, 4, 4, 4, 5, 5];
/** Centros de los patrones de alineación. */
const ALINEA = [[], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];
/** Corrección M en la información de formato. */
const NIVEL_M = 0;
export const MAX_VERSION = 10;

// ---------- Reed-Solomon sobre GF(256) ----------

function mul(x, y) {
  let z = 0;
  for (let i = 7; i >= 0; i--) {
    z = (z << 1) ^ ((z >>> 7) * 0x11d);
    z ^= ((y >>> i) & 1) * x;
  }
  return z;
}

function divisor(grado) {
  const r = new Array(grado).fill(0);
  r[grado - 1] = 1;
  let raiz = 1;
  for (let i = 0; i < grado; i++) {
    for (let j = 0; j < grado; j++) {
      r[j] = mul(r[j], raiz);
      if (j + 1 < grado) r[j] ^= r[j + 1];
    }
    raiz = mul(raiz, 0x02);
  }
  return r;
}

function resto(datos, div) {
  const r = new Array(div.length).fill(0);
  for (const b of datos) {
    const f = b ^ r.shift();
    r.push(0);
    for (let i = 0; i < div.length; i++) r[i] ^= mul(div[i], f);
  }
  return r;
}

// ---------- Datos ----------

const capacidad = (v) => TOTAL[v - 1] - CORR[v - 1] * BLOQUES[v - 1];

/** Las palabras de datos de la versión `v`, con el modo, la longitud, el texto, el final y el relleno. */
function palabras(bytes, v) {
  const cap = capacidad(v);
  /** @type {number[]} */
  const bits = [];
  const pon = (valor, n) => { for (let i = n - 1; i >= 0; i--) bits.push((valor >>> i) & 1); };
  pon(0b0100, 4);
  pon(bytes.length, v < 10 ? 8 : 16);
  for (const b of bytes) pon(b, 8);
  pon(0, Math.min(4, cap * 8 - bits.length));
  pon(0, (8 - (bits.length % 8)) % 8);
  const out = [];
  for (let i = 0; i < bits.length; i += 8) out.push(bits.slice(i, i + 8).reduce((a, b) => (a << 1) | b, 0));
  for (let p = 0xec; out.length < cap; p ^= 0xec ^ 0x11) out.push(p);
  return out;
}

/** Parte en bloques, añade la corrección de cada uno y los entrelaza. */
function entrelaza(datos, v) {
  const nb = BLOQUES[v - 1];
  const corto = Math.floor(datos.length / nb);
  const largos = datos.length % nb;
  const div = divisor(CORR[v - 1]);
  const bloques = [];
  for (let i = 0, k = 0; i < nb; i++) {
    const n = corto + (i >= nb - largos ? 1 : 0);
    const d = datos.slice(k, k + n);
    k += n;
    bloques.push({ d, c: resto(d, div) });
  }
  const out = [];
  for (let i = 0; i <= corto; i++) for (const b of bloques) if (i < b.d.length) out.push(b.d[i]);
  for (let i = 0; i < CORR[v - 1]; i++) for (const b of bloques) out.push(b.c[i]);
  return out;
}

// ---------- La matriz ----------

const MASCARAS = [
  (x, y) => (x + y) % 2 === 0,
  (x, y) => y % 2 === 0,
  (x) => x % 3 === 0,
  (x, y) => (x + y) % 3 === 0,
  (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
  (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
  (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
  (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

function formato(pon, n, mascara) {
  const d = (NIVEL_M << 3) | mascara;
  let r = d;
  for (let i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
  const bits = ((d << 10) | r) ^ 0x5412;
  const b = (i) => ((bits >>> i) & 1) === 1;
  for (let i = 0; i <= 5; i++) pon(8, i, b(i));
  pon(8, 7, b(6));
  pon(8, 8, b(7));
  pon(7, 8, b(8));
  for (let i = 9; i < 15; i++) pon(14 - i, 8, b(i));
  for (let i = 0; i < 8; i++) pon(n - 1 - i, 8, b(i));
  for (let i = 8; i < 15; i++) pon(8, n - 15 + i, b(i));
  pon(8, n - 8, true);
}

function matriz(v, cw, mascara) {
  const n = v * 4 + 17;
  const m = Array.from({ length: n }, () => new Array(n).fill(false));
  const fija = Array.from({ length: n }, () => new Array(n).fill(false));
  const pon = (x, y, negro) => {
    m[y][x] = negro;
    fija[y][x] = true;
  };

  for (let i = 0; i < n; i++) {
    pon(6, i, i % 2 === 0);
    pon(i, 6, i % 2 === 0);
  }
  for (const [cx, cy] of [[3, 3], [n - 4, 3], [3, n - 4]]) {
    for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) {
      const d = Math.max(Math.abs(dx), Math.abs(dy));
      const x = cx + dx;
      const y = cy + dy;
      if (x >= 0 && x < n && y >= 0 && y < n) pon(x, y, d !== 2 && d !== 4);
    }
  }
  const al = ALINEA[v - 1];
  const u = al.length - 1;
  for (let i = 0; i < al.length; i++) for (let j = 0; j < al.length; j++) {
    if ((i === 0 && j === 0) || (i === 0 && j === u) || (i === u && j === 0)) continue;
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) pon(al[i] + dx, al[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
  }
  formato(pon, n, mascara);
  if (v >= 7) {
    let r = v;
    for (let i = 0; i < 12; i++) r = (r << 1) ^ ((r >>> 11) * 0x1f25);
    const bits = (v << 12) | r;
    for (let i = 0; i < 18; i++) {
      const b = ((bits >>> i) & 1) === 1;
      const a = n - 11 + (i % 3);
      const c = Math.floor(i / 3);
      pon(a, c, b);
      pon(c, a, b);
    }
  }

  // Los datos en zigzag, desde abajo a la derecha, por parejas de columnas y saltando la del patrón de tiempo.
  let i = 0;
  for (let der = n - 1; der >= 1; der -= 2) {
    if (der === 6) der = 5;
    for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
      const x = der - j;
      const y = ((der + 1) & 2) === 0 ? n - 1 - k : k;
      if (!fija[y][x] && i < cw.length * 8) {
        m[y][x] = ((cw[i >>> 3] >>> (7 - (i & 7))) & 1) === 1;
        i++;
      }
    }
  }
  const f = MASCARAS[mascara];
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (!fija[y][x] && f(x, y)) m[y][x] = !m[y][x];
  return m;
}

/** Lo que penaliza la norma para elegir la máscara que mejor se lee: tiras, cuadros, falsos patrones y equilibrio. */
function penaliza(m) {
  const n = m.length;
  let p = 0;
  const lineas = [...m, ...m[0].map((_, x) => m.map((fila) => fila[x]))];
  for (const l of lineas) {
    let corrida = 1;
    for (let i = 1; i <= n; i++) {
      if (i < n && l[i] === l[i - 1]) corrida++;
      else {
        if (corrida >= 5) p += corrida - 2;
        corrida = 1;
      }
    }
    const s = l.map((c) => (c ? 1 : 0)).join('');
    for (const patron of ['10111010000', '00001011101']) for (let i = s.indexOf(patron); i >= 0; i = s.indexOf(patron, i + 1)) p += 40;
  }
  for (let y = 0; y < n - 1; y++) for (let x = 0; x < n - 1; x++) if (m[y][x] === m[y][x + 1] && m[y][x] === m[y + 1][x] && m[y][x] === m[y + 1][x + 1]) p += 3;
  const negros = m.flat().filter(Boolean).length;
  p += Math.floor(Math.abs(negros * 20 - n * n * 10) / (n * n)) * 10;
  return p;
}

/**
 * El código QR de un texto.
 * @param {string} texto
 * @returns {boolean[][]} filas de módulos, true en negro, sin el margen blanco
 * @throws si no cabe en la versión 10
 */
export function codigoQR(texto) {
  const bytes = [...new TextEncoder().encode(texto)];
  let v = 1;
  while (v <= MAX_VERSION && 4 + (v < 10 ? 8 : 16) + bytes.length * 8 > capacidad(v) * 8) v++;
  if (v > MAX_VERSION) throw new Error('Demasiado largo para un código QR');
  const cw = entrelaza(palabras(bytes, v), v);
  let mejor = null;
  let menos = Infinity;
  for (let k = 0; k < 8; k++) {
    const m = matriz(v, cw, k);
    const p = penaliza(m);
    if (p < menos) {
      mejor = m;
      menos = p;
    }
  }
  return mejor;
}

/** El código como SVG, con su margen de 4 módulos. Los colores los pone la hoja de estilos. */
export function qrSVG(texto, etiqueta) {
  const m = codigoQR(texto);
  const n = m.length + 8;
  let d = '';
  m.forEach((fila, y) => fila.forEach((negro, x) => {
    if (negro) d += `M${x + 4} ${y + 4}h1v1h-1z`;
  }));
  return `<svg class="qr" viewBox="0 0 ${n} ${n}" role="img" aria-label="${etiqueta}" shape-rendering="crispEdges"><rect class="qr-fondo" width="${n}" height="${n}"/><path class="qr-tinta" d="${d}"/></svg>`;
}
