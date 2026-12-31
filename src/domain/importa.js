// Importar un grupo de otra app (Tricount y Splitwise). Cálculo puro: sin interfaz ni red.
// Cada lector deja los datos en una forma común, el «borrador», que la app enseña antes de crear el Triki:
//   { origen, nombre, moneda, personas: string[], gastos: Movimiento[], avisos: string[] }
//   Movimiento = { tipo: 'gasto' | 'pago', concepto, fecha 'AAAA-MM-DD', importe (céntimos), pagador (nombre),
//                  partes: { [nombre]: céntimos } (suman el importe), categoria, original?: { moneda, importe, cambio } }
// Un «pago» es una deuda saldada: `pagador` paga y la única persona de `partes` cobra.
// Los saldos del borrador son los mismos que en la app de origen, céntimo a céntimo.
import { monedaValida, MONEDAS } from './monedas.js?v=0.9.58';
import { txt } from '../lib/idioma.js?v=0.9.58';

const FECHA = /^\d{4}-\d{2}-\d{2}$/;

/** «12.5», «-12,50», 12.5 → 1250 céntimos (siempre positivo). NaN si no es un número. */
export function aCentimos(v) {
  const t = String(v ?? '').trim().replace(/\s/g, '');
  const n = Number(/,\d{1,2}$/.test(t) ? t.replace(/\./g, '').replace(',', '.') : t.replace(/,/g, ''));
  return Number.isFinite(n) ? Math.round(Math.abs(n) * 100) : NaN;
}

/** Reparte `total` céntimos en proporción a `pesos`, sin perder ni sobrar ninguno (el resto, a los primeros). */
export function proporcional(total, pesos) {
  const suma = pesos.reduce((a, p) => a + p, 0);
  if (!suma) return pesos.map(() => 0);
  const base = pesos.map((p) => Math.floor((total * p) / suma));
  let resto = total - base.reduce((a, c) => a + c, 0);
  const orden = pesos.map((p, i) => [(total * p) / suma - base[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; resto > 0; k = (k + 1) % orden.length, resto--) base[orden[k][1]]++;
  return base;
}

/**
 * Lo que pone cada uno (`ponen`) repartido entre lo que deben los demás (`deben`), en proporción. Cada reparto cuenta con los
 * anteriores, para que al final cada deuda quede cubierta al céntimo: por separado, los redondeos podían mover uno.
 */
export function cruza(ponen, deben) {
  let falta = [...deben];
  return ponen.map((n) => {
    const r = proporcional(n, falta.reduce((a, c) => a + c, 0) >= n ? falta : deben);
    falta = falta.map((d, i) => Math.max(0, d - r[i]));
    return r;
  });
}

/** ¿Las partes son un reparto a partes iguales (como lo haría la app, con los céntimos sobrantes a los primeros)? */
export function sonIguales(partes) {
  const v = Object.values(partes);
  return v.length > 0 && Math.max(...v) - Math.min(...v) <= 1;
}

const nombreLimpio = (n) => String(n ?? '').replace(/\s+/g, ' ').trim().slice(0, 40);

/** Nombres únicos: si dos personas se llaman igual, la segunda lleva « 2», o el primer número que nadie más use. */
function unicos(nombres) {
  const bases = nombres.map((n) => nombreLimpio(n) || txt('Sin nombre'));
  const cogidos = new Set(bases.map((b) => b.toLowerCase()));
  const vistos = new Set();
  return bases.map((base) => {
    let n = base;
    if (vistos.has(base.toLowerCase())) {
      for (let v = 2; cogidos.has(n.toLowerCase()); v++) n = `${base} ${v}`;
      cogidos.add(n.toLowerCase());
    }
    vistos.add(n.toLowerCase());
    return n;
  });
}

/**
 * La moneda del grupo: la más usada de las que tiene la app. Si no tiene ninguna, no se trae: pasarla a euros
 * cambiaría todas las cifras. El error lleva el código, para decirlo.
 * @param {string[]} codigos los de cada apunte
 */
function monedaDelGrupo(codigos) {
  const cuenta = new Map();
  for (const c of codigos) if (c) cuenta.set(c, (cuenta.get(c) ?? 0) + 1);
  const orden = [...cuenta].sort((a, b) => b[1] - a[1]).map(([c]) => c);
  const buena = orden.find((c) => MONEDAS[c]);
  if (!buena && orden.length) throw Object.assign(new Error('moneda'), { moneda: orden[0] });
  return monedaValida(buena);
}

// ---------- Categorías ----------

/** Las categorías de Tricount → las de TrikiTown. Las que no están, a «otros» (la app las adivina por el concepto). */
const CAT_TRICOUNT = {
  ACCOMMODATION: 'aloj', LODGING: 'aloj', HOTEL: 'aloj', RENT: 'aloj',
  FOOD_AND_DRINK: 'rest', RESTAURANT: 'rest', RESTAURANTS: 'rest', FOOD: 'rest',
  GROCERIES: 'sup', SUPERMARKET: 'sup', SHOPPING: 'sup',
  TRANSPORT: 'taxi', TRANSPORTATION: 'taxi', TRAVEL: 'taxi', CAR: 'taxi', FUEL: 'taxi',
  ENTERTAINMENT: 'visit', ACTIVITIES: 'visit', CULTURE: 'visit', SPORTS: 'visit',
  NIGHTLIFE: 'noche', DRINKS: 'noche', BAR: 'noche', PARTY: 'noche',
};
/** Las de Splitwise (columna Category, en inglés o en español). En otro idioma, a «otros»: la app las adivina por el concepto. */
const CAT_SPLITWISE = [
  [/hotel|\brent\b|mortgage|household|alquiler|hipoteca/i, 'aloj'],
  [/dining|restaurant|food and drink|comer fuera|comida y bebida/i, 'rest'],
  [/groceries|supermarket|supermercado|comestibles/i, 'sup'],
  [/taxi|\bbus|train|\bcar\b|gas\/fuel|parking|plane|transportation|\bcoche|\btren\b|autob|gasolina|aparcamiento|avi[oó]n|transporte/i, 'taxi'],
  [/entertainment|games|movies|music|sports|tickets|entretenimiento|juegos|pel[ií]culas|m[uú]sica|deportes/i, 'visit'],
  [/liquor|licor/i, 'noche'],
];
/** La categoría de un pago entre dos, en los idiomas de Splitwise: su fichero sale en el idioma de la cuenta. */
const PAGO_SPLITWISE = /^(payments?|pagos?|zahlung(en)?|paiements?|pagament[oi]s?|betaling(en)?|betalning(ar)?|p[łl]atno[śs][ćc]|pembayaran|支払い?)$/iu;

// ---------- Tricount ----------

/**
 * La clave pública de un enlace de Tricount («https://tricount.com/tAbCdEf…», «tricount.com/es/tAbC», o solo la clave).
 * Null si no lo parece.
 */
export function claveTricount(texto) {
  const t = String(texto ?? '').trim();
  if (/^[A-Za-z0-9_-]{6,64}$/.test(t)) return t;
  let u;
  try { u = new URL(/^https?:\/\//i.test(t) ? t : `https://${t}`); } catch { return null; }
  if (!/(^|\.)tricount\.com$/i.test(u.hostname)) return null;
  for (const k of ['public_identifier_token', 'token', 'key']) {
    const v = u.searchParams.get(k);
    if (v && /^[A-Za-z0-9_-]{6,64}$/.test(v)) return v;
  }
  const ultimo = u.pathname.split('/').filter(Boolean).pop() ?? '';
  return /^[A-Za-z0-9_-]{6,64}$/.test(ultimo) ? ultimo : null;
}

/** Lo de dentro de un objeto de la API de bunq ({ RegistryMembershipNonUser: {...} } → {...}). */
const dentro = (o) => (o && typeof o === 'object' && !('alias' in o) && !('id' in o) ? Object.values(o)[0] : o) ?? {};
const nombreDe = (m) => dentro(m)?.alias?.display_name ?? dentro(m)?.display_name ?? '';
const idDe = (m) => { const d = dentro(m); return String(d?.uuid ?? d?.id ?? nombreDe(m)); };

/**
 * Lee lo que devuelve Tricount para un grupo compartido
 * (GET /v1/user/<id>/registry?public_identifier_token=<clave> → { Response: [{ Registry }] }).
 * También acepta el Registry solo.
 */
export function deTricount(json) {
  const reg = json?.Response?.[0]?.Registry ?? json?.Registry ?? json;
  if (!reg || !Array.isArray(reg.memberships) || !Array.isArray(reg.all_registry_entry)) throw new Error('no-es-tricount');
  const avisos = [];
  const socios = reg.memberships.map((m) => ({ id: idDe(m), nombre: nombreDe(m) }));
  const nombres = unicos(socios.map((s) => s.nombre));
  const porId = new Map(socios.map((s, i) => [s.id, nombres[i]]));
  const persona = (m) => porId.get(idDe(m)) ?? porId.get(nombreDe(m)) ?? nombres[socios.findIndex((s) => s.nombre === nombreDe(m))];

  const entradas = reg.all_registry_entry.map((e) => e?.RegistryEntry ?? e).filter((x) => x && x.status !== 'DELETED');
  const moneda = monedaDelGrupo(reg.currency ? [reg.currency] : entradas.map((x) => x.amount?.currency));

  const gastos = [];
  let raros = 0;
  for (const x of entradas) {
    const importe = aCentimos(x.amount?.value);
    const pagador = persona(x.membership_owned);
    const fecha = String(x.date ?? '').slice(0, 10);
    if (!importe || !pagador || !FECHA.test(fecha)) { raros++; continue; }
    const partes = {};
    for (const a of x.allocations ?? []) {
      const n = persona(a.membership);
      const c = aCentimos(a.amount?.value);
      if (n && c > 0) partes[n] = (partes[n] ?? 0) + c;
    }
    if (!Object.keys(partes).length) { raros++; continue; }
    // Que las partes sumen el total exacto (Tricount redondea cada una por su lado).
    const suma = Object.values(partes).reduce((a, c) => a + c, 0);
    if (suma !== importe) {
      const ns = Object.keys(partes);
      proporcional(importe, ns.map((n) => partes[n])).forEach((c, i) => (partes[ns[i]] = c));
    }
    const concepto = nombreLimpio(x.description) || txt('Gasto');
    const local = x.amount_local;
    const original = local?.currency && local.currency !== moneda && MONEDAS[local.currency] && aCentimos(local.value) > 0
      ? { moneda: local.currency, importe: aCentimos(local.value), cambio: importe / aCentimos(local.value) }
      : null;
    const categoria = CAT_TRICOUNT[String(x.category ?? '').toUpperCase()] ?? 'otros';
    const tipo = String(x.type_transaction ?? 'NORMAL').toUpperCase();
    if (tipo === 'BALANCE') {
      // Un reembolso: quien lo hace paga a cada persona de su reparto.
      for (const [a, c] of Object.entries(partes)) if (a !== pagador) gastos.push({ tipo: 'pago', concepto: txt('Deuda saldada'), fecha, importe: c, pagador, partes: { [a]: c }, categoria: 'otros' });
    } else if (tipo === 'INCOME') {
      // Un ingreso (una devolución, un reembolso del hotel…): quien lo cobra guarda dinero de los demás.
      // Es lo mismo que si cada uno le hubiera adelantado su parte.
      for (const [a, c] of Object.entries(partes)) if (a !== pagador) gastos.push({ tipo: 'gasto', concepto: txt('{concepto} (ingreso)', { concepto }), fecha, importe: c, pagador: a, partes: { [pagador]: c }, categoria });
    } else {
      gastos.push({ tipo: 'gasto', concepto, fecha, importe, pagador, partes, categoria, ...(original ? { original } : {}) });
    }
  }
  if (raros) avisos.push(raros === 1 ? txt('1 apunte no se pudo leer y no se trae.') : txt('{n} apuntes no se pudieron leer y no se traen.', { n: raros }));
  if (entradas.some((x) => String(x.type_transaction).toUpperCase() === 'INCOME')) avisos.push(txt('Los ingresos se traen como lo que cada uno adelantó a quien cobró: los saldos son los mismos.'));
  const icono = typeof reg.emoji === 'string' && /\p{Extended_Pictographic}/u.test(reg.emoji) ? [...reg.emoji].slice(0, 4).join('') : null;
  return ordena({ origen: 'tricount', nombre: nombreLimpio(reg.title) || 'Tricount', moneda, personas: nombres, gastos, avisos, ...(icono ? { icono } : {}) });
}

// ---------- Splitwise ----------

/** El texto de un fichero, dados sus bytes: UTF-8 y, si no lo es, UTF-16 o el de Windows, que es como lo guarda Excel. */
export function textoDe(bytes) {
  const b = new Uint8Array(bytes);
  if (b[0] === 0xff && b[1] === 0xfe) return new TextDecoder('utf-16le').decode(b);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(b); } catch { return new TextDecoder('windows-1252').decode(b); }
}

/** Un CSV a filas de celdas (comas, punto y coma o tabuladores, comillas dobles, saltos de línea dentro de comillas). */
export function leeCsv(texto) {
  const t = String(texto ?? '').replace(/^\uFEFF/, '');
  const primera = t.split(/\r?\n/, 1)[0];
  const sep = [',', ';', '\t'].map((s) => [primera.split(s).length, s]).sort((a, b) => b[0] - a[0])[0][1];
  const filas = [];
  let fila = [], celda = '', comillas = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (comillas) {
      if (c === '"' && t[i + 1] === '"') { celda += '"'; i++; }
      else if (c === '"') comillas = false;
      else celda += c;
    } else if (c === '"') comillas = true;
    else if (c === sep) { fila.push(celda); celda = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && t[i + 1] === '\n') i++;
      fila.push(celda); filas.push(fila); fila = []; celda = '';
    } else celda += c;
  }
  if (celda || fila.length) { fila.push(celda); filas.push(fila); }
  return filas.filter((f) => f.some((c) => c.trim()));
}

/** Año, mes y día a «AAAA-MM-DD», o null si ese día no existe. */
function aFecha(a, m, d) {
  const f = new Date(Date.UTC(a, m - 1, d));
  return f.getUTCMonth() === m - 1 && f.getUTCDate() === d ? f.toISOString().slice(0, 10) : null;
}

/**
 * Una columna de fechas a «AAAA-MM-DD» (null la que no se entienda). Splitwise las da así, pero Excel las cambia al guardar
 * (31/12/2026, 12/31/26, 31.12.2026). Si no se sabe qué va antes, día o mes, vale el orden en que existen más fechas y, a igualdad,
 * el que las deja seguidas, porque Splitwise las exporta en orden. Si sigue sin saberse, el día primero.
 */
export function leeFechas(celdas) {
  const trozos = celdas.map((c) => /^(\d{1,4})[-/.](\d{1,2})[-/.](\d{4}|\d{1,2})(?:[ T].*)?$/.exec(String(c ?? '').trim())?.slice(1) ?? null);
  const lee = (mesAntes) => trozos.map((p) => {
    if (!p) return null;
    const [x, y, z] = p.map(Number);
    if (p[0].length === 4) return aFecha(x, y, z);
    if (p[0].length > 2 || p[2].length === 1) return null;
    const ano = p[2].length === 2 ? 2000 + z : z;
    return mesAntes ? aFecha(ano, x, y) : aFecha(ano, y, x);
  });
  const nota = (v) => {
    const hay = v.filter(Boolean);
    return hay.length * (celdas.length + 1) + hay.filter((f, i) => i && f >= hay[i - 1]).length;
  };
  const dia = lee(false), mes = lee(true);
  return nota(mes) > nota(dia) ? mes : dia;
}

/** Céntimos con su signo. NaN si la celda no es un número; vacía, 0. */
const conSignoDe = (v) => {
  const t = String(v ?? '').trim().replace(/^[\u2212\u2013]/, '-');
  const c = aCentimos(t);
  return t.startsWith('-') ? -c : c;
};

/**
 * Dónde está cada columna de Splitwise. En inglés, por su título. En otro idioma los títulos cambian y el orden no: entonces
 * se mira lo que hay dentro (la moneda en la quinta y, de ahí en adelante, importes que suman cero en cada fila).
 */
function columnasSplitwise(cab, datos) {
  const [fecha, desc, cat, coste, mon] = [/^date$/i, /^description$/i, /^category$/i, /^cost$/i, /^currency$/i].map((re) => cab.findIndex((c) => re.test(c)));
  if ([fecha, desc, coste, mon].every((i) => i >= 0) && cab.length > mon + 1) return { fecha, desc, cat, coste, mon };
  const suya = (f) => {
    const v = f.slice(5, cab.length).map(conSignoDe);
    return /^[A-Z]{3}$/.test((f[4] ?? '').trim()) && v.length === cab.length - 5 && Math.abs(v.reduce((a, c) => a + c, 0)) <= v.length;
  };
  if (cab.length < 7 || !datos.length || datos.filter(suya).length <= datos.length / 2) throw new Error('no-es-splitwise');
  return { fecha: 0, desc: 1, cat: 2, coste: 3, mon: 4 };
}

/**
 * Lee el CSV que exporta Splitwise de un grupo, en cualquier idioma: Date, Description, Category, Cost, Currency y una columna
 * por persona con lo que gana o pierde en cada fila (lo que pagó menos su parte). La última fila, «Total balance», no es un
 * gasto: sirve para comprobar que los saldos han quedado como en Splitwise.
 * Con un solo pagador el gasto sale tal cual. Si pagaron varios, sale un gasto por cada uno que puso dinero,
 * repartido entre quienes debían en proporción: los saldos quedan iguales.
 */
export function deSplitwise(texto, nombre = 'Splitwise') {
  // Excel en español deja cada fila que lleve comillas metida en una sola celda.
  const filas = leeCsv(texto).map((f) => (f.length === 1 ? leeCsv(f[0])[0] ?? f : f));
  const cab = (filas[0] ?? []).map((c) => c.trim());
  const { fecha: iFecha, desc: iDesc, cat: iCat, coste: iCoste, mon: iMon } = columnasSplitwise(cab, filas.slice(1));
  const columnas = cab.slice(iMon + 1).map((_, k) => iMon + 1 + k);
  const personas = unicos(columnas.map((i) => cab[i]));
  const avisos = [];
  // Splitwise pone la fecha de hoy también en «Total balance»: lo que la distingue de un gasto es que no lleva coste. Contarla
  // dejaba los saldos al doble (30/12/2026).
  const filasGasto = filas.slice(1).filter((f) => (f[iCoste] ?? '').trim());
  const deFila = (f) => (f[iMon] ?? '').trim().toUpperCase();
  const moneda = monedaDelGrupo(filasGasto.map(deFila));
  const fechas = leeFechas(filasGasto.map((f) => f[iFecha]));
  const gastos = [];
  let otraMoneda = 0, vacios = 0, raras = 0;
  for (const [n, f] of filasGasto.entries()) {
    if (deFila(f) !== moneda) { otraMoneda++; continue; }
    const fecha = fechas[n];
    const concepto = nombreLimpio(f[iDesc]) || txt('Gasto');
    const cat = (f[iCat] ?? '').trim();
    const netos = columnas.map((i) => conSignoDe(f[i]));
    if (!fecha || [conSignoDe(f[iCoste]), ...netos].some(Number.isNaN)) { raras++; continue; }
    const ponen = netos.map((n, k) => [n, k]).filter(([n]) => n > 0);
    const deben = netos.map((n, k) => [n, k]).filter(([n]) => n < 0);
    if (!ponen.length || !deben.length) { vacios++; continue; }
    const repartos = cruza(ponen.map(([n]) => n), deben.map(([d]) => -d));
    if (PAGO_SPLITWISE.test(cat)) {
      // Un pago entre dos: quien gana saldo es quien pagó.
      for (const [v, [, k]] of ponen.entries()) {
        const reparto = repartos[v];
        deben.forEach(([, j], i) => reparto[i] && gastos.push({ tipo: 'pago', concepto: txt('Deuda saldada'), fecha, importe: reparto[i], pagador: personas[k], partes: { [personas[j]]: reparto[i] }, categoria: 'otros' }));
      }
      continue;
    }
    const categoria = CAT_SPLITWISE.find(([re]) => re.test(cat))?.[1] ?? 'otros';
    const coste = aCentimos(f[iCoste]);
    if (ponen.length === 1) {
      // Un pagador: su parte es el coste menos lo que gana; la de los demás, lo que pierden.
      const [n, k] = ponen[0];
      const partes = {};
      for (const [d, j] of deben) partes[personas[j]] = -d;
      const suya = coste - n;
      if (suya > 0) partes[personas[k]] = suya;
      const importe = Object.values(partes).reduce((a, c) => a + c, 0);
      gastos.push({ tipo: 'gasto', concepto, fecha, importe, pagador: personas[k], partes, categoria });
    } else {
      for (const [v, [n, k]] of ponen.entries()) {
        const reparto = repartos[v];
        const partes = Object.fromEntries(deben.map(([, j], i) => [personas[j], reparto[i]]).filter(([, c]) => c > 0));
        gastos.push({ tipo: 'gasto', concepto, fecha, importe: n, pagador: personas[k], partes, categoria });
      }
    }
  }
  if (otraMoneda) avisos.push(otraMoneda === 1 ? txt('1 gasto está en otra moneda y no se trae: Splitwise no dice el cambio.') : txt('{n} gastos están en otra moneda y no se traen: Splitwise no dice el cambio.', { n: otraMoneda }));
  if (vacios) avisos.push(vacios === 1 ? txt('1 fila no cambia ningún saldo y no se trae.') : txt('{n} filas no cambian ningún saldo y no se traen.', { n: vacios }));
  if (raras) avisos.push(raras === 1 ? txt('1 apunte no se pudo leer y no se trae.') : txt('{n} apuntes no se pudieron leer y no se traen.', { n: raras }));
  const b = ordena({ origen: 'splitwise', nombre: nombreLimpio(nombre) || 'Splitwise', moneda, personas, gastos, avisos });
  // Los saldos que dice Splitwise en su última fila. Un céntimo de margen por apunte, por sus redondeos.
  const suyos = [...filas.slice(1)].reverse().find((f) => !(f[iCoste] ?? '').trim() && deFila(f) === moneda);
  const mios = saldosBorrador(b);
  if (suyos && gastos.length && columnas.some((i, k) => !(Math.abs(conSignoDe(suyos[i]) - mios[personas[k]]) <= filasGasto.length))) {
    b.descuadre = true; // lo dice la vista previa, encima de los saldos
  }
  return b;
}

/** El nombre del grupo a partir del fichero de Splitwise («viaje-a-roma_2026-03-01_export.csv» → «Viaje a roma»). */
export function nombreDeFichero(f) {
  const t = String(f ?? '').replace(/\.[^.]+$/, '').replace(/_?\d{4}-\d{2}-\d{2}.*$/, '').replace(/_export$/i, '').replace(/[-_]+/g, ' ').trim();
  return t ? t[0].toUpperCase() + t.slice(1) : 'Splitwise';
}

// ---------- Resumen ----------

const ordena = (b) => ({ ...b, gastos: [...b.gastos].sort((x, y) => (x.fecha < y.fecha ? -1 : x.fecha > y.fecha ? 1 : 0)) });

/** Lo que gana o pierde cada persona del borrador (pagado − su parte), en céntimos. */
export function saldosBorrador(b) {
  const s = Object.fromEntries(b.personas.map((n) => [n, 0]));
  for (const x of b.gastos) {
    s[x.pagador] += x.importe;
    for (const [n, c] of Object.entries(x.partes)) s[n] -= c;
  }
  return s;
}

/** Las cifras para la vista previa: gastos, pagos, total gastado, desde y hasta. */
export function resumen(b) {
  const gastos = b.gastos.filter((x) => x.tipo === 'gasto');
  return {
    gastos: gastos.length,
    pagos: b.gastos.length - gastos.length,
    total: gastos.reduce((a, x) => a + x.importe, 0),
    desde: b.gastos[0]?.fecha ?? null,
    hasta: b.gastos.at(-1)?.fecha ?? null,
  };
}

// ---------- Gastos que se repiten ----------

const MESES = /\b(enero|febrero|marzo|abril|mayo|junio|julio|agosto|septiembre|setiembre|octubre|noviembre|diciembre|ene|feb|mar|abr|may|jun|jul|ago|sep|oct|nov|dic|january|february|march|april|june|july|august|september|october|november|december|jan|apr|aug|dec)\b/g;
/** El concepto sin lo que cambia de un mes a otro («Luz marzo 2026» y «luz - abril» → «luz»). */
export function raizConcepto(c) {
  return String(c ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(MESES, ' ').replace(/\d+/g, ' ').replace(/[^a-z\s]/g, ' ').replace(/\s+/g, ' ').trim();
}

const dia = (iso) => Date.UTC(+iso.slice(0, 4), +iso.slice(5, 7) - 1, +iso.slice(8, 10)) / 86_400_000;
const mediana = (v) => { const s = [...v].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const masComun = (v) => { const c = new Map(); for (const x of v) c.set(x, (c.get(x) ?? 0) + 1); return [...c].sort((a, b) => b[1] - a[1])[0]?.[0]; };

/**
 * Busca gastos que se repiten (alquiler, luz, Netflix…) para proponerlos como gastos fijos.
 * Hace falta el mismo concepto 3 veces o más, cada semana o cada mes con regularidad.
 * @returns {{ concepto: string, veces: number, cada: 1, unidad: 's'|'m', dia: number, importe: number, variable: boolean,
 *   pagador: string, partes: Record<string, number>, ultimo: string, categoria: string }[]} de más a menos veces
 */
export function buscaFijos(b) {
  const grupos = new Map();
  for (const x of b.gastos) {
    if (x.tipo !== 'gasto') continue;
    const r = raizConcepto(x.concepto);
    if (r.length < 3) continue;
    if (!grupos.has(r)) grupos.set(r, []);
    grupos.get(r).push(x);
  }
  const fuera = [];
  for (const lista of grupos.values()) {
    // Un apunte por fecha (dos el mismo día cuentan como uno).
    const porFecha = [...new Map(lista.map((x) => [x.fecha, x])).values()];
    if (porFecha.length < 3) continue;
    const saltos = porFecha.slice(1).map((x, i) => dia(x.fecha) - dia(porFecha[i].fecha));
    const m = mediana(saltos);
    const unidad = m >= 25 && m <= 35 ? 'm' : m >= 6 && m <= 8 ? 's' : null;
    if (!unidad) continue;
    const [lo, hi] = unidad === 'm' ? [20, 40] : [5, 9];
    if (saltos.filter((s) => s >= lo && s <= hi).length < saltos.length * 0.7) continue;
    const ultimo = porFecha.at(-1);
    const importes = porFecha.map((x) => x.importe);
    const diaDe = unidad === 'm'
      ? masComun(porFecha.map((x) => +x.fecha.slice(8, 10)))
      : masComun(porFecha.map((x) => ((new Date(dia(x.fecha) * 86_400_000).getUTCDay() + 6) % 7) + 1));
    fuera.push({
      concepto: ultimo.concepto.replace(MESES, '').replace(/\b\d{4}\b/g, '').replace(/\s*[-–·/]\s*$/, '').replace(/\s+/g, ' ').trim() || ultimo.concepto,
      veces: porFecha.length,
      cada: 1,
      unidad,
      dia: unidad === 'm' && diaDe >= 29 ? 0 : diaDe,
      importe: ultimo.importe,
      variable: Math.max(...importes) - Math.min(...importes) > Math.max(...importes) * 0.03,
      pagador: masComun(porFecha.map((x) => x.pagador)),
      partes: ultimo.partes,
      ultimo: ultimo.fecha,
      categoria: ultimo.categoria,
    });
  }
  return fuera.sort((a, b) => b.veces - a.veces);
}
