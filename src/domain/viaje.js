// Camino del viaje (SPEC 3.35): las ciudades donde se ha ido gastando, en orden. Cálculo puro, en céntimos.

/**
 * @typedef {{ pais: string, ciudad: string }} Lugar
 * @typedef {{ id: string, importe: number, fecha: string, creado?: string, lugar?: Lugar|null }} Gasto
 * @typedef {{ pais: string, ciudad: string, desde: string, hasta: string, total: number, gastos: string[] }} Parada
 */

/** La misma ciudad se escribe a veces con otras mayúsculas o espacios: cuenta como una. */
export const clave = (l) => `${l.pais}|${String(l.ciudad).trim().toLowerCase()}`;
const conLugar = (x) => !!(x.lugar?.pais && String(x.lugar.ciudad ?? '').trim());
const compara = (a, b) => (a < b ? -1 : a > b ? 1 : 0);

/**
 * Paradas del viaje: una cada vez que se llega a una ciudad (si se vuelve a una, es otra parada).
 * Los gastos van por fecha y, el mismo día, por cuándo se apuntaron. Los gastos sin ciudad no cortan el camino.
 * @param {Gasto[]} gastos los gastos vivos del grupo (sin eliminados ni pagos)
 * @returns {{ paradas: Parada[], sinCiudad: number, ciudades: number }}
 *   `sinCiudad`: cuántos gastos no tienen ciudad. `ciudades`: cuántas distintas.
 */
export function paradas(gastos) {
  const orden = [...gastos].sort((a, b) => compara(a.fecha, b.fecha) || compara(a.creado ?? '', b.creado ?? ''));
  /** @type {Parada[]} */
  const lista = [];
  let sinCiudad = 0;
  for (const x of orden) {
    if (!conLugar(x)) { sinCiudad++; continue; }
    const ultima = lista.at(-1);
    if (ultima && clave(ultima) === clave(x.lugar)) {
      ultima.hasta = x.fecha;
      ultima.total += x.importe;
      ultima.gastos.push(x.id);
    } else lista.push({ pais: x.lugar.pais, ciudad: String(x.lugar.ciudad).trim(), desde: x.fecha, hasta: x.fecha, total: x.importe, gastos: [x.id] });
  }
  return { paradas: lista, sinCiudad, ciudades: new Set(lista.map(clave)).size };
}

const LADOS = ['der', 'izq', 'arr', 'aba'];
/** Lo que ocupa el nombre de un punto en (x, y) puesto en un lado. */
function cajaNombre(x, y, an, al, radio, lado) {
  const [x0, y0] = { der: [x + radio + 4, y - al / 2], izq: [x - radio - 4 - an, y - al / 2], arr: [x - an / 2, y - radio - 3 - al], aba: [x - an / 2, y + radio + 3] }[lado];
  return { x0, y0, x1: x0 + an, y1: y0 + al };
}
const pisa = (r, cajas) => cajas.some((o) => r.x0 < o.x1 && r.x1 > o.x0 && r.y0 < o.y1 && r.y1 > o.y0);

/**
 * Dónde poner el nombre de cada punto de un mapa para que no pise otro punto ni otro nombre: a la derecha,
 * a la izquierda, encima o debajo, el primer sitio libre. Si no hay ninguno, ese nombre no se dibuja: en un viaje de
 * muchas ciudades juntas se amontonaban unos encima de otros y no se leía ninguno (el número del punto sigue, y la lista lo nombra).
 * @param {{ x: number, y: number, an: number, al: number }[]} puntos en píxeles; `an` y `al`, lo que mide el nombre (0 si no lleva)
 * @param {number} radio medio lado del punto, en píxeles
 * @param {{ ancho: number, alto: number }|null} [borde] si se da, los nombres no se salen de él
 * @returns {('der'|'izq'|'arr'|'aba'|null)[]} null para los puntos sin nombre o sin sitio
 */
export function colocaNombres(puntos, radio, borde = null) {
  const ocupado = puntos.map((c) => ({ x0: c.x - radio, y0: c.y - radio, x1: c.x + radio, y1: c.y + radio }));
  const fuera = (r) => !!borde && (r.x0 < 2 || r.x1 > borde.ancho - 2 || r.y0 < 2 || r.y1 > borde.alto - 2);
  return puntos.map(({ x, y, an, al }) => {
    if (!an) return null;
    const lado = LADOS.find((l) => { const r = cajaNombre(x, y, an, al, radio, l); return !fuera(r) && !pisa(r, ocupado); });
    if (!lado) return null;
    ocupado.push(cajaNombre(x, y, an, al, radio, lado));
    return lado;
  });
}

/**
 * Para un mapa con zoom: a partir de qué zoom sale cada nombre y en qué lado, para que nunca pise otro punto ni otro nombre.
 * Se prueba cada zoom de menor a mayor; un nombre que no cabe espera al siguiente. Lo que ya cabe sigue cabiendo
 * al acercarse, porque los puntos se separan y los nombres miden lo mismo.
 * @param {{ x: number, y: number, an: number, al: number }[]} puntos en unidades del mapa; `an` y `al` en píxeles (0 si no lleva nombre)
 * @param {number} radio medio lado del punto, en píxeles
 * @param {number[]} zooms píxeles por unidad, de menor a mayor
 * @returns {({ lado: string, k: number }|null)[]} null para los puntos sin nombre. Si no cabe en ninguno, sale a la derecha pasado el último.
 */
export function nombresPorZoom(puntos, radio, zooms) {
  const res = puntos.map(() => null);
  for (const k of zooms) {
    const ocupado = puntos.map((c) => ({ x0: c.x * k - radio, y0: c.y * k - radio, x1: c.x * k + radio, y1: c.y * k + radio }));
    puntos.forEach((c, i) => { if (res[i]) ocupado.push(cajaNombre(c.x * k, c.y * k, c.an, c.al, radio, res[i].lado)); });
    puntos.forEach((c, i) => {
      if (res[i] || !c.an) return;
      const lado = LADOS.find((l) => !pisa(cajaNombre(c.x * k, c.y * k, c.an, c.al, radio, l), ocupado));
      if (!lado) return;
      res[i] = { lado, k };
      ocupado.push(cajaNombre(c.x * k, c.y * k, c.an, c.al, radio, lado));
    });
  }
  const ultimo = zooms.at(-1) ?? 1;
  return puntos.map((c, i) => res[i] ?? (c.an ? { lado: 'der', k: ultimo * 1.5 } : null));
}

// ---------- Llevar el viaje al mapa (SPEC 3.36) ----------

const MAX_PARADAS = 40;
const HORA = /^[0-9T:.\-+Z]{10,40}$/;
const MIEMBRO = /^[A-Za-z0-9_-]{1,64}$/;

/**
 * Deja una lista de paradas lista para guardar: país en dos letras, ciudad recortada, sin repetir ciudad y como mucho 40.
 * @param {any} lista
 * @returns {Lugar[]}
 */
export function paradasLimpias(lista) {
  if (!Array.isArray(lista)) return [];
  const vistas = new Set();
  const out = [];
  for (const l of lista) {
    const pais = String(l?.pais ?? '').trim().toUpperCase();
    const ciudad = String(l?.ciudad ?? '').trim().slice(0, 40);
    if (!/^[A-Z]{2}$/.test(pais) || !ciudad || vistas.has(clave({ pais, ciudad }))) continue;
    vistas.add(clave({ pais, ciudad }));
    out.push({ pais, ciudad });
    if (out.length === MAX_PARADAS) break;
  }
  return out;
}

/**
 * La propuesta de camino: cada ciudad una vez, en el orden en que se llegó a ella por primera vez.
 * @param {Gasto[]} gastos
 * @returns {Lugar[]}
 */
export const propuesta = (gastos) => paradasLimpias(paradas(gastos).paradas);

/**
 * Cada parada de un camino con sus cifras: fechas, cuántos gastos y lo gastado allí.
 * Una parada añadida a mano, sin gastos, sale con `gastos: 0`, sin fechas y a cero.
 * @param {Lugar[]} orden las paradas en el orden elegido
 * @param {Gasto[]} gastos
 * @param {(x: Gasto) => number} [cuanto] lo que cuenta de cada gasto: el importe (grupo) o mi parte (mi mapa)
 * @returns {(Lugar & { desde: string|null, hasta: string|null, gastos: number, total: number })[]}
 */
export function cifrasParadas(orden, gastos, cuanto = (x) => x.importe) {
  const por = new Map(orden.map((l) => [clave(l), { ...l, desde: null, hasta: null, gastos: 0, total: 0 }]));
  for (const x of gastos) {
    if (!conLugar(x)) continue;
    const p = por.get(clave(x.lugar));
    if (!p) continue;
    p.gastos++;
    p.total += cuanto(x);
    if (!p.desde || x.fecha < p.desde) p.desde = x.fecha;
    if (!p.hasta || x.fecha > p.hasta) p.hasta = x.fecha;
  }
  return [...por.values()];
}

/**
 * El orden del viaje, para Gráficas (22/12/2026): los países por los que se pasa y, dentro, sus ciudades.
 * Con un camino guardado manda su orden, y las ciudades que han llegado después van al final. Sin él, el orden de los gastos.
 * Los destinos por los que aún no se ha pasado cierran la lista. Con un solo país, todo lo gastado es suyo.
 * @param {Lugar[]|null} camino
 * @param {Gasto[]} gastos
 * @param {string[]} [destinos]
 * @returns {{ paises: { pais: string, desde: string|null, hasta: string|null, total: number, gastos: number,
 *   paradas: { ciudad: string, desde: string|null, hasta: string|null, total: number, gastos: number }[] }[],
 *   ciudades: number, sinCiudad: number }}
 */
export function ordenDelViaje(camino, gastos, destinos = []) {
  const real = paradas(gastos);
  let lista = real.paradas.map((p) => ({ ...p, gastos: p.gastos.length }));
  if (camino?.length) {
    const ya = new Set(camino.map(clave));
    lista = cifrasParadas([...camino, ...propuesta(gastos).filter((l) => !ya.has(clave(l)))], gastos);
  }
  const paises = [];
  for (const { pais, ...p } of lista) {
    if (paises.at(-1)?.pais !== pais) paises.push({ pais, desde: null, hasta: null, total: 0, gastos: 0, paradas: [] });
    const u = paises.at(-1);
    u.paradas.push(p);
    u.total += p.total;
    u.gastos += p.gastos;
    if (p.desde && (!u.desde || p.desde < u.desde)) u.desde = p.desde;
    if (p.hasta && (!u.hasta || p.hasta > u.hasta)) u.hasta = p.hasta;
  }
  for (const pais of destinos) if (!paises.some((p) => p.pais === pais)) paises.push({ pais, desde: null, hasta: null, total: 0, gastos: 0, paradas: [] });
  if (paises.length === 1 && gastos.length) {
    const fechas = gastos.map((x) => x.fecha).sort();
    Object.assign(paises[0], { desde: fechas[0], hasta: fechas.at(-1), total: gastos.reduce((a, x) => a + x.importe, 0), gastos: gastos.length });
  }
  return { paises, ciudades: new Set(lista.map((p) => clave({ pais: '', ciudad: p.ciudad }))).size, sinCiudad: real.sinCiudad };
}

/** Gastos seguidos en el tiempo: uno por día o, si son más de diez días, uno por semana (de lunes a domingo). */
function porRatos(gastos) {
  const dias = [...new Set(gastos.map((x) => x.fecha))].sort();
  const lunes = (f) => {
    const d = new Date(`${f}T00:00:00Z`);
    return d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  };
  const ratos = new Map();
  for (const f of dias) {
    const k = dias.length > 10 ? lunes(f) : f;
    ratos.set(k, [...(ratos.get(k) ?? []), f]);
  }
  return [...ratos.values()].map((fs) => gastos.filter((x) => fs.includes(x.fecha)));
}

/**
 * El viaje contado paso a paso, para la gráfica que se construye de principio a fin (22/12/2026): lo pagado antes de salir, cada país,
 * sus ciudades y, si no hay ninguna ciudad (un viaje traído de otra app), los días con gastos.
 * @param {ReturnType<typeof ordenDelViaje>} orden
 * @param {Gasto[]} gastos
 * @param {string} hoy
 * @returns {{ pasos: { tipo: 'antes'|'pais'|'ciudad'|'dias', pais?: string, ciudad?: string, desde: string|null, hasta: string|null,
 *   gastos: number, total: number, dia: string, suma: number, falta?: true, aqui?: true }[], mayor: number, sinCiudad: number }}
 *   `dia` y `suma`: por dónde va el viaje al llegar a ese paso y todo lo gastado hasta entonces. `falta`: un destino al que aún no se ha ido.
 *   `aqui`: donde está el grupo ahora, si el último gasto es de hace dos días como mucho. `mayor`: el paso más caro, sin contar países.
 */
export function guionDelViaje(orden, gastos, hoy) {
  const salida = orden.paises.flatMap((p) => p.paradas.map((c) => c.desde)).filter(Boolean).sort()[0];
  const paso = (tipo, xs) => {
    const fechas = xs.map((x) => x.fecha).sort();
    return { tipo, desde: fechas[0], hasta: fechas.at(-1), gastos: xs.length, total: xs.reduce((a, x) => a + x.importe, 0) };
  };
  const previos = salida ? gastos.filter((x) => !conLugar(x) && x.fecha < salida) : [];
  const uno = orden.paises.length === 1;
  const antes = previos.length ? [paso('antes', previos)] : [];
  const pasos = uno ? [] : antes; // con un solo país, lo de antes es suyo y va dentro
  for (const { paradas: suyas, ...p } of orden.paises) {
    const fechas = suyas.flatMap((c) => [c.desde, c.hasta]).filter(Boolean).sort();
    pasos.push({ tipo: 'pais', ...p, ...(fechas.length ? { desde: fechas[0], hasta: fechas.at(-1) } : {}), ...(salida && !p.gastos ? { falta: true } : {}) });
    if (uno) pasos.push(...antes);
    for (const c of suyas) pasos.push({ tipo: 'ciudad', ...c, ...(c.gastos ? {} : { falta: true }) });
  }
  if (!salida) pasos.push(...porRatos(gastos).map((xs) => paso('dias', xs)));
  let dia = '';
  for (const p of pasos) {
    // Al llegar a un país se está en su primer día; sus ciudades hacen avanzar el resto. El orden puesto a mano no hace retroceder la cuenta.
    const llega = p.tipo === 'pais' ? (salida ? p.desde : null) : p.hasta;
    if (llega && llega > dia && !(p.tipo === 'pais' && uno && antes.length)) dia = llega;
    p.dia = dia;
    p.suma = gastos.reduce((a, x) => a + (x.fecha <= dia ? x.importe : 0), 0);
  }
  const sueltos = pasos.filter((p) => p.tipo !== 'pais');
  const ultimo = sueltos.filter((p) => p.hasta && p.tipo !== 'antes').sort((a, b) => (a.hasta < b.hasta ? 1 : -1))[0];
  if (ultimo && ultimo.hasta <= hoy && Date.parse(hoy) - Date.parse(ultimo.hasta) <= 2 * 864e5) ultimo.aqui = true;
  return { pasos, mayor: Math.max(0, ...sueltos.map((p) => p.total)), sinCiudad: orden.sinCiudad - previos.length };
}

/**
 * Las paradas de cada país, en su orden (SPEC 3.37): el camino se dibuja dentro de cada país y no cruza de uno a otro.
 * @template {{ pais: string }} P
 * @param {P[]} orden
 * @returns {P[][]} un tramo por país, en el orden en que se llegó a cada uno
 */
export function tramos(orden) {
  const por = new Map();
  for (const p of orden) {
    if (!por.has(p.pais)) por.set(p.pais, []);
    por.get(p.pais).push(p);
  }
  return [...por.values()];
}

/**
 * Lo que un viaje llevado al mapa pone en cada país: sus ciudades y lo gastado (SPEC 3.36 y 3.37).
 * Los países son los de las paradas y los destinos del viaje. Cada gasto cuenta en su país si es uno de ellos.
 * Lo demás (vuelos, seguro, una escala): con un solo país, cuenta en él; con varios, va a «Todo el viaje»,
 * un sitio sin país y con `todo`. No se reparte entre países: serían cifras inventadas. La suma es lo gastado en el viaje.
 * @param {string} id el grupo
 * @param {Lugar[]} orden el camino guardado
 * @param {Gasto[]} gastos
 * @param {(x: Gasto) => number} cuanto mi parte de cada gasto
 * @param {string[]} [destinos] países del viaje
 * @returns {{ id: string, pais: string|null, ciudades: string[], mio: number, todo?: true }[]} un sitio por país, en el orden del camino
 */
export function sitiosDelViaje(id, orden, gastos, cuanto, destinos = []) {
  const paises = new Map();
  const sitio = (pais) => {
    if (!paises.has(pais)) paises.set(pais, { id, pais, ciudades: [], mio: 0 });
    return paises.get(pais);
  };
  for (const l of orden) sitio(l.pais).ciudades.push(l.ciudad);
  for (const d of destinos) sitio(d);
  if (!paises.size) return [];
  const uno = paises.size === 1;
  const resto = uno ? [...paises.values()][0] : { id, pais: null, ciudades: [], mio: 0, todo: true };
  for (const x of gastos) (paises.get(x.lugar?.pais) ?? resto).mio += cuanto(x);
  return uno || !resto.mio ? [...paises.values()] : [...paises.values(), resto];
}

// ---------- Destinos del viaje (SPEC 3.37) ----------

const MAX_DESTINOS = 12;
const MAX_PALABRAS = 5;
const llano = (t) => String(t ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
const palabras = (t) => llano(t).split(/[^\p{L}\p{N}]+/u).filter(Boolean);
/** Ciudades que casi siempre son otra cosa en el nombre de un Triki (una persona, una palabra corriente): no se adivinan. */
const NO_ADIVINAR = new Set(['victoria', 'santiago', 'sofia', 'florencia', 'mercedes', 'rosario', 'concepcion', 'asuncion', 'trinidad', 'regina', 'aurora', 'lourdes', 'pilar', 'dolores', 'belen', 'leticia',
  'lujan', 'colon', 'salta', 'tema', 'bata', 'mango', 'nice', 'reading', 'bath', 'mobile', 'split', 'la paz', 'san jose', 'san juan', 'santa cruz', 'santa fe', 'santa maria', 'san pedro', 'san miguel',
  'san andres', 'san blas', 'santa marta', 'copacabana', 'banos', 'ella', 'flores', 'florence', 'milos', 'paros', 'potes', 'ronda', 'roses', 'tarifa']);

/** Los destinos tal como llegan de fuera: países en dos letras mayúsculas, cada uno una vez, doce como mucho. */
export function destinosLimpios(lista) {
  if (!Array.isArray(lista)) return [];
  const out = [];
  for (const d of lista) {
    const pais = String(d ?? '').trim().toUpperCase();
    if (/^[A-Z]{2}$/.test(pais) && !out.includes(pais)) out.push(pais);
    if (out.length === MAX_DESTINOS) break;
  }
  return out;
}

/**
 * Índice para sacar destinos de un nombre: cada país y cada ciudad, sin tildes y en minúsculas, con su país.
 * Un nombre que vale para dos países (una ciudad repetida, o un país que se llama como una ciudad de otro) queda a null: no se adivina.
 * De las ciudades se dejan fuera las muy cortas y las de NO_ADIVINAR.
 * @param {[nombre: string, pais: string, ciudad?: boolean][]} lugares
 * @returns {Map<string, string|null>}
 */
export function indiceDestinos(lugares) {
  const indice = new Map();
  for (const [nombre, pais, ciudad] of lugares) {
    const ps = palabras(nombre);
    const frase = ps.join(' ');
    if (!ps.length || ps.length > MAX_PALABRAS) continue;
    if (ciudad && (frase.length < 4 || NO_ADIVINAR.has(frase))) continue;
    indice.set(frase, indice.has(frase) && indice.get(frase) !== pais ? null : pais);
  }
  return indice;
}

/**
 * Los países que dice el nombre de un viaje: «Kenia y Maldivas», «Finde en Lisboa». Solo palabras enteras,
 * y el nombre más largo primero («Nueva York» no es «York»; «Guinea Ecuatorial» no es «Guinea»).
 * @param {string} nombre lo escrito
 * @param {Map<string, string|null>} indice el de `indiceDestinos`
 * @returns {string[]} países, en el orden en que salen
 */
export function destinosDelNombre(nombre, indice) {
  const ps = palabras(nombre);
  const out = [];
  for (let i = 0; i < ps.length;) {
    let n = Math.min(MAX_PALABRAS, ps.length - i);
    while (n > 0 && !indice.has(ps.slice(i, i + n).join(' '))) n--;
    if (!n) { i++; continue; }
    const pais = indice.get(ps.slice(i, i + n).join(' '));
    if (pais && !out.includes(pais) && out.length < MAX_DESTINOS) out.push(pais);
    i += n;
  }
  return out;
}

const masNuevo = (a, b) => ((b?.hecho ?? '') > (a?.hecho ?? '') ? b : a);

/**
 * El camino del grupo (lo deja quien cierra el Triki) tal como llega de fuera, o null si no vale.
 * @returns {{ paradas: Lugar[], por: string, hecho: string }|null}
 */
export function caminoLimpio(c) {
  if (!c || typeof c !== 'object' || typeof c.hecho !== 'string' || !HORA.test(c.hecho) || !MIEMBRO.test(String(c.por ?? ''))) return null;
  const ps = paradasLimpias(c.paradas);
  return ps.length ? { paradas: ps, por: c.por, hecho: c.hecho } : null;
}

/**
 * Lo que cada miembro ha llevado a su mapa, tal como llega de fuera: solo miembros del grupo y datos con forma.
 * `quitado: true` es que lo quitó de su mapa (se guarda para que gane al fusionar con una copia vieja).
 * @param {any} m
 * @param {(id: string) => boolean} esMiembro
 * @returns {Record<string, { paradas: Lugar[], hecho: string } | { quitado: true, hecho: string }>} `paradas` puede ir vacío
 */
export function mapasLimpios(m, esMiembro) {
  if (!m || typeof m !== 'object' || Array.isArray(m)) return {};
  const out = {};
  for (const [quien, v] of Object.entries(m)) {
    if (!MIEMBRO.test(quien) || !esMiembro(quien) || !v || typeof v.hecho !== 'string' || !HORA.test(v.hecho)) continue;
    if (v.quitado === true) { out[quien] = { quitado: true, hecho: v.hecho }; continue; }
    // Sin paradas también vale: el viaje está en su mapa con sus destinos (SPEC 3.37).
    if (Array.isArray(v.paradas)) out[quien] = { paradas: paradasLimpias(v.paradas), hecho: v.hecho };
  }
  return out;
}

/** Dos copias del camino del grupo: gana la más reciente. */
export const fusionaCamino = (a, b) => masNuevo(a ?? null, b ?? null);

/** Dos copias de los mapas de cada uno: por persona, gana la más reciente. */
export function fusionaMapas(a, b) {
  const out = { ...(a ?? {}) };
  for (const [quien, v] of Object.entries(b ?? {})) out[quien] = masNuevo(out[quien], v);
  return out;
}

