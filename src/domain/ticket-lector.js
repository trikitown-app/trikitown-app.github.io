// Leer un ticket (SPEC 3.30): de los trozos de texto que da el lector del iPhone a líneas con su precio,
// y las reglas que dicen si la lectura es de fiar. Puro: sin interfaz ni red. Importes en enteros:
// céntimos o, con `dec: 0`, la unidad de las monedas que no usan céntimos.
// Los casos salen de fotos reales; resultados y límites, en prototype/ticket/PRUEBAS.md.

/**
 * @typedef {[number, number]} Punto en píxeles, con la y hacia abajo
 * @typedef {{ t: string, tl: Punto, tr: Punto, bl: Punto, br: Punto }} Trozo texto leído y sus cuatro esquinas
 * @typedef {{ v: number, i: number, f: number }} Cifra importe dentro de un texto: valor, y dónde empieza y acaba
 * @typedef {{ t: string, b: string, cifras: Cifra[], duda: number }} Fila una fila del ticket; `b`, sin acentos ni mayúsculas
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
 * @typedef {{ lineas: Linea[], ajustes: { n: string, cent: number }[], total: number|null, articulos: number|null, sueltos: { t: string, por: 'sin precio'|'raro'|'cantidad suelta' }[] }} Lectura
 */

// ---------- Palabras de los tickets (español, catalán, francés, italiano, portugués, alemán, neerlandés, inglés e indonesio) ----------

const TOTAL = /(?<![a-z0-9])[t!][o0][t!1]al ttc|\b(tota[l1i]e?|[t!][o0][t!]al|totaux|gesamtsumme|rechnungsbetrag|tot|a pagar|a payer|payer|importe total|net ttc|summe|gesamt|zu zahlen|grand ?total|totaal|amount due|suma)\b/;
const NO_TOTAL = /\bsub\W{0,2}t|sous ?-?total|zwischensumme|total ?ht|total ?tva|total (de )?(articul|art\b|ligne|iva|impuesto|qty|item)|total (remise|descuento|dto)|base|cuota|nombre|num\b|economi|ahorr|restant|points|puntos/;
/**
 * Red de seguridad (18/12/2026): una línea cuyo nombre dice «total» nunca es un gasto, aunque se haya colado
 * (por ejemplo «TOTAL (IMPUESTOS INC.)», que parece de impuestos). Si no se encontró total, es el total.
 */
const DICE_TOTAL = /\b(sub\W{0,2})?(tota[l1i]e?|totaux|totaal|gesamt\w*|summe|grand ?total|a pagar|a payer|zu zahlen|amount due)\b/;
const SUBTOTAL = /\bsub\W{0,2}t|sous ?-?total|zwischens|\btotal ?ht\b/;
const PAGO = /tarjeta|tarj\b|efectivo|contado|entregado|cambio|metalico|visa|mastercard|carte|cartes|\bcb\b|especes|rendu|bancari|credit|debit|cash|change|tunai|kembali|\bcard\b|\bedc\b|bizum|contactless|pago diferido|venta\b|recu|paiement|reglement|bargeld|contanti|resto/;
const ENTREGADO = /entreg|cambio|rendu|efectivo|cash|tunai/;
const IVA = /\b(iva|tva|mwst|vat|btw|igic|ust|base imp|cuota|bimp|b\.? ?imp|ht|ttc|tipo|taux)\b|impuesto/;
const IVA_DENTRO = /pagar|payer|ttc|incl/;
const IMPUESTO = /^\W*(?:ht|tva|iva|igic|hors taxe|mwst|taux|tx ?tva|impuesto|base(?= ?(?:imp|\d|$)))\b/;
const AJUSTE = /serv(ice|icio|\b)|\btax\b|\bpb ?1\b|pajak|ppn|redondeo|round|pembulatan|propina|suplemento|cubierto|delivery|gastos de envio/;
const DESCUENTO = /descuento|\boffert|\bdto\b|\bdcto\b|desc\b|promo|ahorro|remise|reduction|rabatt|sconto|discount|\bdisc\b|cupon|vale\b|oferta|bonific/;
const DESCUENTO_SEGURO = /desc|dto|dcto|remise|reduct|rabatt|sconto|disc/;
const POR_PERSONA = /par personne|par couvert|por persona|por comensal|per person|(?:cv|couvert|ticket|panier) moyen|total restant/;
const CABECERA = /descripc|descriz|prezzo|designation|\bimporte\b|p\. ?unit|precio|\bqte\b|\bund\b|\beuros?\b.*tot|libelle|iva incluido|quantite|\bp\.?u\b|produit|articulo/;
const CABECERA_ENTERA = /(descripci|descrizi|designation|libell|produ[ck]t|article|articulo|concepto).*(total|precio|import|pvp|\bp\.? ?u|prix|montant|unit|preis|prez)/;
const COLUMNA_UDS = /\b(qte|quan|quant|quantite|cant|cantidad|uds?|unid|unidades|menge|qta)\b/;
const LOCAL = /\b(tel|tlf|telf|telefon\w*|cif|nif|siret|rcs|rue|avda|av|calle|c\/|tva fr|lote)\b|c\.josep/;
const ARTICULOS = /(\d{1,3}) ?(?:art\b|art\.|articul|article|items?\b|ligne)|(?:n\w*\.? ?(?:total|de)? ?(?:art|ligne|lin|articl)[^\d]{0,22}|articul[^\d]{0,14}|items?[^\d]{0,6}|qty[^\d]{0,4})(\d{1,3})(?![\d.,])/;

// ---------- Formas de escribir cantidades ----------

/** «2 x Caña», «3 Caña», «1.000 x». */
const CANTIDAD = /^\W{0,2}(\d{1,3})(?:[.,]0{1,3})?\s*(?:[xX×*]|uds?\b|pcs\b|\s)\s*/;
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
 */
export function enFilas(trozos) {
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
  const alto = (f) => f[0].y0 - inclina * f[0].x0;
  return filas.sort((a, b) => alto(a) - alto(b));
}

/**
 * Dónde está cada línea en la foto: arriba y alto, de 0 a 1. Vacío si la foto está tumbada (ahí las líneas van de lado).
 * @param {Trozo[]} trozos
 * @param {Linea[]} lineas las que se han leído: solo se marcan sus filas, no la dirección ni los impuestos
 * @param {number} alto de la foto, en los píxeles de los trozos
 * @param {number} dec
 * @returns {[number, number][]}
 */
export function renglones(trozos, lineas, alto, dec = 2) {
  if (!alto || endereza(trozos) !== trozos) return [];
  const precios = new Set(lineas.map((l) => Math.abs(l.cent)));
  return enFilas(trozos)
    .filter((f) => precios.has(Math.abs(cifrasDe(limpia(f.map((c) => c.t).join('  ')), dec).at(-1)?.v)))
    .map((f) => {
      const arriba = Math.min(...f.map((c) => Math.min(c.y0, c.y1) - c.h / 2));
      const abajo = Math.max(...f.map((c) => Math.max(c.y0, c.y1) + c.h / 2));
      return [arriba / alto, (abajo - arriba) / alto];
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

/** El texto de una fila, sin símbolos de moneda y con las confusiones típicas del lector arregladas. */
const limpia = (t) => t
  .replace(/[Rr][PprR]\.?\s?(?=\d)/g, '') // rupias: «Rp 12.000»
  .replace(/(\d)[oO](?=[\d.,]|\b)/g, '$10') // «1O,50»
  .replace(/(\d)\s?€\s?(\d{2})(?!\d|\s?[.,€])/g, '$1,$2') // «4€50»
  .replace(/[€$₴]|\bEUR(?:OS?|S)?\b(?!\/)/gi, ' ')
  .replace(/\s{3,}/g, '  ')
  .trim();

// ---------- Qué dice cada fila ----------

const esTotal = (f) => TOTAL.test(f.b) && !NO_TOTAL.test(f.b) && !(IVA.test(f.b) && !IVA_DENTRO.test(f.b));
const esSubtotal = (f) => SUBTOTAL.test(f.b);
/** «Número de artículos: 12», pero no «2 artículos de limpieza 3,00». */
const cuentaArticulos = (f) => ARTICULOS.test(f.b) && /^\W*(n|\d|total|item|articul)/.test(f.b) && !/^\W*\d+\W+(?!art|lign|item)\w/.test(f.b);
/** La cabecera de la tabla de impuestos («Base  IVA  Total»), que ya no es de los artículos. */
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

/** Dónde acaban los artículos, el total impreso y lo que se suma o se resta entre el subtotal y el total. */
function buscaTotal(filas, ini, primera) {
  let fin = -1;
  let total = null;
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
  for (let i = ini; i < filas.length; i++) {
    const f = filas[i];
    if (fin < 0 && i > ini) {
      const pasada = i > primera;
      if (esSubtotal(f) || esTotal(f) || (pasada && ((PAGO.test(f.b) && f.cifras.length) || cabeceraIva(f) || cuentaArticulos(f)))) fin = i;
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
        break;
      }
      continue;
    }
    if (sub !== null && f.cifras.length && (AJUSTE.test(f.b) || DESCUENTO.test(f.b))) {
      const c = f.cifras.at(-1);
      ajustes.push({ n: f.t.slice(0, c.i).trim(), cent: DESCUENTO.test(f.b) ? -Math.abs(c.v) : c.v });
    }
  }
  if (fin < 0) fin = filas.length;
  // Algunos tickets ponen el total arriba, antes de los artículos.
  if (total === null) total = filas.slice(0, ini).find((f) => esTotal(f) && f.cifras.length)?.cifras.at(-1).v ?? null;
  return { fin, total, ajustes };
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
  if (!m || !f.cifras.length || letras(f.t.slice(m.index + m[0].length).split(/\d/)[0]) > 1) return null;
  const c = tras(m);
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

/** Las líneas de la zona de artículos. */
function buscaLineas(zona, dec, hayColumna) {
  /** @type {(Linea & { vistas: boolean })[]} */
  const lineas = [];
  /** @type {Lectura['sueltos']} */
  const sueltos = [];
  /** Un nombre sin precio, a la espera del suyo en la fila de debajo; `tras`: la línea que había encima. */
  let pend = null;
  /** Una cantidad que va en la fila de encima de su artículo. */
  let espera = null;

  // ¿El precio va en la fila de encima del nombre? Se ve en la primera fila con importe.
  const primera = zona.findIndex((f) => f.cifras.length);
  const antes = primera === 0 && letras(zona[0].t.replace(/^\W{0,2}\d{1,3}\s*[xX×]?/, '').replace(/[xX]/g, '')) < 2;

  const pon = (f, l) => lineas.push({ n: '', uds: 1, uni: null, q: null, peso: false, dto: false, calc: false, ambigua: false, vistas: false, duda: f.duda, ...l });
  const ponDetalle = (l, d) => Object.assign(l, { uds: entero(d.uds), uni: d.uni, q: d.uds, peso: !Number.isInteger(d.uds) });
  const ponUnidad = (l, v) => Object.assign(l, { uds: l.cent / v, uni: v, q: l.cent / v });
  /** El nombre en espera se queda sin precio: si la línea de encima no tiene nombre, será el suyo. */
  const sueltaPend = () => {
    if (!pend) return;
    if (pend.tras && !pend.tras.n && !pend.tras.dto) Object.assign(pend.tras, { n: pend.t, duda: 1 });
    else sueltos.push({ t: pend.t, por: 'sin precio' });
    pend = null;
  };

  zona.forEach((f, k) => {
    if (/^[\W_xXa]*$/.test(f.t)) return; // rayas y adornos
    const previa = lineas.at(-1);

    if (!f.cifras.length) {
      const u = f.t.match(UNIDADES_SIN_PRECIO);
      if (u && previa && !previa.vistas && Number(u[1]) > 1 && previa.cent % Number(u[1]) === 0) {
        Object.assign(previa, { uds: Number(u[1]), vistas: true });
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
    if ((IMPUESTO.test(f.b) && lineas.length) || POR_PERSONA.test(f.b)) return;

    // Una cifra sola que repite el precio por unidad de la línea de encima («16,00 € - TVA 10%»).
    const sola = f.cifras.length === 1 && f.cifras[0].v > 0 ? f.cifras[0].v : 0;
    if (sola && !pend && !antes && previa?.n && letras(f.t.replace(/\b(?:tva|iva|btw|vat|mwst)\b/gi, '')) === 0) {
      const divide = !previa.vistas && previa.cent % sola === 0 && previa.cent / sola <= MAX_UDS && /tva|iva/.test(f.b);
      if (sola * previa.uds === previa.cent || divide) {
        if (!previa.uni) ponUnidad(previa, sola);
        return;
      }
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
    if (letras(cola) > 5 && !/\/|kg/i.test(cola)) { // texto detrás del precio: no es un artículo
      sueltos.push({ t: f.t, por: 'raro' });
      return;
    }

    if (d && !conNombre) {
      const calculado = Math.round(d.uds * d.uni);
      if (previa && !previa.uni && previa.cent === calculado && (d.imp === null || d.imp === previa.cent)) {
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
    let t = s.t.replace(/[(\s@:.-]+$/, '').trim();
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
    if (!vistas && /\p{L}.*\s[2-9]$/u.test(t)) ambigua = true;
    pon(f, { n: t, uds: uds || 1, uni, q: q ?? (vistas ? uds : null), peso: q !== null && !Number.isInteger(q), dto, ambigua, vistas, cent });
  });
  sueltaPend();

  for (const l of lineas) {
    // Sin unidades a la vista, 8,80 a 2,20 son 4.
    if (!l.vistas && !l.peso && l.uni > 0 && l.cent > l.uni && l.cent % l.uni === 0 && l.cent / l.uni <= MAX_UDS) l.uds = l.cent / l.uni;
    if (SIN_NOMBRE.test(l.n)) l.n = '';
  }
  return { lineas: lineas.filter((l) => l.cent !== 0), sueltos }; // a 0,00 no hay nada que repartir
}

/** Si la cuenta no sale, la arregla un descuento que perdió el signo u otro total impreso más abajo. */
function ajustaTotal(lineas, total, pie) {
  if (total !== null && suma(lineas) !== total) {
    const dif = total - suma(lineas);
    const malos = lineas.filter((l) => l.dto && -2 * l.cent === dif);
    if (malos.length === 1) malos[0].cent *= -1;
  }
  const v = suma(lineas);
  if (v === total || v <= 0) return total;
  const impreso = pie.some((f) => (esTotal(f) || PAGO.test(f.b) || IVA.test(f.b)) && !ENTREGADO.test(f.b) && f.cifras.some((c) => c.v === v));
  return impreso ? v : total;
}

/**
 * Lee el ticket.
 * @param {Trozo[]} trozos lo que ha reconocido el lector
 * @param {{ dec?: 0|2 }} [opciones] `dec: 0` en monedas sin céntimos
 * @returns {Lectura}
 */
export function leeTicket(trozos, { dec = 2 } = {}) {
  /** @type {Fila[]} */
  const filas = enFilas(endereza(trozos)).map((r) => {
    const t = limpia(r.map((c) => c.t).join('  '));
    return { t, b: llano(t), cifras: cifrasDe(t, dec), duda: Math.max(...r.map((c) => c.duda)) };
  });
  const primera = filas.findIndex((f) => f.cifras.length && !PAGO.test(f.b) && !LOCAL.test(f.b));
  const ini = dondeEmpieza(filas, primera);
  const { fin, total: impreso, ajustes } = buscaTotal(filas, ini, primera);
  const hayColumna = filas.some((f) => COLUMNA_UDS.test(f.b) && !f.cifras.length);
  const leidas = buscaLineas(filas.slice(ini, fin), dec, hayColumna);
  const coladas = leidas.lineas.filter((l) => DICE_TOTAL.test(llano(l.n)));
  const lineas = leidas.lineas.filter((l) => !coladas.includes(l));
  const sueltos = leidas.sueltos;
  const total = ajustaTotal(lineas, impreso ?? coladas.find((l) => !SUBTOTAL.test(llano(l.n)))?.cent ?? null, filas.slice(fin));
  const m = filas.slice(Math.max(ini, 1)).map((f) => f.b.match(ARTICULOS)).find(Boolean);
  return { lineas: lineas.map(({ vistas, ...l }) => l), ajustes, total, articulos: m ? Number(m[1] ?? m[2]) : null, sueltos };
}

// ---------- ¿Es de fiar? ----------

/**
 * @typedef {'cuenta'|'pareja'|'sin-nombre'|'cantidad'} PegaLinea
 *   cuenta: cantidad por precio no da el importe · pareja: el precio puede ser de otra fila · cantidad: no está claro cuántas son
 * @typedef {'sin-lineas'|'sin-total'|'no-suma'|'articulos'|'suelto'|PegaLinea} Pega
 *   articulos: el ticket dice otro número de artículos · suelto: hay un importe que no es de ninguna línea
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
  const contadas = r.articulos > 0 && r.articulos === uds;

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
  if (r.articulos > 0 && !contadas && r.articulos !== normales.length && !(cuadra && r.articulos === normales.length + mudas)) pegas.push('articulos');
  if (r.sueltos.some((x) => x.por !== 'sin precio')) pegas.push('suelto');
  pegas.push(...new Set(lineas.flat()));
  return { bien: !pegas.length, pegas, lineas };
}
