// Leer un ticket (SPEC 3.30): de los trozos de texto que da el lector del iPhone a líneas con su precio,
// y las reglas que dicen si la lectura es de fiar. Puro: sin interfaz ni red. Importes en enteros:
// céntimos o, con `dec: 0`, la unidad de las monedas que no usan céntimos.
// Los casos salen de fotos reales; resultados y límites, en prototype/ticket/PRUEBAS.md. El IVA, en ticket-iva.js.
import { conSiglas, conTantos, impuestoDe, tablaDe, sinColumna, esPrecioSinIva, decideIva, colaDeIva, totalesDe, tipoQueFalta, letrasDeMas, YA_DENTRO } from './ticket-iva.js?v=0.9.58';

/**
 * @typedef {[number, number]} Punto en píxeles, con la y hacia abajo
 * @typedef {{ t: string, tl: Punto, tr: Punto, bl: Punto, br: Punto }} Trozo texto leído y sus cuatro esquinas
 * @typedef {{ v: number, i: number, f: number, rota?: true }} Cifra importe dentro de un texto: valor, y dónde empieza y acaba; `rota`: no se ha leído su último número
 * @typedef {{ t: string, b: string, cifras: Cifra[], duda: number }} Fila una fila del ticket; `b`, sin acentos ni mayúsculas y con las siglas del IVA siempre igual
 * @typedef {object} Linea
 * @property {string} n nombre, o vacío si no se ha leído
 * @property {number} uds unidades (1 si va a peso)
 * @property {number} cent importe de la línea
 * @property {number|null} uni precio por unidad o por kilo, si sale impreso
 * @property {number|null} q cantidad impresa, también con decimales; null si no sale
 * @property {boolean} peso va a peso
 * @property {boolean} dto es un descuento
 * @property {boolean} calc el importe no se ha leído: sale de cantidad por precio
 * @property {boolean} ambigua puede que la cifra del final o del principio sean unidades
 * @property {number} duda 0 a 1: lo cerca que queda el precio de ser de otra fila
 * @typedef {{ lineas: Linea[], ajustes: { n: string, cent: number, iva?: true }[], dudaIva: number|null, total: number|null, articulos: number|null, sueltos: { t: string, por: 'sin precio'|'raro'|'cantidad suelta' }[], esBase?: true, deMas?: number }} Lectura
 *   `ajustes`: lo que se suma o se resta a las líneas para dar el total: el servicio, un descuento o el IVA que va aparte.
 *   `deMas`: lo que el ticket cuenta como artículos y no está en las líneas (a 0,00), menos los suplementos, que no cuenta.
 *   `dudaIva`: un IVA que no se sabe si va ya dentro del total. `esBase`: el total no se lee, y lo que lo parecía es la base del IVA
 */

// ---------- Palabras de los tickets (español, catalán, francés, italiano, portugués, alemán, neerlandés, inglés e indonesio) ----------

const TOTAL = /(?<![a-z0-9])[t!][o0][t!1]al ttc|\b(tota[l1i]e?|[a-z0-9]otal|t[a-z0-9]tal|to[a-z0-9]al|tot[a-z0-9]l|[t!][o0][t!]al|totaux|gesamtsumme|rechnungsbetrag|tot|a pagar|a payer|payer|importe total|net ttc|summe|gesamt|zu zahlen|grand ?total|totaal|amount due|suma|ukupno)\b/;
const NO_TOTAL = /\bsub\W{0,2}t|\bsu[a-z]tota|sous ?-?total|zwischensumme|total ?ht|total ?tva|total (de )?(articul|art\b|ligne|qty|item)|total (remise|descuento|dto)|base|cuota|nombre|num\b|economi|ahorr|restant|points|puntos/;
/**
 * Red de seguridad (18/12/2026): una línea cuyo nombre dice «total» nunca es un gasto, aunque se haya colado
 * (por ejemplo «TOTAL (IMPUESTOS INC.)», que parece de impuestos). Si no se encontró total, es el total.
 */
const DICE_TOTAL = /\b(sub\W{0,2})?(tota[l1i]e?|totaux|totaal|gesamt\w*|summe|grand ?total|a pagar|a payer|zu zahlen|amount due)\b/;
const SUBTOTAL = /\bsub\W{0,2}t|\bsu[a-z]tota|sous ?-?total|zwischens|\btotal ?ht\b/;
const PAGO = /tarjeta|tarj\b|efectivo|contado|entregado|cambio|metalico|visa|mastercard|carte|cartes|\bcb\b|especes|rendu|bancari|credit|debit|cash|change|tunai|kembali|\bcard\b|\bedc\b|bizum|contactless|pago diferido|venta\b|recu|paiement|reglement|bargeld|contanti|resto/;
const ENTREGADO = /entreg|cambio|rendu|efectivo|cash|tunai/;
const IVA = /\b(iva|tva|mwst|vat|btw|igic|ust|base imp|cuota|bimp|b\.? ?imp|ht|ttc|tipo|taux)\b|impuesto/;
const PAGA = /pagar|payer/;
const AJUSTE = /serv(ice|icio|\b)|redondeo|round|pembulatan|propina|\btip\b|gratuity|suplemento|cubierto|delivery|gastos de envio/;
const DESCUENTO = /descuen|\boffert|\bdto\b|\bdcto\b|desc\b|promo|ahorro|remise|reduction|rabatt|sconto|discount|\bdisc\b|cupon|vale\b|oferta|bonific/;
/** Un total con propina no es otro total: es una sugerencia. */
const CON_PROPINA = /propina|\btip\b|pourboire|gratuity|serv/;
const DESCUENTO_SEGURO = /desc|dto|dcto|remise|reduct|rabatt|sconto|disc/;
/** El iPhone lee «comensa 1» por «comensal». */
const POR_PERSONA = /par personne|par couvert|(?:por|x|\/) ?(?:persona|comensa|cubierto|pax)|per person|(?:cv|couvert|ticket|panier) moyen|(?:ticket|precio) medio|total restant/;
const CABECERA = /descripc|descriz|denomina|prezzo|\bpreco\b|designation|\bimporte\b|p\. ?unit|precio|\bqte\b|\bund\b|\beuros?\b.*tot|libelle|iva incluido|quantite|\bp\.?u\b|produit|articulo/;
const CABECERA_ENTERA = /(descripci|descrizi|designation|libell|produ[ck]t|article|articulo|concepto).*(total|precio|import|pvp|\bp\.? ?u|prix|montant|unit|preis|prez)/;
/** Lo que va entre la dirección y los artículos: la fecha, la mesa, quién atiende. Nunca es el nombre de un producto. */
const DATOS = /\d ?(?:de )?(?:ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic)[a-z]*\.? ?(?:de )?\d{2}|\d[/-]\d\d[/-]\d|\d:\d\d|\b(?:sala|mesa|comensales|pax|camarer[oa]|atendi\w*|identificador|fecha|hora|cuenta|proforma|no fiscal|simplificada)\b|^\W*(?:ticket|factura|nota|original|copia)\b/;
const COLUMNA_UDS = /\b(qte|quan|quant|quantite|cant|cantidad|uds?|unid|unidades|menge|qta)\b/;
const LOCAL = /\b(tel|tlf|telf|telefon\w*|cif|nif|siret|rcs|rue|avda|av|calle|c\/|tva fr|lote)\b|c\.josep/;
const ARTICULOS = /(\d{1,3}) ?(?:art\b|art\.|articul|article|items?\b|ligne)|(?:n\w*\.? ?(?:total|de)? ?(?:art|ligne|lin|articl)[^\d]{0,22}|articul[^\d]{0,14}|items?[^\d]{0,6}|qty[^\d]{0,4})(\d{1,3})(?![\d.,])/;

// ---------- Formas de escribir cantidades ----------

/** «2 x Caña», «3 Caña», «1.000 x». El 7 de «7 Up» no es una cantidad. */
const CANTIDAD = /^\W{0,2}(?!7\s?[uU][pP]\b)(\d{1,3})(?:[.,]0{1,3})?\s*(?:[xX×*]|uds?\b|pcs\b|\s)\s*/;
/** «x4 Bola de helado». */
const POR_DELANTE = /^\W{0,2}[xX×](\d{1,2})\s+(?=[\p{L}\d])/u;
/** «Bola de helado x 4». */
const POR_DETRAS = /\s+[xX×]\s?(\d{1,2})$/;
/** «2,35 x 3». */
const PRECIO_POR_UDS = /(\d{1,4}[.,]\s?\d{2})\s*[xX×*]\s*(\d{1,3})(?![\d.,])/;
/** «0,968 kg 2,89 €/kg». */
const KILOS = /(\d{1,3}[.,]\d{1,3})\s*kg\s+(\d{1,3}[.,]\d{2})\s*\/\s*kg/i;
/** «3 x 2,35», «0,483kg NET x 2,69». */
const UDS_POR_PRECIO = /(\d{1,3}(?:[.,]\d{1,3})?)\s*(?:kg|g|l|ud|uds|un|unitats|eur)?\s*(?:net)?\s*[xX×*@]\s*[@(]?\s*(?:rp\.?\s?)?/i;
/** «2 unitats x», antes del precio. */
const SOLO_UNIDADES = /^\W*(\d{1,3})?\W*(?:unitat[se]?|uni|unid|unidades|uds?|pcs|stk)\b\W*x?\W*$/i;
/** «2 unitats x» con el precio ilegible. */
const UNIDADES_SIN_PRECIO = /^\W{0,2}(\d{1,2})\W*(?:unitat?\w*|uds?|unid\w*|uni)\b\W*[xX]/i;
/** Lo que no es el nombre de nada: medidas, referencias, paréntesis. */
const SIN_NOMBRE = /^\W*[(@]|^\W*(?:(?:\d+(?:[.,]\d+)?)?\W*(?:x|pcs|uds?|un|uni|unid|unidades|unitat[se]?|stk|kg|g|l|ml|cl|net)\b\W*)+$|^\W*(?:ref|cod|ean|plu|art)\b\W*[\d\s./-]*$/i;

/** Como mucho, unidades que se deducen dividiendo el importe entre el precio. */
const MAX_UDS = 50;
/** A partir de aquí no está claro de qué fila es un precio. */
const DUDA_MAX = 0.7;

const llano = (t) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const letras = (t) => (t.match(/\p{L}/gu) ?? []).length;
const suma = (lineas) => lineas.reduce((a, l) => a + l.cent, 0);

// ---------- De trozos sueltos a filas ----------

const medio = (a) => a.sort((x, y) => x - y)[a.length >> 1] ?? 0;

/** El lector de Android (Google) dibuja la caja de cada texto más baja que el de iPhone (Apple): la mitad de las veces, 1,28 veces o más. */
const ALTO_GOOGLE = 1.28;

/**
 * Pone las cajas del lector de Google con el alto de las de Apple, que es con el que se ajustó todo lo de aquí: sin esto, en un
 * ticket torcido un importe se quedaba fuera de su fila. Medido con los dos lectores sobre los mismos 960 tickets (30/12/2026).
 * También confunde a veces la O con un cero («T0TAL», «T0STADA»): entre dos letras no hay ceros.
 * @param {Trozo[]} trozos
 * @returns {Trozo[]}
 */
export function cajasDeGoogle(trozos) {
  const k = (ALTO_GOOGLE - 1) / 2;
  const estira = (p, q) => [p[0] + (p[0] - q[0]) * k, p[1] + (p[1] - q[1]) * k];
  const conO = (t) => t.replace(/(\p{L})0(?=\p{L})/gu, (_, l) => l + (l === l.toUpperCase() ? 'O' : 'o'));
  return trozos.map(({ t, tl, tr, bl, br }) => ({ t: conO(t), tl: estira(tl, bl), tr: estira(tr, br), bl: estira(bl, tl), br: estira(br, tr) }));
}

/** Giros de cuarto de vuelta: el texto que va hacia abajo, del revés o hacia arriba pasa a ir hacia la derecha. */
const GIROS = [null, ([x, y]) => [y, -x], ([x, y]) => [-x, -y], ([x, y]) => [-y, x]];

/**
 * Endereza una foto tumbada o del revés, según hacia dónde va la mayoría del texto.
 * Sin esto, un ticket del revés se leía de abajo arriba y hasta podía cuadrar.
 * @param {Trozo[]} trozos
 * @returns {Trozo[]}
 */
export function endereza(trozos) {
  const votos = [0, 0, 0, 0];
  for (const { t, tl, tr } of trozos) votos[(Math.round(Math.atan2(tr[1] - tl[1], tr[0] - tl[0]) / (Math.PI / 2)) + 4) % 4] += t.length;
  const gira = GIROS[votos.indexOf(Math.max(...votos))];
  return gira ? trozos.map(({ t, tl, tr, bl, br }) => ({ t, tl: gira(tl), tr: gira(tr), bl: gira(bl), br: gira(br) })) : trozos;
}

/**
 * Junta los trozos que están a la misma altura, siguiendo la inclinación de cada uno: aguanta el papel girado o curvado.
 * @param {Trozo[]} trozos
 * @param {number} [giro] inclinación de más, para probar otra lectura del papel torcido
 */
export function enFilas(trozos, giro = 0) {
  const cajas = trozos.map((l) => {
    const ancho = l.tr[0] - l.tl[0] || 1;
    return {
      t: l.t.trim(),
      x0: (l.tl[0] + l.bl[0]) / 2, x1: (l.tr[0] + l.br[0]) / 2,
      y0: (l.tl[1] + l.bl[1]) / 2, y1: (l.tr[1] + l.br[1]) / 2,
      m: (l.tr[1] - l.tl[1] + (l.br[1] - l.bl[1])) / 2 / ancho,
      h: (Math.hypot(l.bl[0] - l.tl[0], l.bl[1] - l.tl[1]) + Math.hypot(l.br[0] - l.tr[0], l.br[1] - l.tr[1])) / 2,
      ancho,
      duda: 0,
    };
  }).filter((c) => c.t);
  // Los trozos cortos no dicen bien su inclinación: se les pone la de la mayoría.
  const inclina = medio(cajas.filter((c) => c.ancho > c.h * 4).map((c) => c.m));
  for (const c of cajas) if (c.ancho < c.h * 4 || Math.abs(c.m - inclina) > 0.12) c.m = inclina;
  for (const c of cajas) c.m += giro;

  cajas.sort((a, b) => a.x0 - b.x0);
  /** @type {(typeof cajas)[]} */
  const filas = [];
  for (const c of cajas) {
    let mejor = null;
    let otra = Infinity; // a qué distancia queda la segunda fila más cercana
    for (const fila of filas) {
      const u = fila.at(-1);
      if (c.x0 < u.x1 - c.h * 0.6) continue;
      const d = Math.abs(u.y1 + ((u.m + c.m) / 2) * (c.x0 - u.x1) - c.y0);
      if (d < Math.min(u.h, c.h) * 0.62 && (!mejor || d < mejor.d)) {
        if (mejor) otra = Math.min(otra, mejor.d);
        mejor = { fila, d };
      } else otra = Math.min(otra, d);
    }
    if (mejor) {
      c.duda = mejor.d / otra;
      mejor.fila.push(c);
    } else filas.push([c]);
  }
  const alto = (f) => f[0].y0 - (inclina + giro) * f[0].x0;
  return filas.sort((a, b) => alto(a) - alto(b));
}

/**
 * El sitio de una línea en la foto, de 0 a 1: de `x0` a `x1`, el medio de la letra a la izquierda (`yi`) y a la derecha (`yd`), y su alto.
 * @typedef {{ x0: number, x1: number, yi: number, yd: number, h: number }} Marca
 */

/** Si de una línea solo se ha leído el precio (o solo el nombre), cuánto margen puede faltarle antes de estirarla. */
const FALTA = 0.12;

/**
 * Dónde está cada línea en la foto: una marca por línea, en su orden. Vacío si la foto está tumbada (ahí las líneas van de lado)
 * o si no se encuentra ninguna. Las que no se encuentran (el precio salió de multiplicar) se ponen entre sus vecinas, y a las que
 * les falta un lado se las estira hasta el margen de las demás.
 * @param {Trozo[]} trozos
 * @param {Linea[]} lineas las que se han leído: solo se marcan sus filas, no la dirección ni los impuestos
 * @param {number} ancho de la foto, en los píxeles de los trozos
 * @param {number} alto
 * @param {number} dec
 * @returns {Marca[]}
 */
export function renglones(trozos, lineas, ancho, alto, dec = 2) {
  if (!alto || !ancho || endereza(trozos) !== trozos) return [];
  const filas = enFilas(trozos).map((f) => ({ f, precio: Math.abs(cifrasDe(limpia(f.map((c) => c.t).join('  ')), dec).at(-1)?.v ?? NaN) }));
  let desde = 0;
  /** @type {(Marca|null)[]} */
  const marcas = lineas.map((l) => {
    const i = filas.findIndex((x, j) => j >= desde && x.precio === Math.abs(l.cent));
    if (i < 0) return null;
    desde = i + 1;
    const { f } = filas[i];
    return { x0: Math.min(...f.map((c) => c.x0)) / ancho, x1: Math.max(...f.map((c) => c.x1)) / ancho, yi: f[0].y0 / alto, yd: f.at(-1).y1 / alto, h: Math.max(...f.map((c) => c.h)) / alto };
  });
  const vistas = marcas.flatMap((m) => m ?? []);
  if (!vistas.length) return [];

  const izq = medio(vistas.map((m) => m.x0)), der = medio(vistas.map((m) => m.x1)), h = medio(vistas.map((m) => m.h));
  const cae = medio(vistas.map((m) => (m.yd - m.yi) / (m.x1 - m.x0)));
  for (const m of vistas) {
    if (m.x0 > izq + FALTA) { m.yi = m.yd - cae * (m.x1 - izq); m.x0 = izq; }
    if (m.x1 < der - FALTA) { m.yd = m.yi + cae * (der - m.x0); m.x1 = der; }
  }
  /** A qué altura está una línea en el margen izquierdo: con el papel torcido, solo ahí se pueden comparar. */
  const altura = (m) => m.yi - cae * (m.x0 - izq);
  const sabidas = marcas.flatMap((m, i) => (m ? [[i, altura(m)]] : []));
  const [a, z] = [sabidas[0], sabidas.at(-1)], paso = z[0] > a[0] ? (z[1] - a[1]) / (z[0] - a[0]) : h * 1.6;
  return marcas.map((m, i) => {
    if (m) return m;
    const antes = sabidas.findLast(([j]) => j < i), luego = sabidas.find(([j]) => j > i);
    const y = antes && luego ? antes[1] + ((luego[1] - antes[1]) * (i - antes[0])) / (luego[0] - antes[0]) : antes ? antes[1] + paso * (i - antes[0]) : luego[1] - paso * (luego[0] - i);
    return { x0: izq, x1: der, yi: y, yd: y + cae * (der - izq), h };
  });
}

const CON_CENTIMOS = /(-\s?)?(?<![\d.,])(\d{1,3}(?:\.\d{3})+|\d{1,4})?\s?[.,]\s?(\d{2})(?![\d]|\s?%|[.,]\d|(?:l|L|cl|ml|kg|gr?|cm)\b)(\s?-(?!\s?\d))?/g;
const SIN_CENTIMOS = /(-\s?)?(?<![\d.,])(\d{1,3}(?:[.,]\s?\d{3})+|\d{3,7})(?:[.,]00)?(?![\d]|\s?%)(\s?-(?!\d))?/g;

/**
 * Los importes que hay en un texto.
 * @param {string} t
 * @param {number} dec 2, o 0 en monedas sin céntimos
 * @returns {Cifra[]}
 */
export function cifrasDe(t, dec = 2) {
  const r = [];
  if (dec === 0) {
    for (const m of t.matchAll(SIN_CENTIMOS)) {
      const v = Number(m[2].replace(/[.,\s]/g, ''));
      r.push({ v: m[1] || m[3] ? -v : v, i: m.index, f: m.index + m[0].length });
    }
    return r;
  }
  for (const m of t.matchAll(CON_CENTIMOS)) {
    if (!m[2] && !/(^|\s)$/.test(t.slice(0, m.index))) continue; // «,50» solo vale si va suelto
    const v = Number((m[2] ?? '0').replace(/\./g, '')) * 100 + Number(m[3]);
    r.push({ v: m[1] || m[4] ? -v : v, i: m.index, f: m.index + m[0].length });
  }
  return r;
}

/** «102,9ął»: el lector no ha sabido leer el último número, cosa que le pasa con los ceros que llevan una raya por dentro. */
const ROTA = /(?<![\d.,])(\d{1,4}[.,]\s?\d)(?:[^\x00-\x7F€\s]|[zeosQODS]){1,5}(?=\s|$)/g;
/** «10,00ąłął»: lo que sobra detrás de un importe entero. */
const RESTOS = /(\d[.,]\s?\d{2})[^\x00-\x7F€\s]{1,5}(?=\s|$)/g;

/** El texto de una fila, sin símbolos de moneda y con las confusiones típicas del lector arregladas. */
const limpia = (t) => conTantos(t)
  .replace(/(?<![\d.,])\d{1,3}(?:,\d{3})+\.\d{2}(?![\d.,])/g, (n) => n.replace(/,/g, '').replace('.', ',')) // «1,234.50», a la inglesa
  .replace(/(\d[.,]\s?\d)(?:₴(?=\s|$)|[€₴](?=[^\x00-\x7F€\s]))/g, '$1ø')
  .replace(/(?<![\p{L}\d.,])[eеoOоО€]([.,]\s?\d{2})(?![\d.,])/gu, '0$1') // «e,90»: el cero con una raya por dentro
  .replace(/(\d)[.,]{2}(?=\d{2}(?!\d))/g, '$1,') // «55..20»
  .replace(/[Rr][PprR]\.?\s?(?=\d)/g, '') // rupias: «Rp 12.000»
  .replace(/(\d)[oO](?=[\d.,]|\b)/g, '$10') // «1O,50»
  .replace(/(\d)\s?€\s?(\d{2})(?!\d|\s?[.,€])/g, '$1,$2') // «4€50»
  .replace(/[€$₴]|\bEUR(?:OS?|S)?\b(?!\/)/gi, ' ')
  .replace(/\s{3,}/g, '  ')
  .trim();

// ---------- Qué dice cada fila ----------

const esTotal = (f) => TOTAL.test(f.b) && !NO_TOTAL.test(f.b) && (f.cifras.length > 0 || !COLUMNA_UDS.test(f.b)) && (!IVA.test(f.b) || PAGA.test(f.b) || YA_DENTRO.test(f.b));
const esSubtotal = (f) => SUBTOTAL.test(f.b);
/** «Número de artículos: 12», pero no «2 artículos de limpieza 3,00». */
const cuentaArticulos = (f) => ARTICULOS.test(f.b) && /^\W*(n|\d|total|item|articul)/.test(f.b) && !/^\W*\d+\W+(?!art|lign|item)\w/.test(f.b);
/** La cabecera de la tabla de impuestos («Base  IVA  Total»), que ya no es de los artículos. */
const esIva = (f) => (DESCUENTO.test(f.b) || esTotal(f) ? null : impuestoDe(f));
const cabeceraIva = (f) => IVA.test(f.b) && !/\d/.test(f.b) && letras(f.t) < 30 && !/incl/.test(f.b);

/** La primera fila de los artículos: la de después de la dirección y de la cabecera de la tabla. */
function dondeEmpieza(filas, primera) {
  let ini = 0;
  const hasta = primera < 0 ? filas.length : primera + 1;
  for (let i = 0; i < Math.min(hasta, filas.length); i++) {
    const f = filas[i];
    if ((CABECERA.test(f.b) && !f.cifras.length) || LOCAL.test(f.b)) ini = i + 1;
  }
  // La cabecera entera («Descripción  Precio  Importe») manda, salvo que por encima ya haya artículos.
  const cab = filas.findIndex((f) => CABECERA_ENTERA.test(f.b) && !f.cifras.length);
  const encima = filas.slice(0, Math.max(cab, 0)).filter((f) => f.cifras.length && !esTotal(f) && !PAGO.test(f.b) && !DESCUENTO.test(f.b) && letras(f.t) > 2);
  return cab >= 0 && encima.length < 2 ? cab + 1 : ini;
}

/**
 * Dónde acaban los artículos, el total impreso y lo que se suma o se resta entre el subtotal y el total.
 * Sin ningún importe por encima, «Subtotal» o «Total» es el título del ticket, no su final (28/12/2026, un ticket de Luis).
 * @param {number} saltos cuántos finales pasar por alto: el primero era otra cosa
 */
function buscaTotal(filas, ini, primera, saltos) {
  let fin = -1;
  let pasados = 0;
  let total = null;
  let donde = filas.length; // la fila del total
  let sub = null;
  const ajustes = [];
  /**
   * El importe de una fila o, si va sin él, el de la fila vecina que solo lleva una cifra: primero la de debajo.
   * La de encima solo vale si ya no es de los artículos: si no, el precio del último pasaría por total.
   */
  const importeDe = (i) => {
    if (filas[i].cifras.length) return filas[i].cifras.at(-1).v;
    const sola = [filas[i + 1], i > fin ? filas[i - 1] : null].find((g) => g?.cifras.length === 1 && letras(g.t) <= 2);
    return sola ? sola.cifras[0].v : null;
  };
  const debajo = (i) => filas.slice(i + 1).filter((f) => f.cifras.length);
  for (let i = ini; i < filas.length; i++) {
    const f = filas[i];
    if (fin < 0 && i > ini) {
      const pasada = i > primera;
      const titulo = i < primera && (debajo(i).length > 2 || filas.slice(i + 1).some((g) => esSubtotal(g) || esTotal(g)));
      const acaba = !titulo && (esSubtotal(f) || esTotal(f));
      if ((acaba || (pasada && ((PAGO.test(f.b) && f.cifras.length) || cabeceraIva(f) || cuentaArticulos(f)))) && (!acaba || pasados++ >= saltos)) fin = i;
    }
    if (fin < 0) continue;
    if (esSubtotal(f) && sub === null) {
      sub = importeDe(i);
      continue;
    }
    if (esTotal(f)) {
      const v = importeDe(i);
      if (v > 0) {
        total = v;
        donde = i;
        break;
      }
      continue;
    }
    if (sub !== null && !f.cifras.length && AJUSTE.test(f.b) && filas[i + 1]?.cifras.length === 1 && letras(filas[i + 1].t) < 2) {
      ajustes.push({ n: f.t, cent: filas[i + 1].cifras[0].v, rota: false }); // su importe, en la fila de debajo
    }
    if (sub !== null && f.cifras.length && !esIva(f) && (AJUSTE.test(f.b) || DESCUENTO.test(f.b) || f.cifras.at(-1).v < 0)) {
      const c = f.cifras.at(-1);
      ajustes.push({ n: f.t.slice(0, c.i).trim(), cent: DESCUENTO.test(f.b) ? -Math.abs(c.v) : c.v, rota: !!c.rota });
    }
  }
  if (fin < 0) fin = filas.length;
  // Algunos tickets ponen el total arriba, antes de los artículos.
  if (total === null) total = filas.slice(0, ini).find((f) => esTotal(f) && f.cifras.length)?.cifras.at(-1).v ?? null;
  return { fin, total, donde, ajustes };
}

/** Las filas de impuestos de debajo de los artículos, estén antes o después del total. Su importe puede ir en la fila de debajo. */
function impuestosDelPie(filas, fin, donde) {
  /** @type {ImpuestoLeido[]} */
  const r = [];
  for (let i = fin; i < filas.length; i++) {
    let f = filas[i];
    if (esTotal(f) || DESCUENTO.test(f.b) || LOCAL.test(f.b)) continue;
    if (!f.cifras.length && impuestoDe(f) && filas[i + 1]?.cifras.length && letras(filas[i + 1].t) < 2 && !tablaDe(filas[i + 1])) f = juntas(f, filas[++i]);
    const x = impuestoDe(f) ?? tablaDe(f); // también «IVA 10%» sin su importe: dice que hay un impuesto
    if (x) r.push({ ...x, fila: f, tras: -1, antes: i < donde });
  }
  return r;
}

/** Los importes a los que les falta el último número y que no salen enteros en otra fila. */
function rotosDe(filas) {
  const cifras = filas.flatMap((f) => f.cifras);
  const enteras = new Set(cifras.filter((c) => !c.rota).map((c) => Math.abs(c.v)));
  return new Set(cifras.filter((c) => c.rota).map((c) => Math.abs(c.v)).filter((v) => !enteras.has(v)));
}

/** Dos filas como una sola: el nombre arriba y su importe debajo. */
const juntas = (f, g) => ({ t: `${f.t}  ${g.t}`, b: `${f.b}  ${g.b}`, cifras: g.cifras.map((c) => ({ ...c, i: c.i + f.t.length + 2, f: c.f + f.t.length + 2 })), duda: Math.max(f.duda, g.duda) });

/** Los demás importes impresos que pueden ser lo que se paga: `totales`, los de una fila de total; `cobros`, lo que se ha cobrado. */
function otrosTotales(filas, fin, impuestos) {
  const totales = [];
  const pagos = [];
  const entregas = []; // «Efectivo 50,00» y «Cambio 13,60»
  const cobros = [];
  /** Los importes de una fila de pago o, si va sin ellos, el de la fila de debajo que solo lleva una cifra. */
  const importesDe = (i) => (filas[i].cifras.length || filas[i + 1]?.cifras.length !== 1 || letras(filas[i + 1].t) > 1 ? filas[i] : filas[i + 1]).cifras.map((c) => c.v);
  for (const [i, f] of filas.entries()) {
    if (i < fin) continue;
    if (esTotal(f) && !CON_PROPINA.test(f.b)) totales.push(...f.cifras.map((c) => c.v));
    else if (PAGO.test(f.b)) (ENTREGADO.test(f.b) ? entregas : cobros).push(...importesDe(i));
    if (esTotal(f) && PAGA.test(f.b)) cobros.push(...f.cifras.map((c) => c.v));
  }
  for (const a of entregas) for (const b of entregas) if (a > b && b > 0) cobros.push(a - b);
  pagos.push(...cobros);
  // De la tabla de impuestos, solo la cifra que ya los lleva: la base no es lo que se paga.
  const brutos = impuestos.filter(({ base, cuota, fila }) => base !== null && cuota !== null && fila.cifras.some((c) => c.v === base + cuota)).map((x) => x.base + x.cuota);
  pagos.push(...brutos);
  // Una cifra suelta por debajo del total y algo mayor: con el papel torcido, el total de verdad. No, si es de «Efectivo» o «Cambio».
  const deEntrega = (f) => !!f && !f.cifras.length && ENTREGADO.test(f.b);
  const sueltas = filas.flatMap((f, i) => (i >= fin && f.cifras.length === 1 && letras(f.t) < 2 && !deEntrega(filas[i - 1]) && !deEntrega(filas[i + 1]) ? [f.cifras[0].v] : []));
  // Todo lo impreso por debajo, menos lo entregado: si uno es justo el total más el IVA, es lo que se paga.
  const resto = filas.flatMap((f, i) => (i >= fin && !ENTREGADO.test(f.b) && !deEntrega(filas[i - 1]) ? f.cifras.map((c) => c.v) : [])).filter((v) => v > 0);
  return { totales: totales.filter((v) => v > 0), pagos: pagos.filter((v) => v > 0), cobros, sueltas, resto, brutos: suma([...new Set(brutos)].map((cent) => ({ cent }))) };
}

/**
 * «2 x 1,50 3,00», «1,50 x 2» o «0,968 kg 2,89 €/kg 2,80»: cantidad, precio e importe (null si no sale).
 * @returns {{ uds: number, uni: number, imp: number|null, resto: string }|null} `resto`: lo de delante, que puede ser el nombre
 */
function detalleDe(f, dec) {
  const tras = (m) => cifrasDe(f.t.slice(m.index + m[0].length), dec);
  const num = (t) => Number(t.replace(',', '.'));
  if (dec === 2) {
    const r = f.t.match(PRECIO_POR_UDS);
    if (r) {
      const uni = cifrasDe(r[1], dec)[0]?.v;
      const uds = Number(r[2]);
      const resto = tras(r);
      if (uni && uds && (!resto.length || resto.at(-1).v === uni * uds)) return { uds, uni, imp: resto.at(-1)?.v ?? null, resto: f.t.slice(0, r.index) };
    }
    const k = f.t.match(KILOS);
    if (k) {
      const uni = cifrasDe(k[2], dec)[0];
      const resto = tras(k);
      if (uni && resto.length) return { uds: num(k[1]), uni: uni.v, imp: resto.at(-1).v, resto: f.t.slice(0, k.index) };
    }
  }
  const m = f.t.match(UDS_POR_PRECIO);
  // En «1 x Pizza 14,90» la x no multiplica: entre ella y el precio hay un nombre.
  if (!m || !f.cifras.length) return null;
  const c = tras(m);
  if (c.length && letras(f.t.slice(m.index + m[0].length).slice(0, c[0].i)) > 1) return null;
  return c.length ? { uds: num(m[1]), uni: c[0].v, imp: c.length > 1 ? c.at(-1).v : null, resto: f.t.slice(0, m.index) } : null;
}

/** Las unidades escritas en el nombre, y el nombre sin ellas. */
function separaUnidades(t, hayColumna) {
  let m = t.match(CANTIDAD);
  if (m && letras(t.slice(m[0].length)) >= 2) return { t: t.slice(m[0].length), uds: Number(m[1]), vistas: true, ambigua: false };
  if (/^\W{0,2}\d{1,3}\s*(?:[xX×]|uds?|un|u)?$/.test(t)) return { t: '', uds: parseInt(t.replace(/\D/g, ''), 10), vistas: true, ambigua: false };
  m = t.match(/\s{2,}[xX×]?(\d{1,2})\s?(?:[xX×]|uds?)?$/); // en su columna, detrás del nombre
  if (m && letras(t.slice(0, m.index)) >= 3 && (/[xXu]/.test(m[0]) || hayColumna)) return { t: t.slice(0, m.index), uds: Number(m[1]), vistas: true, ambigua: false };
  m = t.match(POR_DELANTE) ?? t.match(POR_DETRAS);
  if (m && letras(t.replace(m[0], '')) >= 2) return { t: t.replace(m[0], ''), uds: Number(m[1]), vistas: true, ambigua: m.index === 0 };
  return { t, uds: 1, vistas: false, ambigua: false };
}

// ---------- Artículos ----------

const entero = (n) => (Number.isInteger(n) ? n : 1);

/** @typedef {import('./ticket-iva.js').Impuesto & { fila: Fila, tras: number, antes: boolean }} ImpuestoLeido `tras`: cuántas líneas hay encima */

/** Las líneas de la zona de artículos y, aparte, las filas de impuestos que haya entre ellas. `hayIva`: los productos llevan su IVA. */
function buscaLineas(zona, dec, hayColumna, hayIva) {
  /** @type {(Linea & { vistas: boolean })[]} */
  const lineas = [];
  /** @type {Lectura['sueltos']} */
  const sueltos = [];
  /** @type {ImpuestoLeido[]} */
  const impuestos = [];
  /** «IVA 10%» sin su importe, a la espera de que venga en la fila de debajo. */
  let pendIva = null;
  /** Un nombre sin precio, a la espera del suyo en la fila de debajo; `tras`: la línea que había encima. */
  let pend = null;
  /** Una cantidad que va en la fila de encima de su artículo. */
  let espera = null;

  // ¿El precio va en la fila de encima del nombre? Se ve en la primera fila con importe.
  const primera = zona.findIndex((f) => f.cifras.length);
  const antes = primera === 0 && letras(zona[0].t.replace(/^\W{0,2}\d{1,3}\s*[xX×]?/, '').replace(/[xX]/g, '')) < 2;

  const pon = (f, l) => lineas.push({ n: '', uds: 1, uni: null, q: null, peso: false, dto: false, calc: false, ambigua: false, vistas: false, duda: f.duda, rota: false, ...l });
  const ponDetalle = (l, d) => Object.assign(l, { uds: entero(d.uds), uni: d.uni, q: d.uds, peso: !Number.isInteger(d.uds) });
  const ponUnidad = (l, v) => Object.assign(l, { uds: l.cent / v, uni: v, q: l.cent / v });
  /** El nombre en espera se queda sin precio: si la línea de encima no tiene nombre, será el suyo. */
  const sueltaPend = () => {
    if (!pend) return;
    if (pend.tras && !pend.tras.n && !pend.tras.dto) Object.assign(pend.tras, { n: pend.t, duda: 1 });
    else sueltos.push({ t: pend.t, por: 'sin precio' });
    pend = null;
  };

  zona.forEach((fila, k) => {
    let f = fila;
    if (/^[\W_xXa]*$/.test(f.t)) return; // rayas y adornos
    const previa = lineas.at(-1);
    const deIva = (x) => impuestos.push({ ...x, fila: f, tras: lineas.length, antes: true });
    if (pendIva && f.cifras.length && letras(f.t) < 2 && !tablaDe(f)) f = juntas(pendIva, f);
    pendIva = null;

    if (!f.cifras.length) {
      const u = f.t.match(UNIDADES_SIN_PRECIO);
      if (u && previa && !previa.vistas && Number(u[1]) > 1 && previa.cent % Number(u[1]) === 0) {
        Object.assign(previa, { uds: Number(u[1]), vistas: true });
        return;
      }
      if (esIva(f)) {
        if (lineas.length) sueltaPend();
        pendIva = f;
        return;
      }
      if (!lineas.length && (DATOS.test(f.b) || esSubtotal(f) || DICE_TOTAL.test(f.b))) {
        pend = null; // es la cabecera, y lo de encima también
        return;
      }
      if (letras(f.t) < 3 || (/^\W*\(/.test(f.t) && pend)) return;
      if (antes && previa && !previa.n) previa.n = f.t;
      else {
        sueltaPend();
        pend = { t: f.t, tras: previa };
      }
      return;
    }

    // Cantidad por precio. Con nombre delante es un artículo completo; sin él, completa al de encima o al de debajo.
    let d = detalleDe(f, dec);
    const conNombre = !!d && letras(d.resto) >= 3;
    if (conNombre) {
      if (d.imp !== null && Math.abs(Math.round(d.uds * d.uni) - d.imp) > 1) d = null;
      else if (d.imp === null) {
        if (!Number.isInteger(d.uds) && d.uds < 30) { // a peso y con el importe ilegible: se calcula
          pon(f, { n: d.resto.trim(), uni: d.uni, q: d.uds, peso: true, calc: true, vistas: true, cent: Math.round(d.uds * d.uni) });
          pend = null;
          return;
        }
        d = null;
      }
    }
    if (POR_PERSONA.test(f.b)) return;

    // Una cifra sola que repite el precio por unidad de la línea de encima («16,00 € - TVA 10%»).
    const sola = f.cifras.length === 1 && f.cifras[0].v > 0 ? f.cifras[0].v : 0;
    const delante = !IVA.test(f.b) || /^\W*$/.test(f.t.slice(0, f.cifras[0].i)); // en «10% IVA 0,75», el precio no va delante
    if (sola && delante && !pend && !antes && previa?.n && letras(f.t.replace(/\b(?:tva|iva|btw|vat|mwst)\b/gi, '')) === 0) {
      const divide = !previa.vistas && previa.cent % sola === 0 && previa.cent / sola <= MAX_UDS && /tva|iva/.test(f.b);
      if (sola * previa.uds === previa.cent || divide) {
        if (!previa.uni) ponUnidad(previa, sola);
        return;
      }
    }

    // El IVA nunca es una línea (SPEC 3.30). «16,00 € - IVA 10%» debajo de un nombre, sí: es su precio.
    const iva = esIva(f);
    if (iva && (lineas.length || !iva.floja) && !(pend && f.cifras.length === 1 && /^\W*$/.test(f.t.slice(0, f.cifras[0].i)))) {
      if (lineas.length) sueltaPend();
      deIva(iva);
      return;
    }

    // «2 unitats x 2,35» debajo de su artículo, o «1 pcs 3,90 3,90» debajo de su nombre.
    const cu = !d && f.t.slice(0, f.cifras[0].i).match(SOLO_UNIDADES);
    if (cu) {
      const v = f.cifras[0].v;
      const imp = f.cifras.length > 1 ? f.cifras.at(-1).v : null;
      if (imp === null && previa && !previa.uni && v > 0 && previa.cent % v === 0 && previa.cent / v <= MAX_UDS) {
        Object.assign(ponUnidad(previa, v), { vistas: true });
        return;
      }
      if (imp !== null && pend) {
        const uds = Number(cu[1] ?? Math.round(imp / v)) || 1;
        pon(f, { n: pend.t, uds, uni: v, q: uds, vistas: true, cent: imp });
        pend = null;
        return;
      }
    }

    const ultima = f.cifras.at(-1);
    const cola = f.t.slice(ultima.f);
    const colaIva = conSiglas(llano(cola));
    if ((IVA.test(colaIva) ? letrasDeMas(colaIva) : letras(cola)) > 5 && !/\/|kg/i.test(cola)) { // texto detrás del precio: no es un artículo
      sueltos.push({ t: f.t, por: 'raro' });
      return;
    }

    if (d && !conNombre) {
      const calculado = Math.round(d.uds * d.uni);
      // Con un nombre esperando su importe, es de ese, aunque el de encima cueste lo mismo.
      if (previa && !previa.uni && previa.cent === calculado && (d.imp === null || (d.imp === previa.cent && (antes || !pend)))) {
        ponDetalle(previa, d);
        return;
      }
      const imp = d.imp ?? (pend ? calculado : null);
      if (imp === null) {
        if (zona[k + 1]?.cifras.at(-1)?.v === calculado) espera = d;
        else if (previa && !previa.uni) ponDetalle(previa, d);
        else sueltos.push({ t: f.t, por: 'cantidad suelta' });
        return;
      }
      pon(f, { n: antes ? '' : pend?.t ?? '', uds: entero(d.uds), uni: d.uni, q: d.uds, peso: !Number.isInteger(d.uds), calc: d.imp === null, vistas: true, cent: imp });
      if (!antes) pend = null;
      return;
    }

    // Lo normal: nombre, quizá unidades y precio por unidad, e importe.
    const s = d ? { t: d.resto, uds: entero(d.uds), vistas: true, ambigua: false } : separaUnidades(f.t.slice(0, f.cifras[0].i).trim(), hayColumna);
    let { uds, vistas, ambigua } = s;
    let t = s.t.replace(/[(\s@:.+-]+$/, '').trim();
    // Solo números, sin un nombre esperándolos: puede ser la tabla del IVA.
    const tabla = !d && !pend && lineas.length && letras(t) < 2 ? tablaDe(f) : null;
    if (tabla && (!antes || (tabla.base !== null && tabla.tipo !== null))) {
      deIva(tabla);
      return;
    }
    // Una cifra sola, ya entre los impuestos: el importe de uno que ha quedado en la fila de debajo.
    if (impuestos.length && !d && !pend && !antes && f.cifras.length === 1 && letras(t) < 2 && !vistas && ultima.v > 0) {
      deIva({ n: 'IVA', tipo: null, base: null, cuota: ultima.v, floja: true });
      return;
    }
    let uni = d ? d.uni : f.cifras.length > 1 ? f.cifras.at(-2).v : null;
    let q = d ? d.uds : null;
    let cent = ultima.v;
    const dto = DESCUENTO.test(f.b) || /^%/.test(t) || cent < 0;
    if (dto && cent > 0 && DESCUENTO_SEGURO.test(f.b)) cent = -cent;
    if (letras(t) < 2) {
      t = '';
      if (!antes && pend) {
        t = pend.t;
        const c = t.match(CANTIDAD) ?? t.match(POR_DELANTE);
        if (c && !vistas) {
          uds = Number(c[1]);
          vistas = true;
          t = t.slice(c[0].length);
        }
        pend = null;
      }
    } else sueltaPend();
    if (espera) {
      if (Number.isInteger(espera.uds)) uds = espera.uds;
      uni = espera.uni;
      q = espera.uds;
      vistas = true;
      espera = null;
    }
    if (!d && uni !== null && esPrecioSinIva(f.cifras, uds || 1, f.t, hayIva)) uni = null;
    if (!vistas && /\p{L}.*\s[2-9]$/u.test(t)) ambigua = true;
    pon(f, { n: t, uds: uds || 1, uni, q: q ?? (vistas ? uds : null), peso: q !== null && !Number.isInteger(q), dto, ambigua, vistas, cent, rota: !!ultima.rota, ...(/\+\s*$/.test(f.t.slice(0, ultima.i)) ? { extra: true } : {}) });
  });
  sueltaPend();

  for (const l of lineas) {
    // Sin unidades a la vista, 8,80 a 2,20 son 4.
    if (!l.vistas && !l.peso && l.uni > 0 && l.cent > l.uni && l.cent % l.uni === 0 && l.cent / l.uni <= MAX_UDS) l.uds = l.cent / l.uni;
    if (SIN_NOMBRE.test(l.n)) l.n = '';
  }
  return { lineas, sueltos, impuestos };
}

/**
 * Cierra la cuenta: qué total vale, y si el IVA va dentro de los precios o aparte. Si a un importe, y solo a uno, no se le ha
 * podido leer el último número («102,9?»), lo pone el que cuadra con los demás; si no cuadra ninguno, no se da por leído.
 * @param {any[]} lineas
 * @param {number|null} impreso
 * @param {{ n: string, cent: number, rota?: boolean }[]} ajustes
 * @param {ImpuestoLeido[]} impuestos
 * @param {ReturnType<typeof otrosTotales>} otros
 * @param {boolean} dicho el ticket pone «IVA incluido»
 * @param {Set<number>} rotos los importes sin su último número
 */
function cierraCuenta(lineas, impreso, ajustes, impuestos, otros, dicho, rotos) {
  const enteros = Object.fromEntries(Object.entries(otros).map(([k, v]) => [k, Array.isArray(v) ? v.filter((x) => !rotos.has(x)) : v]));
  let total = impreso;
  if (rotos.has(impreso)) total = [...enteros.totales, ...enteros.cobros, ...totalesDe(impuestos.filter((x) => !x.fila.cifras.some((c) => c.rota)))].find((v) => v >= impreso && v < impreso + 10) ?? null;
  const sinTotal = total === null && impreso !== null;
  const rotas = [...lineas, ...ajustes].filter((x) => x.rota).length + (sinTotal ? 1 : 0);
  const impresos = [...otros.totales, ...otros.cobros, ...otros.resto].filter((v) => rotos.has(v));
  const vista = (x) => impresos.some((v) => x >= v && x < v + 10);
  if (rotas === 1) {
    const salen = Array.from({ length: 10 }, (_, n) => {
      const pon = (xs) => xs.map((x) => (x.rota ? { ...x, cent: x.cent + (x.cent < 0 ? -n : n), rota: false } : x));
      return cuadra(pon(lineas), sinTotal ? impreso + n : total, pon(ajustes), impuestos, { ...enteros, vista }, dicho);
    }).filter(Boolean);
    // Mejor el que da el impuesto impreso tal cual, sin céntimos de redondeo.
    const r = salen.find((x) => !x.cerca) ?? salen[0];
    if (r) return r;
  }
  const r = rotas ? null : cuadra(lineas, total, ajustes, impuestos, { ...enteros, vista }, dicho);
  return r ?? { lineas: lineas.map((l) => (l.rota ? { ...l, calc: true } : l)), total, ajustes, duda: null };
}

/**
 * Prueba, por orden, lo leído tal cual; un descuento que perdió el signo; un subtotal o un impuesto que se quedó suelto, sin
 * nombre; el desglose del IVA colado como líneas porque no se leían sus palabras; y un «Cuota» o «Neto» que era un producto.
 * Se queda con lo primero que dé un total impreso, al céntimo.
 * @returns {{ lineas: any[], total: number|null, ajustes: Lectura['ajustes'], duda: number|null }|null}
 */
function cuadra(lineas, impreso, ajustes, impuestos, otros, dicho) {
  // El total puede estar mal leído: también vale otro impreso, o la suma de la tabla de impuestos si no hay ninguno.
  const impresos = [...new Set([impreso, ...otros.totales, ...otros.cobros, impreso === null ? otros.brutos : null])].filter((v) => v > 0);
  const pagos = [...new Set([...impresos, ...otros.pagos])];
  const prueba = (ls, con = impuestos) => {
    // Sin otra señal de impuestos, «Cuota» o «Neto» solo cuentan si son un tanto por ciento de los productos que exista.
    const s = suma(ls);
    const conBase = (x) => con.some((y) => y.base > 0 && pagos.includes(y.base + x.cuota));
    const vale = con.filter((x) => !x.floja || x.tipo !== null || x.cuota === null || con.some((y) => !y.floja) || (x.cuota > 0 && (tipoQueFalta(s, x.cuota) || conBase(x))));
    for (const total of impreso === null ? [...impresos, null] : impresos) {
      const r = decideIva({ suma: s, ajustes, impuestos: vale, total, pagos, sueltas: otros.resto, vista: otros.vista, dicho, cobrado: otros.cobros.includes(total) });
      if (!r) continue;
      // Dos totales impresos y el segundo, justo con un IVA encima, aunque no se haya leído cuál: se pregunta.
      const sinMas = r.duda || otros.cobros.includes(r.total) || r.ajustes.some((a) => a.iva);
      const mayor = sinMas ? null : (dicho ? null : otros.totales.find((v) => v > r.total && tipoQueFalta(r.total, v - r.total)))
        ?? [...otros.cobros, ...otros.sueltas].find((v) => v > r.total && tipoQueFalta(r.total, v - r.total))
        ?? (con.some((x) => x.cuota > 0) ? [...otros.cobros, ...otros.sueltas].find((v) => v > r.total * 1.03 && v < r.total * 1.22) : null);
      return { lineas: ls, ...r, duda: r.duda ?? (mayor ? mayor - r.total : null) };
    }
    return null;
  };
  const directa = prueba(lineas);
  if (directa) return directa;
  if (impreso !== null) {
    const dif = impreso - suma(lineas);
    const malos = lineas.filter((l) => l.dto && -2 * l.cent === dif);
    const r = malos.length === 1 && prueba(lineas.map((l) => (l === malos[0] ? { ...l, cent: -l.cent } : l)));
    if (r) return r;
  }
  // Una cifra sin nombre que repite el subtotal, el total o un impuesto. Encima del primer producto, no: es el papel torcido.
  const repite = new Set([...pagos, ...impuestos.flatMap((x) => [x.base, x.cuota])]);
  const nuevas = lineas.filter((l, i) => l.n || l.dto || !i || !(repite.has(l.cent) || suma(lineas.slice(0, i)) === l.cent));
  if (nuevas.length < lineas.length && nuevas.length) {
    const r = prueba(nuevas);
    if (r) return r;
  }
  for (const total of impresos) {
    const cola = colaDeIva(lineas, total);
    const r = cola && prueba(lineas.slice(0, -cola));
    if (r) return r;
  }
  const flojas = impuestos.filter((x) => x.floja && x.tipo === null && x.tras >= 0 && x.fila.cifras.length);
  if (flojas.length) {
    const con = [...lineas];
    for (const x of [...flojas].reverse()) {
      const { t, cifras, duda } = x.fila;
      con.splice(x.tras, 0, { n: t.slice(0, cifras[0].i).trim(), uds: 1, cent: cifras.at(-1).v, uni: null, q: null, peso: false, dto: false, calc: false, ambigua: false, vistas: false, duda, rota: false });
    }
    const r = prueba(con, impuestos.filter((x) => !flojas.includes(x)));
    if (r) return r;
  }
  return null;
}

/**
 * Lee el ticket.
 * @param {Trozo[]} trozos lo que ha reconocido el lector
 * @param {{ dec?: 0|2 }} [opciones] `dec: 0` en monedas sin céntimos
 * @returns {Lectura}
 */
export function leeTicket(trozos, { dec = 2 } = {}) {
  const lectura = leeCon(trozos, dec, 0);
  // Con el papel torcido, los importes caen en la fila de al lado. Si no sale la cuenta, se prueban otras inclinaciones, y
  // solo vale la que cuadra entera.
  const sale = lectura.total !== null && suma([...lectura.lineas, ...lectura.ajustes]) === lectura.total;
  if (lectura.lineas.length && (lectura.dudaIva || lectura.esBase || sale)) return lectura;
  // Un «Total» o un «Subtotal» arriba, de título, deja el ticket sin líneas: se busca el final más abajo, y solo vale si cuadra y
  // salen los productos que faltaban: con uno solo, podría tapar una duda del IVA.
  for (let saltos = 1; lectura.lineas.length < 2 && saltos <= 3; saltos++) {
    const otra = leeCon(trozos, dec, 0, saltos);
    if (verificaTicket(otra).bien && (!lectura.lineas.length || otra.lineas.length > 2)) return otra;
  }
  if (!lectura.lineas.length) return lectura;
  let conDuda = null; // la cuenta sale y solo falta saber si el IVA va dentro: vale, si ninguna otra sale del todo
  for (const giro of GIROS_DE_MAS) {
    const otra = leeCon(trozos, dec, giro);
    if (otra.lineas.some((l) => NO_ES_NOMBRE.test(llano(l.n)))) continue;
    const { bien, pegas } = verificaTicket(otra);
    if (bien) return otra;
    if (pegas.join() === 'iva') conDuda ??= otra;
  }
  return conDuda ?? lectura;
}

/** La cabecera o la fecha con el precio del primer artículo: esa inclinación no es. */
const NO_ES_NOMBRE = new RegExp(`${CABECERA.source}|\\bconcepto\\b|\\bmesa \\d|\\d\\/\\d\\d\\/\\d|\\d:\\d\\d`);
/** De menos a más: hasta unos dos grados a cada lado. */
const GIROS_DE_MAS = [0.01, -0.01, 0.02, -0.02, 0.03, -0.03, 0.04, -0.04];

/** Una lectura con el papel inclinado `giro` más de lo que parece y pasando por alto los primeros `saltos` finales. @returns {Lectura} */
function leeCon(trozos, dec, giro, saltos = 0) {
  /** @type {Fila[]} */
  const filas = enFilas(endereza(trozos), giro).map((r) => {
    const leido = limpia(r.map((c) => c.t).join('  '));
    const t = dec ? leido.replace(ROTA, '$10').replace(RESTOS, '$1') : leido;
    const cifras = cifrasDe(t, dec);
    if (dec) for (const m of leido.matchAll(ROTA)) for (const c of cifras) if (t.slice(c.i, c.f).replace(/[-\s]/g, '') === `${m[1]}0`.replace(/\s/g, '')) c.rota = true;
    return { t, b: conSiglas(llano(t)), cifras, duda: Math.max(...r.map((c) => c.duda)) };
  });
  const primera = filas.findIndex((f) => f.cifras.length && !PAGO.test(f.b) && !LOCAL.test(f.b) && !POR_PERSONA.test(f.b));
  const ini = dondeEmpieza(filas, primera);
  const { fin, total: impreso, donde, ajustes } = buscaTotal(filas, ini, primera, saltos);
  const hayColumna = filas.some((f) => COLUMNA_UDS.test(f.b) && !f.cifras.length);
  const titulos = filas.slice(Math.max(0, ini - 2), ini).filter((f) => CABECERA.test(f.b) && !f.cifras.length).map((f) => f.b).join('  ');
  const zona = sinColumna(filas.slice(ini, fin), titulos);
  const leidas = buscaLineas(zona.filas, dec, hayColumna, zona.hay);
  const coladas = leidas.lineas.filter((l) => DICE_TOTAL.test(llano(l.n)));
  const impuestos = [...leidas.impuestos, ...impuestosDelPie(filas, fin, donde)];
  const { lineas, total, ajustes: suman, duda, esBase } = cierraCuenta(
    leidas.lineas.filter((l) => !coladas.includes(l)), impreso ?? coladas.find((l) => !SUBTOTAL.test(llano(l.n)))?.cent ?? null,
    ajustes, impuestos, otrosTotales(filas, fin, impuestos), filas.some((f) => IVA.test(f.b) && YA_DENTRO.test(f.b)),
    rotosDe(filas));
  const m = filas.slice(Math.max(ini, 1)).map((f) => f.b.match(ARTICULOS)).find(Boolean);
  // «15 artículos» cuenta los vasos de agua a 0,00, que aquí no salen, y no cuenta los suplementos («Con guanciale +2,50»).
  const uds = (ls) => ls.reduce((a, l) => a + l.uds, 0);
  const deMas = uds(lineas.filter((l) => l.cent === 0)) - uds(lineas.filter((l) => l.extra && l.cent !== 0));
  return {
    lineas: lineas.filter((l) => l.cent !== 0).map(({ vistas, rota, extra, ...l }) => l), // a 0,00 no hay nada que repartir
    ajustes: suman.map(({ rota, ...a }) => a), dudaIva: duda, total, articulos: m ? Number(m[1] ?? m[2]) : null, sueltos: leidas.sueltos, ...(esBase ? { esBase } : {}), ...(m && deMas ? { deMas } : {}),
  };
}

// ---------- ¿Es de fiar? ----------

/**
 * @typedef {'cuenta'|'pareja'|'sin-nombre'|'cantidad'} PegaLinea
 *   cuenta: cantidad por precio no da el importe · pareja: el precio puede ser de otra fila · cantidad: no está claro cuántas son
 * @typedef {'sin-lineas'|'sin-total'|'no-suma'|'articulos'|'suelto'|'iva'|PegaLinea} Pega
 *   articulos: el ticket dice otro número de artículos · suelto: hay un importe que no es de ninguna línea · iva: no se sabe si el total ya lo lleva
 */

/**
 * Las reglas del tic (SPEC 3.30). Sin pegas, tic.
 * @param {Lectura} r
 * @returns {{ bien: boolean, pegas: Pega[], lineas: PegaLinea[][] }} `lineas`: las pegas de cada línea
 */
export function verificaTicket(r) {
  const normales = r.lineas.filter((l) => !l.dto);
  const uds = normales.reduce((a, l) => a + l.uds, 0);
  const s = suma(r.lineas);
  const cuadra = r.total !== null && (s === r.total || s + suma(r.ajustes) === r.total);
  const mudas = r.sueltos.filter((x) => x.por === 'sin precio').length; // acompañamientos sin precio: algunos tickets los cuentan
  const contadas = r.articulos > 0 && [uds, uds + (r.deMas ?? 0)].includes(r.articulos);

  const lineas = r.lineas.map((l) => {
    /** @type {PegaLinea[]} */
    const p = [];
    if (letras(l.n) < 2) p.push('sin-nombre');
    if (l.uni && l.q && !l.calc && Math.abs(Math.round(l.q * l.uni) - Math.abs(l.cent)) > (l.peso ? 1 : 0)) p.push('cuenta');
    if (l.duda > DUDA_MAX) p.push('pareja');
    if (l.ambigua && !contadas) p.push('cantidad');
    return p;
  });

  /** @type {Pega[]} */
  const pegas = [];
  if (!r.lineas.length) pegas.push('sin-lineas');
  if (r.total === null) pegas.push('sin-total');
  else if (!cuadra) pegas.push('no-suma');
  if (r.articulos > 0 && !contadas && ![normales.length, normales.length + (r.deMas ?? 0)].includes(r.articulos) && !(cuadra && r.articulos === normales.length + mudas)) pegas.push('articulos');
  if (r.sueltos.some((x) => x.por !== 'sin precio')) pegas.push('suelto');
  if (r.dudaIva) pegas.push('iva');
  pegas.push(...new Set(lineas.flat()));
  return { bien: !pegas.length, pegas, lineas };
}
