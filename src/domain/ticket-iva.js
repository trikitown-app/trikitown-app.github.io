// El IVA de un ticket (SPEC 3.30, «El IVA», 28/12/2026): qué filas son de impuestos y, con la cuenta en la mano, si el
// IVA va dentro de los precios o aparte. Puro: sin interfaz ni red. Importes en enteros, como en ticket-lector.js.
// Las formas de escribirlo salen de 234 tickets reales y de las de los bares españoles; pruebas, en tests/ticket-iva.test.mjs.

/**
 * @typedef {object} Impuesto una fila de impuestos
 * @property {string} n cómo llamarlo: «IVA», «IGIC»…
 * @property {number|null} tipo tanto por ciento
 * @property {number|null} base lo que valen los productos sin él
 * @property {number|null} cuota lo que se paga de impuesto
 * @property {boolean} floja no lo dice claro («Cuota», «Neto» o solo números): si la cuenta lo pide, es un producto
 */

// ---------- Palabras ----------

/** Letras de otros alfabetos que el lector confunde con las nuestras: «НT», «Таxа». */
const PARECIDAS = { а: 'a', в: 'b', е: 'e', є: 'e', н: 'h', і: 'i', к: 'k', м: 'm', о: 'o', р: 'p', с: 'c', т: 't', у: 'y', х: 'x', α: 'a', β: 'b', ε: 'e', η: 'h', ι: 'i', κ: 'k', ν: 'v', ο: 'o', ρ: 'p', τ: 't', χ: 'x' };
const sigla = (letras) => new RegExp(`(?<![a-z0-9])${letras}(?![a-z0-9])\\.?`, 'g');
const SIGLAS = [
  [sigla('i[.,]?\\s?v[.,]?\\s?a'), 'iva'],
  [sigla('t[.,]\\s?v[.,]\\s?a'), 'tva'],
  [sigla('[i1l!|][.,]?[vu][.,]?[a4]'), 'iva'], // «1VA», «lVA», «IUA», «IV4»
  [sigla('[fj][.,]v[.,]a'), 'iva'], // «F.V.A.»
  [sigla('i[.,]\\s?g[.,]\\s?i[.,]\\s?c'), 'igic'],
  [sigla('v[.,]\\s?a[.,]\\s?t'), 'vat'],
  [sigla('h[.,]\\s?t'), 'ht'],
  [sigla('b[.,]?\\s?imp(?:on\\w*)?'), 'base imponible'],
  [sigla('b[.,]\\s?i'), 'base imponible'],
  [sigla('imp(?:t|to|uest|uesto|st)s?'), 'impuestos'],
];

const TASAS = '(?:4|5|7|10|21)';
/** «218», «108», «10₴» o «21,00z»: un tanto por ciento mal leído. Solo cerca de la palabra o de las cifras de un impuesto. */
const MAL_LEIDO = [
  [new RegExp(`(?<![\\d.,])(${TASAS}(?:[.,]\\s?\\d{2})?)\\s?[₴º°](?=\\s|\\)|$)`, 'g'), '$1%'],
  [new RegExp(`(?<=(?:i\\W?v\\W?a|igic|imp\\w*|cuota|base|b\\W?i|neto)\\W{1,3})(${TASAS})[8z&$](?![\\d.,])`, 'gi'), '$1%'],
  [new RegExp(`^(\\W*(?:[A-C]\\s+)?)(${TASAS})[89z&$](?=\\s+(?:(?:i\\W?v\\W?a|igic)\\b|\\d+[.,]\\s?\\d{2}(?!\\d)))`, 'gi'), '$1$2%'],
];

/** Repara los tantos por ciento mal leídos de una fila, antes de buscar importes en ella. */
export const conTantos = (t) => MAL_LEIDO.reduce((x, [de, a]) => x.replace(de, a), t);

/** El texto de una fila (ya sin acentos ni mayúsculas) con las siglas de los impuestos escritas siempre igual. */
export function conSiglas(b) {
  let t = b.replace(/[Ͱ-ӿ]/g, (c) => PARECIDAS[c] ?? c);
  for (const [de, a] of SIGLAS) t = t.replace(de, a);
  return t;
}

/** Dicen «impuesto» sin lugar a dudas. */
const FUERTE = /\b(iva|igic|ipsi|tva|mwst|ust|btw|vat|pdv|tax|taxes|gst|hst|pb ?1|ppn|pajak|mehrwertsteuer|umsatzsteuer|impuestos?)\b/;
/** Hablan de impuestos si van solas. */
const FLOJA = /\b(base(?: impo\w*)?|imponible|cuotas?|quotas?|net[ot]|netto|nettosumme|ht|hors taxe)\b/;
/** Solo con un tanto por ciento al lado. */
const CON_TIPO = /\b(imp|tipo|tasa|taxa|taxe|taux|tipus|aliquota)\b/;
/** Empieza por la sigla: es de impuestos aunque detrás diga más cosas. */
const EMPIEZA = /^\W*(?:iva|igic|ipsi|tva|mwst|ust|btw|vat|pdv|tax|pb ?1|ppn|pajak|ht|hors taxe)\b/;
/** Lo que vale la fila es la base, no el impuesto. */
const DE_BASE = /\bbase|imponible|\bnet(?:o|t|to|tosumme)\b|\bht\b|hors taxe|\b(?:sin|s|antes de(?:l)?|ex|excl|sense|sem|senza)\b\W*(?:iva|igic|impuestos?|tva|tax|vat|btw|mwst)\b/;
/** El impuesto ya va en la cifra: «IVA incluido», «con IVA». */
export const YA_DENTRO = /\bttc\b|\bincl|\binc\b|\binbegr|\b(?:con|c|mas|amb|com)\b\W*(?:iva|igic|impuestos?)\b|\+ ?(?:iva|igic|impuestos?)\b/;
/** Palabras que acompañan a un impuesto sin ser el nombre de nada. */
const ACOMPANA = new Set(('iva igic ipsi tva mwst ust btw vat pdv tax taxes gst hst pb ppn pajak mehrwertsteuer umsatzsteuer impuesto impuestos '
  + 'base imponible imposable cuota cuotas quota quotas neto nett netto net nettosumme amt ant amount bruto brutto brut ht ttc hors taxe imp tipo tasa taxa taux tipus aliquota rate '
  + 'total totales tot subtotal sub importe importes import imports suma valor montant monto resumen resumo resum desglose desglos desglossament detalle '
  + 'incluido incluida incluidos incluidas incluye incluyen inclos inclosa inclou incluso inclusa incl inc included including incluant dont davon enthaltene enthalten '
  + 'reducido superreducido normal general ordinario exento aplicado repercutido soportado liquidado intracom sales state local city '
  + 'de del la las el los en al con sin mas por para di da do cui e y und of the on et le les des den der die das zu van '
  + 'eur euro euros eu pvp cod code codigo ventas venta operaciones articulos').split(' '));

const LARGAS = [...ACOMPANA].filter((p) => p.length > 5);
/** «IMPORIE», «TNCLUIDO»: una palabra larga con una letra mal leída. */
const casi = (p) => p.length > 5 && LARGAS.some((q) => q.length === p.length && [...q].filter((c, i) => c !== p[i]).length === 1);

/** Cuántas letras quedan al quitar lo que acompaña a un impuesto: con más de dos, la fila nombra otra cosa. */
export const letrasDeMas = (b) => b.replace(/[^a-zñç]+/g, ' ').split(' ').filter((p) => p.length > 1 && !ACOMPANA.has(p) && !casi(p)).join('').length;

const NOMBRES = { iva: 'IVA', igic: 'IGIC', ipsi: 'IPSI', tva: 'TVA', mwst: 'MwSt', ust: 'USt', btw: 'BTW', vat: 'VAT', pdv: 'PDV', tax: 'Tax', taxes: 'Tax', gst: 'GST', hst: 'HST', pb1: 'PB1', 'pb 1': 'PB1', ppn: 'PPN', pajak: 'Pajak', impuesto: 'Impuestos', impuestos: 'Impuestos' };
const nombreDe = (b) => NOMBRES[b.match(FUERTE)?.[1]] ?? 'IVA';

// ---------- Números ----------

/** Los tantos por ciento que existen: España, Canarias, Europa y los de fuera más vistos. */
const TIPOS = [2.1, 3, 4, 5, 5.5, 6, 7, 8, 8.1, 9, 9.5, 10, 11, 12, 13, 15, 17, 19, 20, 21, 22, 23, 24, 25, 25.5, 27];
/** Los de España, para proponer el IVA cuando no se ha leído. */
const TIPOS_AQUI = [10, 21, 4, 7];
/** Los que salen en una columna de IVA, también el 0. */
const EN_COLUMNA = new Set([0, ...TIPOS]);
/** Como mucho, qué parte de los productos puede ser un impuesto. */
const TOPE = 0.28;

/** Cuánto se aparta `cuota` de ser el `tipo` por ciento de `base`, en céntimos. */
const falla = (base, cuota, tipo) => (cuota > 0 && base > cuota ? Math.abs((base * tipo) / 100 - cuota) : Infinity);
/** Con un céntimo de margen, por el redondeo. */
const cuadraTipo = (base, cuota, tipo) => falla(base, cuota, tipo) <= 1;
const tipoDe = (base, cuota) => TIPOS.filter((t) => cuadraTipo(base, cuota, t)).sort((a, b) => falla(base, cuota, a) - falla(base, cuota, b))[0] ?? null;
const porCiento = (t) => {
  const m = t.match(/(?<![\d.,])(\d{1,2})(?:[.,](\d{1,2}))?\s?%(\d{2}(?!\d|\s?%))?/); // «10%», «10,00 %» o, en Francia, «5%50»
  return m ? Number(`${m[1]}.${m[2] ?? m[3] ?? 0}`) : null;
};

/** De todas las parejas de cifras, la que mejor encaja como base e impuesto del `tipo`. La grande puede llevar ya el impuesto. */
function parejaDe(v, tipo, margen = 1) {
  let mejor = null;
  for (const a of v) for (const b of v) {
    for (const base of [a, a - b]) {
      const f = falla(base, b, tipo);
      if (f <= margen && (!mejor || f < mejor.f)) mejor = { f, base, cuota: b, tipo };
    }
  }
  return mejor && { base: mejor.base, cuota: mejor.cuota, tipo };
}

/** «36,00  3,60  39,60»: base e impuesto suman la tercera. */
function sumanDe(v) {
  for (const a of v) for (const b of v) if (a > b && v.includes(a + b) && tipoDe(a, b) !== null) return { base: a, cuota: b, tipo: tipoDe(a, b) };
  return null;
}

/** Si a una cifra de la fila le falta el último número, el impuesto puede irse dos céntimos. */
const margenDe = (f) => (f.cifras.some((c) => c.rota) ? 2 : 1);

/**
 * Qué son los números de una fila de impuestos: base, impuesto y tipo, en el orden que sea y con o sin el total detrás.
 * @returns {{ base: number, cuota: number, tipo: number|null }|null} null si entre ellos no hay ninguna cuenta de impuestos
 */
function cuentaDe(valores, pct, margen = 1) {
  const v = valores.filter((x) => x > 0);
  // «IVA 0%  8,83  0,00» o «IVA 4,00  0,11  0,00»: en esa parte no hay nada que pagar.
  if (v.length && v.length < valores.length) return { base: pct === null && v.length > 1 && EN_COLUMNA.has(v[0] / 100) ? v[1] : v[0], cuota: 0, tipo: pct };
  if (v.length < 2) return null;
  const s = sumanDe(v); // lo que más prueba: base e impuesto dan la tercera cifra
  if (s) return s;
  if (pct && (TIPOS.includes(pct) || v.length > 2)) return parejaDe(v, pct, margen);
  // «10,00  36,00  3,60»: el tipo, sin el signo de tanto por ciento.
  if (v.length > 2) for (const [i, t] of v.entries()) if (EN_COLUMNA.has(t / 100)) { const r = parejaDe(v.filter((_, j) => j !== i), t / 100, margen); if (r) return r; }
  const [base, cuota] = [Math.max(...v), Math.min(...v)];
  const tipo = tipoDe(base, cuota) ?? (margen > 1 ? TIPOS.find((t) => falla(base, cuota, t) <= margen) ?? null : null);
  return v.length === 2 && tipo !== null ? { base, cuota, tipo } : null;
}

// ---------- ¿Es una fila de impuestos? ----------

/**
 * La fila, si es de impuestos; null si no. Un producto que lleve una de esas palabras («Base pizza», «Impuesto bolsa») no lo es.
 * @param {{ t: string, b: string, cifras: { v: number }[] }} f con `b` pasado por `conSiglas`
 * @returns {Impuesto|null}
 */
export function impuestoDe(f) {
  const fuerte = FUERTE.test(f.b);
  const pct = porCiento(f.t);
  const floja = !fuerte && (FLOJA.test(f.b) || (pct !== null && CON_TIPO.test(f.b)));
  if (!fuerte && !floja) return null;
  if (letrasDeMas(f.b) > 2 && !EMPIEZA.test(f.b)) return null;
  const valores = f.cifras.map((c) => Math.abs(c.v));
  const c = cuentaDe(valores, pct, margenDe(f));
  if (c) return { n: nombreDe(f.b), ...c, floja: false };
  const ultima = valores.at(-1) ?? null;
  const base = DE_BASE.test(f.b);
  // Sin una cuenta que lo pruebe, la primera cifra solo es la base si es mayor que el impuesto y no hay un tipo que lo desmienta.
  return { n: nombreDe(f.b), tipo: pct, base: base ? ultima : pct === null && valores[0] > ultima ? valores[0] : null, cuota: base ? null : ultima, floja };
}

/**
 * Una fila sin palabras que es de la tabla de impuestos: «10,00%  36,00  3,60», «10  36,00  3,60», «36,00  3,60  39,60» o «10%  3,60».
 * @returns {Impuesto|null}
 */
export function tablaDe(f) {
  // Pegadas a un número, «ąźł» son cifras que no se han podido leer, no un nombre.
  if (/\p{L}{2}/u.test(f.t.replace(/(?<=\d)[^\x00-\x7F]+/g, '')) || /^\s*[-−–]/.test(f.t) || !f.cifras.length || f.cifras.some((c) => c.v < 0)) return null;
  const valores = f.cifras.map((c) => c.v);
  const pct = porCiento(f.t);
  const entero = Number(f.t.match(/^\W*(?:[A-Z]\W+)?(\d{1,2})(?![\d.,])/)?.[1] ?? NaN);
  const c = pct !== null || !EN_COLUMNA.has(entero) ? cuentaDe(valores, pct, margenDe(f)) : parejaDe(valores, entero, margenDe(f));
  if (c && (pct !== null || valores.length > 2 || EN_COLUMNA.has(entero))) return { n: 'IVA', ...c, floja: valores.length < 3 };
  if (pct === null) return null;
  return { n: 'IVA', tipo: pct, base: valores.length > 1 ? valores[0] : null, cuota: valores.at(-1), floja: true };
}

// ---------- La columna de IVA de los productos ----------

const NUMEROS = /(?<![\d.,])(\d{1,2})(?:[.,](\d{1,2}))?(?![\d.,])(\s?%)?/g;
const COLUMNA = /(?<!\b(?:con|c|sin|s|mas|pvp)\W{0,3})\b(?:iva|igic|tva|vat|mwst)\b(?!\W*inc)/;

/**
 * Tapa el tipo de IVA que algunos tickets ponen en cada producto («ENTRECOT  10,00  20,00»): si no, pasa por un precio por
 * unidad o por diez unidades. Solo si lo anuncia la cabecera o si lo llevan casi todas las filas.
 * @template {{ t: string, b: string, cifras: { v: number, i: number, f: number }[] }} F
 * @param {F[]} zona las filas de los productos
 * @param {string} cabecera la fila de títulos, con sus siglas
 * @returns {{ filas: F[], hay: boolean }}
 */
export function sinColumna(zona, cabecera) {
  const iva = cabecera.search(COLUMNA);
  const uds = cabecera.search(/\b(?:cant\w*|uds?|unid\w*|qte|quan\w*|qta)\b/);
  const anunciada = iva >= 0;
  const donde = zona.map((f) => {
    const nombre = f.t.search(/\p{L}{2}/u);
    if (!f.cifras.length || nombre < 0 || impuestoDe(f)) return null;
    const n = [...f.t.matchAll(NUMEROS)].filter((m) => m.index > nombre && m.index < f.cifras.at(-1).i && /\s$/.test(f.t.slice(0, m.index)))
      .map((m) => ({ i: m.index, f: m.index + m[0].length, v: Number(`${m[1]}.${m[2] ?? 0}`), entero: !m[2], pct: !!m[3] }));
    const valen = n.filter((x) => EN_COLUMNA.has(x.v) && (x.pct || anunciada || /\s{2}$/.test(f.t.slice(0, x.i))));
    // Si las unidades van detrás del IVA, con un solo entero a la vista son las unidades.
    const x = anunciada && uds > iva ? (n.filter((y) => y.entero).length > 1 || !valen[0]?.entero ? valen[0] : null) : valen.at(-1);
    if (!x || x.pct || x.entero) return x ?? null;
    // Si multiplicado por las unidades da el importe, es un precio de verdad.
    const u = Number(f.t.match(/^\W{0,2}(\d{1,3})\b/)?.[1] ?? 1);
    return Math.round(u * x.v * 100) === f.cifras.at(-1).v ? null : x;
  });
  const conPrecio = zona.filter((f) => f.cifras.length && /\p{L}{2}/u.test(f.t) && !impuestoDe(f)).length;
  const hay = donde.filter(Boolean).length;
  if (!hay || hay < conPrecio * (anunciada ? 0.5 : 0.8) || (!anunciada && hay < 3)) return { filas: zona, hay: anunciada };
  // «BOCADILLO  7,00» y, en la fila de debajo, «7,00  41,00»: el papel ha partido la fila por la columna del IVA.
  const partida = (k) => {
    const [f, g] = [zona[k], zona[k + 1]];
    return !!f && !!g && anunciada && !donde[k] && f.cifras.length === 1 && /\p{L}{2}/u.test(f.t) && !/\p{L}{2}/u.test(g.t) && g.cifras.length > 1
      && EN_COLUMNA.has(f.cifras[0].v / 100) && f.cifras[0].v === g.cifras[0].v;
  };
  const tapa = (f, c) => ({ ...f, t: f.t.slice(0, c.i) + ' '.repeat(c.f - c.i) + f.t.slice(c.f), cifras: f.cifras.filter((y) => y !== c) });
  return {
    hay: true,
    filas: zona.map((f, k) => {
      const x = donde[k];
      if (partida(k) || partida(k - 1)) return tapa(f, f.cifras[0]);
      if (!x || x.pct) return f; // con su «%» no cuenta como precio, y se quita al poner bonito el nombre
      return { ...f, t: f.t.slice(0, x.i) + ' '.repeat(x.f - x.i) + f.t.slice(x.f), cifras: f.cifras.filter((c) => c.f <= x.i || c.i >= x.f) };
    }),
  };
}

/** ¿El «precio por unidad» de una línea es en realidad su precio sin IVA, o su propio IVA? */
export function esPrecioSinIva(cifras, uds, texto, hayColumna) {
  const v = cifras.map((c) => c.v);
  const cent = v.at(-1);
  const uni = v.at(-2);
  if (!(uni > 0) || uni * uds === cent) return false;
  if (v.length > 2 && v.at(-3) + uni === cent && tipoDe(v.at(-3), uni) !== null) return true;
  const pct = porCiento(texto);
  const tipos = pct !== null ? [pct] : hayColumna ? TIPOS : [];
  return tipos.some((t) => t > 0 && Math.abs((uni * uds * (100 + t)) / 100 - cent) <= Math.max(1, uds));
}

// ---------- La cuenta: ¿va dentro o aparte? ----------

/** Cuánto puede ser el impuesto entero: todas las filas, solo las de antes o las de después del total, o una suelta. */
function posibles(impuestos) {
  const con = impuestos.filter((x) => x.cuota > 0);
  const unicas = (xs) => xs.filter((x, i) => xs.findIndex((y) => y.cuota === x.cuota && y.tipo === x.tipo) === i);
  // La tabla impresa dos veces y leída distinta una de ellas: una fila de cada tipo, en todas sus combinaciones.
  const tipos = [...new Set(con.map((x) => x.tipo))];
  const mezclas = tipos.includes(null) || tipos.length > 4 ? [] : tipos.reduce((ms, t) => ms.flatMap((m) => unicas(con.filter((x) => x.tipo === t)).slice(0, 3).map((x) => [...m, x])), [[]]);
  const repetido = (g) => g.some((x, i) => x.tipo !== null && g.some((y, j) => j < i && y.tipo === x.tipo));
  const grupos = [con, con.filter((x) => x.antes), con.filter((x) => !x.antes)]
    .flatMap((g) => [unicas(g.filter((x) => x.base !== null)), unicas(g.filter((x) => x.tipo !== null)), unicas(g), g])
    .filter((g) => !repetido(g)).concat(mezclas, con.map((x) => [x]));
  /** @type {Map<number, Impuesto[]>} */
  const m = new Map();
  for (const g of grupos) {
    const cuota = g.reduce((a, x) => a + x.cuota, 0);
    if (cuota > 0 && !m.has(cuota)) m.set(cuota, g);
  }
  return [...m].map(([cuota, filas]) => ({ cuota, filas }));
}

/** Lo que suman la base y el impuesto, estén o no en la misma fila: el total que sale de la tabla. */
export function totalesDe(impuestos) {
  const bases = [...basesDe(impuestos)].filter((b) => b > 0);
  return posibles(impuestos).flatMap((c) => bases.map((b) => b + c.cuota));
}

/** Las bases impresas: cada una y, con varios tipos, todas juntas. */
function basesDe(impuestos) {
  const unicas = [...new Set(impuestos.map((x) => x.base).filter((x) => x > 0))];
  return new Set([...unicas, unicas.reduce((a, x) => a + x, 0)]);
}

/** La línea que se añade: «IVA 10 %», o «IVA» si hay varios tipos. */
function lineaIva(filas, cent) {
  const tipos = [...new Set(filas.map((x) => x.tipo).filter((t) => t))];
  const n = filas.find((x) => x.n !== 'IVA')?.n ?? 'IVA';
  return { n: tipos.length === 1 ? `${n} ${String(tipos[0]).replace('.', ',')} %` : n, cent, iva: true };
}

/** ¿El impuesto está calculado sobre `total`, y no dentro de él? Con importes muy pequeños no se distingue: entonces, dentro. */
const sobre = (total, cuota, tipo) => falla(total, cuota, tipo) <= 0.51 && Math.abs((total * tipo) / (100 + tipo) - cuota) > 1;

/** ¿Puede ser ese el impuesto de unos productos que suman `s`? Con el tipo impreso y sin su base, tiene que salir de ahí. */
function cabe(s, { cuota, filas }) {
  const tipos = filas.map((x) => x.tipo);
  if (filas.some((x) => x.base !== null || x.tipo === null) || tipoQueFalta(s, cuota)) return true; // o da un IVA justo, y es el «10 %» lo que se ha leído mal
  return cuota >= (s * Math.min(...tipos)) / 100 - 2 && cuota <= (s * Math.max(...tipos)) / 100 + 2;
}

/**
 * Decide con la cuenta (SPEC 3.30, reglas 2, 3 y 5 del IVA).
 * @param {object} o
 * @param {number} o.suma lo que suman los productos
 * @param {{ n: string, cent: number }[]} o.ajustes servicio y descuentos de entre el subtotal y el total
 * @param {(Impuesto & { antes: boolean })[]} o.impuestos `antes`: está por encima del total
 * @param {number|null} o.total el primero que se ha leído
 * @param {number[]} o.pagos los demás totales y pagos impresos
 * @param {number[]} o.sueltas los demás importes de debajo del total, sin lo entregado en efectivo
 * @param {(v: number) => boolean} o.vista ¿está impreso como total ese importe, aunque no se lea su último número?
 * @param {boolean} o.dicho el ticket pone «IVA incluido»
 * @param {boolean} o.cobrado ese total es lo que se ha cobrado
 * @returns {{ total: number|null, ajustes: { n: string, cent: number, iva?: true }[], duda: number|null, cerca?: true, esBase?: true }|null} null si la cuenta no sale; `cerca`: sale por un par de
 *   céntimos de redondeo; `esBase`: lo que pone como total es la base, y lo que se paga no se lee
 */
export function decideIva({ suma, ajustes, impuestos, total, pagos, sueltas, vista, dicho, cobrado }) {
  if (suma <= 0) return null;
  const extra = ajustes.reduce((a, x) => a + x.cent, 0);
  const cuotas = posibles(impuestos).filter((c) => c.cuota <= (suma + Math.max(0, extra)) * TOPE);
  const bases = basesDe(impuestos);
  const formas = extra ? [[suma + extra, ajustes], [suma, []]] : [[suma, []]];

  if (total === null) {
    // Sin total: si los productos dan la base impresa, sus precios no llevan el IVA. El total lo escribe la persona.
    for (const [s, a] of formas) {
      const c = bases.has(s) && cuotas.find((x) => x.filas.every((y) => y.tipo) && Math.abs(x.filas.reduce((n, y) => n + (y.base ?? s), 0) - s) <= 2);
      if (c) return { total: pagos.includes(s + c.cuota) || vista(s + c.cuota) ? s + c.cuota : null, ajustes: [...a, lineaIva(c.filas, c.cuota)], duda: null };
    }
    return null;
  }
  for (const [s, a] of formas) {
    if (s !== total) continue;
    // Los productos dan el primer total. ¿Hay otro mayor, justo con el IVA encima? Entonces ese es el que se paga.
    const luego = cuotas.find((c) => pagos.includes(total + c.cuota) || sueltas.includes(total + c.cuota) || vista(total + c.cuota));
    if (luego) return { total: total + luego.cuota, ajustes: [...a, lineaIva(luego.filas, luego.cuota)], duda: null };
    // «Total 36,00» y debajo «IVA 10% 3,60», sin ningún otro total: ese IVA no va dentro de 36,00. Se pregunta, salvo que
    // el ticket diga que ya va incluido o que lo pruebe su base. Si estaba por encima, el total ya lo cuenta.
    const probado = cobrado || cuotas.some((c) => bases.has(total - c.cuota));
    // «Base imponible 36,00», «IVA 10%» y el impuesto sin leer: 36,00 no es lo que se paga, y no se sabe cuánto es.
    if (!probado && bases.has(total) && impuestos.some((x) => x.tipo > 0 && x.cuota === null && x.base === null)) return { total: null, ajustes: a, duda: null, esBase: true };
    const encima = !probado && !dicho && cuotas.find((c) => c.filas.every((x) => !x.antes) && (bases.has(total)
      || (c.filas.length === 1 && (c.filas[0].tipo ? [c.filas[0].tipo] : TIPOS_AQUI).some((t) => sobre(total, c.cuota, t)))));
    return { total, ajustes: a, duda: encima ? encima.cuota : null };
  }
  for (const [s, a] of formas) {
    const c = cuotas.find((x) => s + x.cuota === total && cabe(s, x));
    if (c) return { total, ajustes: [...a, lineaIva(c.filas, c.cuota)], duda: null };
    // Los precios sin IVA, redondeados uno a uno, pueden irse un par de céntimos de la base impresa.
    const cerca = a === ajustes && cuotas.find((x) => bases.has(total - x.cuota) && Math.abs(s + x.cuota - total) <= 2);
    if (cerca) return { total, ajustes: [...a, lineaIva(cerca.filas, total - s)], duda: null, cerca: true };
  }
  return null;
}

/**
 * Cuántas de las últimas líneas son en realidad el desglose del IVA, aunque el papel arrugado no deje leer sus palabras:
 * al quitarlas, la cuenta sale justa, y sus importes son la base y el impuesto de ese total.
 * @param {{ cent: number, dto: boolean }[]} lineas
 * @param {number|null} total
 */
export function colaDeIva(lineas, total) {
  if (total === null || total <= 0) return 0;
  const todas = lineas.reduce((a, l) => a + l.cent, 0);
  let cola = 0;
  for (let k = 1; k <= Math.min(6, lineas.length - 1); k++) {
    cola += lineas.at(-k).cent;
    if (todas - cola !== total) continue;
    const v = lineas.slice(-k).map((l) => l.cent);
    if (lineas.slice(-k).some((l) => l.dto || l.cent <= 0)) return 0;
    const delTotal = (x) => TIPOS.some((t) => Math.abs((total * t) / (100 + t) - x) <= 1 || Math.abs((total * 100) / (100 + t) - x) <= 1);
    const emparejada = (x) => v.some((y) => y !== x && (tipoDe(x, y) !== null || tipoDe(y, x) !== null));
    return v.every((x) => delTotal(x) || emparejada(x)) ? k : 0;
  }
  return 0;
}

/** Si lo que falta es justo el IVA de los productos, su tipo: para proponerlo cuando no se ha podido leer. */
export const tipoQueFalta = (suma, falta) => TIPOS_AQUI.find((t) => cuadraTipo(suma, falta, t)) ?? null;
