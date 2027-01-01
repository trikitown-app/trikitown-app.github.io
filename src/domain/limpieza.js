// Limpieza de un grupo que llega de fuera (servidor o almacenamiento del dispositivo).
// Cualquier miembro puede escribir el documento del grupo llamando al servidor sin usar la app, así que
// antes de pintarlo se comprueba que los campos que van a la pantalla sin escapar (identificadores,
// colores, categorías, fechas, importes) tienen la forma esperada. Lo que no la tiene se corrige o se quita.
// Los textos libres (nombres, conceptos, mensajes) se escapan al pintarlos; aquí solo se acorta su largo.

import { ticketValido } from './tickets.js?v=0.9.59';
import { fotoValida } from './perfil.js?v=0.9.59';
import { propiasValidas } from './propias.js?v=0.9.59';
import { lugarLimpio } from './mapa.js?v=0.9.59';
import { caminoLimpio, mapasLimpios, destinosLimpios } from './viaje.js?v=0.9.59';
import { MONEDAS } from './monedas.js?v=0.9.59';
import { reglaLimpia } from './repetir.js?v=0.9.59';
import { desdeGuardado, paraGuardar } from './ticket-reparto.js?v=0.9.59';
import { IMPORTE_POSIBLE } from './importe.js?v=0.9.59';
import { txt } from '../lib/idioma.js?v=0.9.59';

const ID = /^[A-Za-z0-9_-]{1,64}$/;
const CODIGO = /^[A-Za-z0-9_-]{6,40}$/;
const FECHA = /^\d{4}-\d{2}-\d{2}$/;
const PAGADO = /^[A-Za-z0-9_-]{1,64}>[A-Za-z0-9_-]{1,64}:\d{1,12}$/;
const COLORES = 7;

/** Categorías que entiende la app ('ia' = la elige la app por el concepto). */
export const CATEGORIAS = ['aloj', 'rest', 'sup', 'taxi', 'visit', 'noche', 'otros', 'ia'];

const esObjeto = (x) => x !== null && typeof x === 'object' && !Array.isArray(x);
const id = (x) => (typeof x === 'string' && ID.test(x) ? x : null);
const texto = (x, largo) => (typeof x === 'string' ? x.slice(0, largo) : '');
const hora = (x) => (typeof x === 'string' && x.length <= 40 && /^[0-9T:.\-+Z]+$/.test(x) ? x : null);
/** Céntimos: entero entre 0 y el máximo; si no, `fuera`. */
const centimos = (x, fuera = 0) => (Number.isInteger(x) && x >= 0 && x <= IMPORTE_POSIBLE ? x : fuera);

/** Un gasto apuntado en otra moneda (SPEC 3.26): moneda de la lista, importe en céntimos y cambio positivo. Si no, null. */
export function originalLimpio(o) {
  if (!esObjeto(o) || typeof o.moneda !== 'string' || !MONEDAS[o.moneda]) return null;
  const importe = centimos(o.importe, -1);
  const cambio = typeof o.cambio === 'number' && Number.isFinite(o.cambio) && o.cambio > 0 && o.cambio < 1e7 ? o.cambio : 0;
  if (importe < 0 || !cambio) return null;
  const limpio = { moneda: o.moneda, importe, cambio, fecha: typeof o.fecha === 'string' && FECHA.test(o.fecha) ? o.fecha : null };
  // Los importes a mano tal como se escribieron, en la moneda del gasto (SPEC 3.26).
  if (esObjeto(o.fijos)) {
    const f = Object.fromEntries(Object.entries(o.fijos).filter(([k, v]) => typeof k === 'string' && k.length <= 64 && centimos(v, -1) >= 0).slice(0, 100));
    if (Object.keys(f).length) limpio.fijos = f;
  }
  return limpio;
}

/** Las líneas del ticket de un gasto (SPEC 3.30), en su forma y solo con miembros del grupo. Si no valen, null: se quitan. */
function lineasLimpias(x, esMiembro) {
  const r = desdeGuardado(x);
  return r && r.gente.every((p) => esMiembro(p)) ? paraGuardar(r) : null;
}

/** De dónde sale que un gasto tenga o no ciudad (SPEC 3.35): puesta o quitada a mano, o que el móvil estaba fuera del viaje. */
const CIUDAD_POR = ['mano', 'fuera'];
/** La ciudad de un gasto en su forma, o null. Un país sin ciudad no vale. */
const conCiudad = (l) => {
  const limpio = lugarLimpio(l);
  return limpio?.ciudad ? limpio : null;
};

/** El gasto de antes de una edición: solo los campos que se comparan, en su forma. Null si no tiene a nadie en el reparto. */
function limpiaFoto(a, esMiembro, categorias, grupo) {
  const participantes = [...new Set(Array.isArray(a.participantes) ? a.participantes.filter(esMiembro) : [])];
  if (!participantes.length) return null;
  const fijos = esObjeto(a.fijos)
    ? Object.fromEntries(Object.entries(a.fijos).filter(([k, v]) => participantes.includes(k) && centimos(v, -1) >= 0))
    : null;
  return {
    concepto: texto(a.concepto, 120),
    importe: centimos(a.importe),
    pagador: a.pagador,
    participantes,
    fijos: fijos && Object.keys(fijos).length ? fijos : null,
    categoria: categorias.includes(a.categoria) ? a.categoria : 'otros',
    ...(a.ticket != null ? { ticket: ticketValido(a.ticket, grupo) } : {}),
    ...(a.original != null ? { original: originalLimpio(a.original) } : {}),
    ...(a.porLineas != null && lineasLimpias(a.porLineas, esMiembro) ? { porLineas: lineasLimpias(a.porLineas, esMiembro) } : {}),
    ...(typeof a.fecha === 'string' && FECHA.test(a.fecha) ? { fecha: a.fecha } : {}), // desde la 0.9.50; con ella va su ciudad
    ...(conCiudad(a.lugar) ? { lugar: conCiudad(a.lugar) } : {}),
    ...(CIUDAD_POR.includes(a.ciudadPor) ? { ciudadPor: a.ciudadPor } : {}),
  };
}

/**
 * Devuelve una copia del grupo con sus campos en la forma esperada, o null si no se puede usar.
 * Conserva los campos que no conoce (como los propios del dispositivo), porque no se pintan.
 * @param {any} g
 * @param {string[]} [categorias]
 */
export function limpiaGrupo(g, categorias = CATEGORIAS) {
  if (!esObjeto(g) || !id(g.id)) return null;
  const base = categorias;
  const propias = propiasValidas(g.categorias); // las escritas a mano en el grupo (SPEC 3.3)
  categorias = [...base, ...propias.map((p) => p.id)];

  const vistos = new Set();
  const miembros = (Array.isArray(g.miembros) ? g.miembros : [])
    .filter((m) => esObjeto(m) && id(m.id) && !vistos.has(m.id) && vistos.add(m.id))
    .map((m) => {
      const color = Number.isInteger(m.color) && m.color >= 1 && m.color <= COLORES ? m.color : 1;
      const limpio = { ...m, nombre: texto(m.nombre, 40) || txt('Sin nombre'), color };
      if (typeof m.avatar === 'string' && m.avatar.length <= 16) limpio.avatar = m.avatar;
      else delete limpio.avatar;
      if (fotoValida(m.foto)) limpio.foto = m.foto; // foto de perfil (SPEC 3.24): ruta del almacén o foto local
      else delete limpio.foto;
      return limpio;
    });
  const esMiembro = (x) => (typeof x === 'string' && vistos.has(x) ? x : null);

  const gastos = (Array.isArray(g.gastos) ? g.gastos : [])
    .filter((x) => esObjeto(x) && id(x.id) && esMiembro(x.pagador))
    .map((x) => {
      const participantes = [...new Set(Array.isArray(x.participantes) ? x.participantes.filter(esMiembro) : [])];
      const fijos = esObjeto(x.fijos)
        ? Object.fromEntries(Object.entries(x.fijos).filter(([k, v]) => participantes.includes(k) && centimos(v, -1) >= 0))
        : null;
      const r = x.revision;
      let revision = null;
      if (esObjeto(r) && esMiembro(r.autor) && r.tipo === 'edicion') {
        // Edición en revisión (SPEC 3.6): el gasto de antes viaja dentro y se limpia igual que un gasto.
        const a = r.antes;
        const antes = esObjeto(a) && esMiembro(a.pagador) ? limpiaFoto(a, esMiembro, categorias, g.id) : null;
        revision = antes ? { tipo: 'edicion', autor: r.autor, antes } : null;
      } else if (esObjeto(r) && esMiembro(r.autor)) {
        // Petición de revisión de antes del 10/12/2026.
        revision = { autor: r.autor, mensaje: texto(r.mensaje, 300), quitar: esMiembro(r.quitar), importe: centimos(r.importe, null) || null };
        for (const k of ['mensaje', 'quitar', 'importe']) if (!(k in r)) delete revision[k];
      }
      const limpio = {
        ...x,
        concepto: texto(x.concepto, 120),
        importe: centimos(x.importe),
        participantes,
        fijos: fijos && Object.keys(fijos).length ? fijos : null,
        categoria: categorias.includes(x.categoria) ? x.categoria : 'otros',
        fecha: typeof x.fecha === 'string' && FECHA.test(x.fecha) ? x.fecha : (hora(x.creado) ?? '2000-01-01').slice(0, 10),
        editado: x.editado === true,
        eliminado: x.eliminado === true,
        revision,
      };
      if (x.ticket !== undefined) limpio.ticket = ticketValido(x.ticket, g.id); // la foto del ticket (SPEC 3.3)
      if (x.original !== undefined) limpio.original = originalLimpio(x.original); // pagado en otra moneda (SPEC 3.26)
      if (x.porLineas !== undefined) { // las líneas del ticket (SPEC 3.30)
        const l = lineasLimpias(x.porLineas, esMiembro);
        if (l) limpio.porLineas = l;
        else delete limpio.porLineas;
      }
      if (x.lugar !== undefined) limpio.lugar = conCiudad(x.lugar); // la ciudad del gasto (SPEC 3.35): país en dos letras y ciudad
      if (x.ciudadPor !== undefined && !CIUDAD_POR.includes(x.ciudadPor)) delete limpio.ciudadPor;
      if (x.repite !== undefined) limpio.repite = id(x.repite); // sale de un gasto que se repite (grupos Casa)
      if (x.catIA !== undefined) limpio.catIA = base.includes(x.catIA) && x.catIA !== 'ia' ? x.catIA : 'otros'; // la automática no usa las propias
      for (const k of ['creado', 'modificado', 'revisado', 'ciudadHora']) if (x[k] !== undefined) limpio[k] = hora(x[k]);
      for (const k of ['fijos', 'revision', 'editado', 'eliminado']) if (!(k in x)) delete limpio[k]; // no se añaden campos que no estaban
      // Deuda saldada (SPEC 3.5): solo vale `true` y con una sola persona que cobra; si no, es un gasto normal.
      if ('saldada' in x && !(x.saldada === true && participantes.length === 1)) delete limpio.saldada;
      if ('invita' in x && !(x.invita === true && limpio.saldada)) delete limpio.invita; // «Invito yo»: solo en una deuda saldada
      return limpio;
    })
    .filter((x) => x.participantes.length > 0); // sin nadie entre quien repartir no se puede usar

  const historial = (Array.isArray(g.historial) ? g.historial : [])
    .filter((h) => esObjeto(h) && typeof h.tipo === 'string' && /^[a-z-]{1,30}$/.test(h.tipo))
    .map((h) => {
      const limpio = {
        ...h,
        id: id(h.id),
        autor: id(h.autor),
        gasto: id(h.gasto),
        concepto: h.concepto == null ? null : texto(h.concepto, 120),
        antes: h.antes == null ? null : centimos(h.antes, null),
        despues: h.despues == null ? null : centimos(h.despues, null),
        nota: h.nota == null ? null : texto(h.nota, 300),
        hora: hora(h.hora),
      };
      if (h.quitar !== undefined) limpio.quitar = id(h.quitar);
      if (h.miembro !== undefined) limpio.miembro = id(h.miembro); // a quién le ha tocado en la ruleta
      if (h.invita !== undefined) limpio.invita = h.invita === true;
      if (h.pago !== undefined) limpio.pago = esObjeto(h.pago) ? { de: id(h.pago.de), a: id(h.pago.a) } : null;
      for (const k of ['id', 'autor', 'gasto', 'concepto', 'antes', 'despues', 'nota', 'hora']) if (!(k in h)) delete limpio[k];
      return limpio;
    });

  const limpio = {
    ...g,
    nombre: texto(g.nombre, 60) || txt('Grupo'),
    codigo: typeof g.codigo === 'string' && CODIGO.test(g.codigo) ? g.codigo : null,
    creador: id(g.creador),
    miembros,
    gastos,
    historial,
    pagados: (Array.isArray(g.pagados) ? g.pagados : []).filter((p) => typeof p === 'string' && PAGADO.test(p)),
  };
  // Icono del grupo (SPEC 3.19): un emoji; se escapa al pintarlo.
  if (typeof g.icono === 'string' && g.icono && g.icono.length <= 16) limpio.icono = g.icono;
  else delete limpio.icono;
  // Lugar del grupo (SPEC 3.21): el país, dos letras; la ciudad se escapa al pintarla.
  if (lugarLimpio(g.lugar)) limpio.lugar = lugarLimpio(g.lugar);
  else delete limpio.lugar;
  // Moneda del grupo (SPEC 3.25): una de la lista; si no, se queda en euros.
  if ('moneda' in g) limpio.moneda = MONEDAS[g.moneda] ? g.moneda : 'EUR';
  if ('yo' in g) limpio.yo = esMiembro(g.yo);
  if ('categorias' in g) limpio.categorias = propias;
  // Modo del Triki (SPEC 3.37): «casa» o «plan»; sin tipo, Viaje.
  if (g.tipo === 'casa' || g.tipo === 'plan') limpio.tipo = g.tipo;
  else delete limpio.tipo;
  // Destinos del viaje (SPEC 3.37): países en dos letras. Vacío es «ninguno», también si el Triki tenía lugar.
  if (Array.isArray(g.destinos)) limpio.destinos = destinosLimpios(g.destinos);
  else delete limpio.destinos;
  // Gastos que se repiten (solo en Casa): cada regla, en su forma; las que no sirven se quitan.
  if ('repetidos' in g) {
    const ids = new Set();
    limpio.repetidos = (Array.isArray(g.repetidos) ? g.repetidos : []).map((r) => reglaLimpia(r, esMiembro, categorias)).filter((r) => r && !ids.has(r.id) && ids.add(r.id)).slice(0, 50);
  }
  // Llevar el viaje al mapa (SPEC 3.36): el camino que deja quien cierra y lo que cada uno lleva a su mapa.
  if ('camino' in g) {
    const c = caminoLimpio(g.camino);
    if (c && esMiembro(c.por)) limpio.camino = c;
    else delete limpio.camino;
  }
  if ('mapas' in g) limpio.mapas = mapasLimpios(g.mapas, (x) => !!esMiembro(x));
  for (const k of ['codigo', 'creador']) if (!(k in g)) delete limpio[k];
  return limpio;
}
