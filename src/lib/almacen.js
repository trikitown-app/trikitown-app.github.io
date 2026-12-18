// Almacén de datos. Es la única puerta a los datos para las pantallas.
// Todo se lee y se escribe primero en este dispositivo (localStorage), al instante; después se
// sincroniza con la base de datos compartida (nube.js) para que el resto del grupo lo vea.
import { esSaldada, nuevaSaldada, pagoDe, convierteMarcas } from '../domain/saldadas.js?v=0.9.18';
import { monedaValida } from '../domain/monedas.js?v=0.9.18';
import { saldos, pagosMinimos, clavePago, propuesta, fijosValidos, comparaEdicion as comparaCampos, CAMPOS_EDICION, partes } from '../domain/saldos.js?v=0.9.18';
import { mismasLineas } from '../domain/ticket-reparto.js?v=0.9.18';
export { propuesta };

/**
 * Antes y después de una edición (SPEC 3.6), con las líneas del ticket (3.30): `lineas` es [había, hay] si cambiaron.
 * Las líneas se comparan aquí y no en saldos.js, que tiene una copia idéntica en el servidor.
 */
export function comparaEdicion(antes, ahora) {
  const c = comparaCampos(antes, ahora);
  const lineas = mismasLineas(antes.porLineas, ahora.porLineas) ? null : [!!antes.porLineas, !!ahora.porLineas];
  return { ...c, lineas, hay: c.hay || !!lineas };
}
import { fusiona } from '../domain/fusion.js?v=0.9.18';
import { lugarLimpio, mismoLugar, recuerdoLimpio } from '../domain/mapa.js?v=0.9.18';
import { limpiaGrupo } from '../domain/limpieza.js?v=0.9.18';
import * as N from './nube.js?v=0.9.18';
import { categoriaPorReglas, CATS } from './categorias.js?v=0.9.18';
import { buscaOAnade, propiasValidas } from '../domain/propias.js?v=0.9.18';
import { grupoDemo } from './demo.js?v=0.9.18';
import { hoy } from './fechas.js?v=0.9.18';
import { fechasEntre, cadaValido, textoRegla } from '../domain/repetir.js?v=0.9.18';
import { txt } from './idioma.js?v=0.9.18';

const CLAVE = 'trikitown-v1';
const VACIO = () => ({ version: 1, grupos: [], ajustes: {} });

const disco = (() => {
  try {
    return globalThis.localStorage ?? null;
  } catch {
    return null;
  }
})();

function lee() {
  try {
    const o = JSON.parse(disco?.getItem(CLAVE) ?? 'null');
    // Los grupos se limpian también aquí: pueden venir de una versión anterior que no limpiaba (ver limpieza.js).
    return o?.version === 1 && Array.isArray(o.grupos) ? { ...VACIO(), ...o, grupos: o.grupos.map((g) => limpiaGrupo(g)).filter(Boolean) } : VACIO();
  } catch {
    return VACIO();
  }
}

let E = lee();
const oyentes = new Set();

// Otra pestaña de este mismo navegador ha cambiado algo: se relee y se avisa a la interfaz.
const canal = typeof window !== 'undefined' && 'BroadcastChannel' in window ? new BroadcastChannel(CLAVE) : null;
canal?.addEventListener('message', () => {
  E = lee();
  for (const f of oyentes) f();
});

function guardaLocal() {
  try {
    disco?.setItem(CLAVE, JSON.stringify(E));
  } catch {
    /* sin sitio o en modo privado: los datos siguen en memoria hasta cerrar */
  }
  canal?.postMessage(1);
}

// ---------- Sincronización con la nube ----------

const ES_UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-/i;
/** ¿Este grupo se comparte? El de ejemplo no, ni los que han perdido su enlace (`suelto`). */
const enNube = (g) => N.activa && ES_UUID.test(g.id) && !g.suelto;
/** ¿El grupo se comparte por el servidor? Si no (el ejemplo), sus fotos van dentro del grupo (SPEC 3.3). */
export const enLaNube = (g) => enNube(g);
/** Un grupo que llega del servidor, ya limpio (cualquier miembro puede escribir en él sin usar la app). Null si no se puede usar. */
function desdeNube(r) {
  const datos = r ? limpiaGrupo(r.datos) : null;
  return datos ? { ...r, datos } : null;
}

/** Lo que viaja al servidor: el grupo sin lo que es propio de este dispositivo. */
function paraNube(g) {
  const { yo, v, sucio, suelto, yoNube, ...resto } = g;
  return resto;
}

// Texto de cada grupo tal como está en el servidor, para saber cuáles tienen cambios sin subir.
const subido = new Map();
for (const g of E.grupos) if (!g.sucio) subido.set(g.id, JSON.stringify(paraNube(g)));
// Lo que ya está en este dispositivo se convierte al arrancar (sin red también); lo compartido queda pendiente de subir.
// Grupos cuya subida pendiente es solo esa conversión: se suben sin avisar a nadie (pedido por Luis, 14/12/2026).
const callados = new Map(); // grupo → entradas de historial al convertir
{
  let algo = false;
  for (const g of E.grupos) {
    const limpio = !g.sucio;
    if (!convierte(g)) continue;
    algo = true;
    if (!enNube(g)) continue;
    g.sucio = true;
    if (limpio) callados.set(g.id, g.historial.length);
  }
  if (algo) guardaLocal();
}
let falloNube = false;
let reloj = null;
/** Nombres de los grupos que han desaparecido porque alguien los eliminó, hasta que la pantalla lo avisa. */
let idos = [];

/** Quita un grupo de este dispositivo, con todo lo que se guarda aparte sobre él. */
function olvida(gid) {
  E.grupos = E.grupos.filter((g) => g.id !== gid);
  if (E.ajustes.archivados?.[gid]) delete E.ajustes.archivados[gid];
  subido.delete(gid);
  callados.delete(gid);
}

/** Guarda en el dispositivo y deja programada la subida de lo que haya cambiado. */
function guarda() {
  for (const g of E.grupos) if (enNube(g) && subido.get(g.id) !== JSON.stringify(paraNube(g))) g.sucio = true;
  guardaLocal();
  if (!N.activa) return;
  clearTimeout(reloj);
  reloj = setTimeout(sincroniza, 500);
}

/** Pone en un grupo local lo que hay en el servidor, conservando quién soy. */
function ponRemoto(l, r, miembro) {
  const yo = l.yo ?? miembro ?? null;
  for (const k of Object.keys(l)) delete l[k];
  Object.assign(l, r.datos, { yo, v: r.version, yoNube: miembro ?? null });
  subido.set(l.id, JSON.stringify(paraNube(l)));
}

/** Mezcla un grupo local con cambios sin subir con lo que hay en el servidor. Queda pendiente de subir. */
function mezcla(l, r) {
  const { yo, yoNube } = l;
  const junto = fusiona({ ...paraNube(l), yo }, r.datos);
  for (const k of Object.keys(l)) delete l[k];
  Object.assign(l, junto, { yo, yoNube, v: r.version, sucio: true });
  recalculaPagos(l);
}

// Hasta que no se sabe si hay una sesión guardada no se abre otra: se espera a `lista`.
let lista = Promise.resolve();

async function pasada() {
  await lista;
  if (!N.usuario() && !E.grupos.some(enNube)) return; // ni sesión que leer ni nada que subir
  await N.asegura();
  const remotos = (await N.trae()).map(desdeNube).filter(Boolean);
  const vistos = new Set(remotos.map((r) => r.id));

  // 1. Lo del servidor llega al dispositivo.
  for (const r of remotos) {
    const l = grupo(r.id);
    if (!l) E.grupos.push({ ...r.datos, yo: r.miembro ?? null, v: r.version, yoNube: r.miembro ?? null });
    else if (!l.sucio) {
      if (l.v !== r.version || l.yoNube !== (r.miembro ?? null)) ponRemoto(l, r, r.miembro);
    } else if (l.v !== r.version) mezcla(l, r);
    if (!subido.has(r.id)) subido.set(r.id, JSON.stringify(r.datos));
  }

  // 2. Grupos de este dispositivo que esta sesión no tiene en el servidor.
  const fuera = [];
  for (const l of E.grupos.filter((g) => enNube(g) && !vistos.has(g.id))) {
    const estado = l.v == null ? null : await N.estado(l.id);
    if (estado) {
      // Alguien lo ha eliminado para todos, o salí de él en otro dispositivo (SPEC 3.19): aquí también desaparece.
      fuera.push(l.id);
      if (estado === 'eliminado') idos.push(l.nombre);
    } else if (l.v == null) {
      // Nunca se subió (creado sin conexión o con una versión anterior de la app).
      const texto = JSON.stringify(paraNube(l));
      l.v = await N.crea(JSON.parse(texto), l.yo);
      l.yoNube = l.yo;
      subido.set(l.id, texto);
      l.sucio = JSON.stringify(paraNube(l)) !== texto;
    } else {
      // Se subió con otra sesión (por ejemplo como invitado, antes de entrar con cuenta): se entra con su enlace.
      const r = desdeNube(await N.entra(l.codigo, l.yo));
      if (!r) l.suelto = true;
      else if (l.sucio) mezcla(l, r);
      else ponRemoto(l, r, r.miembro);
    }
  }
  fuera.forEach(olvida);

  // Los pagos marcados con versiones anteriores pasan a deudas saldadas y suben con lo demás.
  for (const l of E.grupos) {
    const limpio = !l.sucio;
    if (!convierte(l) || !enNube(l)) continue;
    l.sucio = true;
    if (limpio) callados.set(l.id, l.historial.length); // solo sube la conversión: no hay nada que avisar
  }

  // 3. Lo cambiado aquí sube al servidor.
  for (const l of E.grupos.filter((g) => enNube(g) && g.v != null)) {
    if (l.yo && l.yo !== l.yoNube) {
      await N.soy(l.id, l.yo);
      l.yoNube = l.yo;
    }
    for (let intento = 0; l.sucio && intento < 3; intento++) {
      const texto = JSON.stringify(paraNube(l));
      const version = await N.guarda(JSON.parse(texto), l.v);
      if (version > 0) {
        l.v = version;
        subido.set(l.id, texto);
        const callado = callados.get(l.id) === JSON.parse(texto).historial.length; // si además hay algo nuevo, sí se avisa
        callados.delete(l.id);
        if (!callado) N.avisa(l.id); // los demás miembros reciben un aviso en el móvil (SPEC 3.12)
        l.sucio = JSON.stringify(paraNube(l)) !== texto; // por si se ha tocado mientras subía
      } else {
        const r = desdeNube(await N.uno(l.id)); // alguien escribió antes: se mezcla y se reintenta
        if (!r) break;
        mezcla(l, r);
      }
    }
  }
  await pasaRecuerdos();
  falloNube = false;
  guardaLocal();
  for (const f of oyentes) f();
}

let enMarcha = null;
let otraVez = false;
/** Trae lo nuevo del servidor y sube lo pendiente. Si ya hay una pasada en curso, encadena otra. */
export function sincroniza() {
  if (!N.activa) return Promise.resolve();
  if (enMarcha) {
    otraVez = true;
    return enMarcha;
  }
  enMarcha = pasada()
    .catch(() => {
      falloNube = true; // sin conexión o servidor caído: lo pendiente sigue marcado y se reintenta
    })
    .finally(() => {
      enMarcha = null;
      if (otraVez) {
        otraVez = false;
        sincroniza();
      }
    });
  return enMarcha;
}

/**
 * Enciende la nube: recupera la sesión, sincroniza y se queda escuchando cambios.
 * @param {(evento: string) => void} alCambiarSesion aviso para la interfaz (entrar, salir, contraseña nueva…)
 */
export async function conecta(alCambiarSesion) {
  if (!N.activa) return;
  lista = N.inicia((evento, otraPersona) => {
    if (otraPersona && N.usuario()) sincroniza();
    alCambiarSesion(evento);
  }).catch(() => null);
  await lista;
  N.escucha(sincroniza);
  addEventListener('online', sincroniza);
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && sincroniza());
  await sincroniza();
}

/** Estado de la nube para la pantalla de ajustes. */
export const nube = () => ({ activa: N.activa, usuario: N.usuario(), pendiente: E.grupos.some((g) => enNube(g) && (g.sucio || g.v == null)), fallo: falloNube });

/** Abre un grupo que este dispositivo no conoce a partir del código de su enlace. Devuelve el grupo o null. */
export async function traePorCodigo(codigo) {
  if (!N.activa) return null;
  await lista;
  await N.asegura();
  const r = desdeNube(await N.entra(codigo, null));
  if (!r) return null;
  const l = grupo(r.id);
  if (l) ponRemoto(l, r, r.miembro);
  else {
    E.grupos.unshift({ ...r.datos, yo: r.miembro ?? null, v: r.version, yoNube: r.miembro ?? null });
    subido.set(r.id, JSON.stringify(r.datos));
  }
  guardaLocal();
  return grupo(r.id);
}

/** Sube lo pendiente (para que los demás no pierdan nada) y borra la cuenta en el servidor. */
export async function borraCuenta() {
  await sincroniza();
  return N.borraCuenta();
}

/** Cierra la sesión: sube lo pendiente y quita de este dispositivo los grupos compartidos. */
export async function cierraSesion() {
  await sincroniza();
  await N.sal();
  E.grupos = E.grupos.filter((g) => !(enNube(g) && g.v != null));
  E.ajustes.recuerdos = recuerdos().filter((r) => !r.nube); // los de la cuenta vuelven al entrar
  E.ajustes.recuerdosQuitados = [];
  guardaLocal();
}

const nuevoId = () => crypto.randomUUID();
/** Id de una categoría propia: p- y 10 letras o cifras. */
export const idPropia = () => `p-${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
const ALFABETO = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
/** Código de enlace: 12 caracteres al azar, sin letras que se confundan. */
function codigoNuevo() {
  const b = crypto.getRandomValues(new Uint8Array(12));
  return [...b].map((x) => ALFABETO[x % ALFABETO.length]).join('');
}

// ---------- Lectura ----------

/** Avisa cuando los datos cambian desde fuera de esta pestaña. Devuelve la función para dejar de escuchar. */
export const suscribe = (f) => (oyentes.add(f), () => oyentes.delete(f));
export const grupos = () => E.grupos;
export const grupo = (id) => E.grupos.find((g) => g.id === id) ?? null;
export const porCodigo = (codigo) => E.grupos.find((g) => g.codigo === codigo) ?? null;
export const ajuste = (clave) => E.ajustes[clave];

export const miembro = (g, id) => g.miembros.find((m) => m.id === id) ?? { id, nombre: txt('Alguien'), color: 1 };
/** Nombre para mostrar: "Tú" si soy yo. */
export const quien = (g, id) => (id === g.yo ? txt('Tú') : miembro(g, id).nombre);
/** Categoría efectiva de un gasto: la elegida a mano o la asignada automáticamente. */
// La categoría automática se calcula del concepto al mostrar (SPEC 4, regla 6): si mejoran las reglas, mejoran los gastos
// ya apuntados. `catIA` se sigue guardando para las versiones anteriores de la app.
const automaticas = new Map();
function automatica(concepto) {
  if (!automaticas.has(concepto)) automaticas.set(concepto, categoriaPorReglas(concepto));
  return automaticas.get(concepto);
}
export const catDe = (gasto) => (gasto.categoria === 'ia' ? automatica(gasto.concepto) : gasto.categoria);

/** Saldos y pagos mínimos del grupo, con la marca de cuáles están hechos. */
export function cuentas(g) {
  const s = saldos(g.miembros.map((m) => m.id), g.gastos);
  const vivos = g.gastos.filter((x) => !x.eliminado && !esSaldada(x));
  // Deudas saldadas (SPEC 3.5): los pagos ya hechos. No cuentan como gastos.
  const saldadas = g.gastos.filter((x) => !x.eliminado && esSaldada(x)).sort((a, b) => (a.creado < b.creado ? -1 : 1));
  const pagos = [
    ...pagosMinimos(s.saldo, s.orden).map((p) => ({ ...p, clave: clavePago(p), hecho: false })),
    ...saldadas.map((x) => ({ ...pagoDe(x), clave: `ds:${x.id}`, hecho: true, gasto: x.id })),
  ];
  return { ...s, pagos, vivos, saldadas };
}

/** ¿Soy quien creó el grupo? Solo esa persona le cambia el nombre o el icono y lo elimina para todos (SPEC 3.19). */
export const soyCreador = (g) => !!g?.yo && g.yo === g.creador;

/** Grupos que han desaparecido de aquí porque alguien los eliminó: devuelve sus nombres, una sola vez. */
export function recienEliminados() {
  const nombres = idos;
  idos = [];
  return nombres;
}

/** El grupo de ejemplo (el viaje a la India): vive solo en este dispositivo y nunca se sube. */
export const esEjemplo = (g) => String(g?.id ?? '').startsWith('demo-');
/** Dónde es un grupo, para el mapa (SPEC 3.21): { pais, ciudad? } o null. Un ejemplo cargado antes de que hubiera mapa sale en la India. */
export const lugarDe = (g) => g?.lugar ?? (esEjemplo(g) ? { pais: 'IN', ciudad: 'Delhi' } : null);

// ---------- Archivados ----------
// Archivar es una marca personal de este dispositivo (SPEC 3.11): no toca los datos del grupo.
// Se guarda la hora en que se archivó para saber si después otra persona ha cambiado gastos.

const CAMBIOS_DE_GASTO = new Set(['alta', 'edicion', 'borrado', 'restauracion', 'revision', 'cambio-aceptado']); // 'revision': peticiones de antes del 10/12/2026
export const archivado = (g) => !!E.ajustes.archivados?.[g.id];

/** Grupos archivados en los que otra persona ha cambiado gastos desde entonces: vuelven a activos. Devuelve sus nombres. */
export function despiertaArchivados() {
  const a = E.ajustes.archivados;
  if (!a) return [];
  const vuelven = [];
  for (const [gid, hora] of Object.entries(a)) {
    const g = grupo(gid);
    if (g?.historial?.some((h) => h.hora > hora && h.autor !== g.yo && CAMBIOS_DE_GASTO.has(h.tipo))) {
      delete a[gid];
      vuelven.push(g.nombre);
    }
  }
  if (vuelven.length) guardaLocal();
  return vuelven;
}

// ---------- Deshacer ----------

export const instantanea = () => JSON.stringify(E);
export function restaura(texto) {
  const ahora = new Map(E.grupos.map((g) => [g.id, g]));
  E = JSON.parse(texto);
  // La foto es de antes de subir: se conserva la versión del servidor que se conoce ahora.
  for (const g of E.grupos) {
    const a = ahora.get(g.id);
    if (a?.v != null) Object.assign(g, { v: a.v, yoNube: a.yoNube });
  }
  guarda();
}

// ---------- Escritura ----------

export function ponAjuste(clave, valor) {
  E.ajustes[clave] = valor;
  guarda();
}

/** Archiva o desarchiva un grupo para quien usa este dispositivo. */
export function archiva(gid, si) {
  const a = { ...(E.ajustes.archivados ?? {}) };
  if (si) a[gid] = new Date().toISOString();
  else delete a[gid];
  E.ajustes.archivados = a;
  guardaLocal();
}

/** Quita el grupo de ejemplo de este dispositivo. Solo el de ejemplo: los compartidos no se borran desde aquí. */
export function quitaEjemplo(gid) {
  if (!esEjemplo(grupo(gid))) return;
  E.grupos = E.grupos.filter((g) => g.id !== gid);
  if (E.ajustes.archivados?.[gid]) delete E.ajustes.archivados[gid];
  guardaLocal();
}

// ---------- Recuerdos del mapa (SPEC 3.22) ----------
// Un grupo eliminado «solo de la lista» se queda en el mapa de quien lo eliminó: nombre, icono, país,
// ciudad y lo que gastó. Se guarda aquí y, con sesión, en la tabla `recuerdos`, que solo ve su dueño.
// `nube`: ya está en el servidor. Los borrados esperan en `recuerdosQuitados` hasta poder borrarse allí.

/** @returns {{ id: string, nombre: string, icono?: string, pais: string, ciudad?: string, mio: number, nube?: boolean }[]} */
export const recuerdos = () => E.ajustes.recuerdos ?? [];

/** Quita un recuerdo del mapa, aquí y en el servidor. */
export function quitaRecuerdo(id) {
  const r = recuerdos().find((x) => x.id === id);
  if (!r) return;
  E.ajustes.recuerdos = recuerdos().filter((x) => x.id !== id);
  if (r.nube) E.ajustes.recuerdosQuitados = [...new Set([...(E.ajustes.recuerdosQuitados ?? []), id])];
  guarda();
}

/** Sube los recuerdos nuevos, borra los quitados y trae los de otros dispositivos. Si falla, se reintenta en la siguiente pasada. */
async function pasaRecuerdos() {
  try {
    for (const id of [...(E.ajustes.recuerdosQuitados ?? [])]) {
      await N.borraRecuerdo(id);
      E.ajustes.recuerdosQuitados = E.ajustes.recuerdosQuitados.filter((x) => x !== id);
    }
    for (const r of recuerdos().filter((x) => !x.nube)) {
      const { nube, id, ...datos } = r;
      await N.guardaRecuerdo(id, datos);
      r.nube = true;
    }
    const remotos = (await N.traeRecuerdos()).map((x) => recuerdoLimpio(x.id, x.datos)).filter(Boolean);
    const quitados = new Set(E.ajustes.recuerdosQuitados ?? []);
    const vistos = new Set(remotos.map((r) => r.id));
    // Los subidos que ya no están se borraron desde otro dispositivo; los que faltan aquí llegan.
    const mios = recuerdos().filter((r) => !r.nube || vistos.has(r.id));
    const tengo = new Set(mios.map((r) => r.id));
    E.ajustes.recuerdos = [...mios, ...remotos.filter((r) => !tengo.has(r.id) && !quitados.has(r.id)).map((r) => ({ ...r, nube: true }))];
  } catch {
    /* sin conexión o la tabla aún no existe: se queda todo pendiente */
  }
}

/** Vacía este dispositivo. Los grupos compartidos siguen en el servidor para el resto de personas. */
export function borraTodo() {
  E = VACIO();
  subido.clear();
  guardaLocal();
}

/** El historial solo crece: cada entrada lleva autor y hora. `extra`: datos propios de algunos tipos (el pago). */
function anota(g, tipo, gasto, antes = null, despues = null, nota = null, extra = {}) {
  const hora = new Date().toISOString();
  if (gasto) gasto.modificado = hora; // para saber qué cambio es el más reciente al fusionar dos copias
  g.historial.push({ id: nuevoId(), autor: g.yo, tipo, gasto: gasto?.id ?? null, concepto: gasto?.concepto ?? null, antes, despues, nota, hora, ...extra });
}

/**
 * Pasa a deudas saldadas los pagos marcados con versiones anteriores (SPEC 3.5). No anota nada en el historial,
 * así que no avisa a nadie. Devuelve si ha cambiado algo.
 */
function convierte(g) {
  if (!g.pagados?.length) return false;
  g.gastos.push(...convierteMarcas(g, (h) => hoy(new Date(h)), new Date().toISOString()));
  g.pagados = [];
  return true;
}

/** Al cambiar un gasto los pagos se recalculan: solo siguen marcados los que siguen existiendo tal cual. */
function recalculaPagos(g) {
  const s = saldos(g.miembros.map((m) => m.id), g.gastos);
  const vigentes = new Set(pagosMinimos(s.saldo, s.orden).map(clavePago));
  g.pagados = g.pagados.filter((c) => vigentes.has(c));
}

/** Carga (o recarga) el grupo de ejemplo. Con `invitado`, sin elegir todavía quién soy. */
export function cargaDemo({ invitado = false } = {}) {
  const g = grupoDemo();
  for (const x of g.gastos) x.catIA = categoriaPorReglas(x.concepto);
  if (invitado) g.yo = null;
  else ponFotoEn(g); // mi foto de perfil va dentro del grupo de ejemplo (SPEC 3.24)
  E.grupos = [g, ...E.grupos.filter((x) => !esEjemplo(x))]; // también quita un ejemplo anterior (el de Lisboa)
  guarda();
  return g.id;
}

/** Quien usa este dispositivo cambia su avatar en un grupo. Vacío vuelve a la inicial. */
export function ponAvatar(gid, avatar) {
  const g = grupo(gid);
  const yo = g?.miembros.find((m) => m.id === g.yo);
  if (!yo) return;
  yo.avatar = avatar || null;
  guarda();
}

/**
 * Mi foto de perfil tal como va en un grupo (SPEC 3.24): la ruta del almacén en los compartidos y la foto
 * misma en los que solo viven en el móvil (el de ejemplo). null si no tengo.
 */
function miFotoPara(g) {
  const f = E.ajustes.miFoto;
  return (enNube(g) ? f?.ruta : f?.datos) ?? null;
}

/** Pone mi foto en el miembro que soy de un grupo, o la quita. Devuelve si ha cambiado. */
function ponFotoEn(g) {
  const yo = g.miembros.find((m) => m.id === g.yo);
  const f = miFotoPara(g);
  if (!yo || (yo.foto ?? null) === f) return false;
  if (f) yo.foto = f;
  else delete yo.foto;
  return true;
}

/**
 * Cambia mi foto de perfil (o la quita, con null) y la pone en todos mis grupos.
 * Es un cambio de aspecto: sube sin avisar a nadie al móvil.
 * @param {{ ruta: string|null, datos: string|null }|null} foto
 */
export function ponMiFoto(foto) {
  E.ajustes.miFoto = foto?.ruta || foto?.datos ? foto : null;
  for (const g of E.grupos) {
    const limpio = enNube(g) && !g.sucio && subido.get(g.id) === JSON.stringify(paraNube(g));
    if (ponFotoEn(g) && limpio) callados.set(g.id, g.historial.length);
  }
  guarda();
}

/** @param {{ nombre: string, yo: string, otros: string[], avatar?: string|null, icono?: string|null, lugar?: {pais: string, ciudad?: string}|null }} datos `avatar`: el de quien crea el grupo; `icono`: el del grupo; `lugar`: dónde es, para el mapa (SPEC 3.21) */
/** La moneda del grupo (SPEC 3.25); los grupos de antes, en euros. */
export const monedaDe = (g) => monedaValida(g?.moneda);
/** ¿Tiene algún gasto sin eliminar? Las deudas saldadas también cuentan: van en su moneda. */
export const conGastos = (g) => (g?.gastos ?? []).some((x) => !x.eliminado);

export function creaGrupo({ nombre, yo, otros, avatar = null, icono = null, lugar = null, moneda = 'EUR', tipo = 'viaje' }) {
  const miembros = [yo, ...otros].map((n, i) => ({ id: nuevoId(), nombre: n, color: (i % 7) + 1, avatar: i === 0 ? avatar : null }));
  const g = {
    id: nuevoId(),
    nombre,
    codigo: codigoNuevo(),
    moneda: monedaValida(moneda),
    creado: new Date().toISOString(),
    creador: miembros[0].id,
    yo: miembros[0].id,
    miembros,
    gastos: [],
    pagados: [],
    historial: [],
  };
  if (icono) g.icono = icono;
  if (lugarLimpio(lugar)) g.lugar = lugarLimpio(lugar);
  if (tipo === 'casa') Object.assign(g, { tipo: 'casa', repetidos: [] });
  ponFotoEn(g);
  anota(g, 'grupo', null, null, otros.length);
  E.grupos.unshift(g);
  guarda();
  return g.id;
}

const ORIGENES = { tricount: 'Tricount', splitwise: 'Splitwise' };

/**
 * Crea un Triki con un grupo traído de otra app (ver domain/importa.js), con todos sus gastos en su fecha.
 * Los saldos quedan como en la app de origen. `tipo` lo elige quien importa (Viaje o Casa). En Casa, los `fijos`
 * se siguen apuntando solos desde el último (los de importe variable, cuando alguien diga cuánto han sido).
 * @param {{ origen: string, nombre: string, moneda: string, personas: string[], gastos: any[] }} b el borrador
 * @param {{ yo: string, tipo?: 'viaje'|'casa', fijos?: any[], avatar?: string|null }} opciones `yo`: el nombre de quien importa
 * @returns {string} el id del grupo
 */
export function importaGrupo(b, { yo, tipo = 'viaje', fijos = [], avatar = null }) {
  const ahora = new Date().toISOString();
  const miembros = b.personas.map((n, i) => ({ id: nuevoId(), nombre: n, color: (i % 7) + 1, avatar: n === yo ? avatar : null }));
  const id = Object.fromEntries(miembros.map((m) => [m.nombre, m.id]));
  const orden = miembros.map((m) => m.id);
  const yoId = id[yo] ?? miembros[0].id;
  const g = {
    id: nuevoId(), nombre: String(b.nombre).trim().slice(0, 60) || txt('Grupo importado'), codigo: codigoNuevo(), moneda: monedaValida(b.moneda),
    creado: ahora, creador: yoId, yo: yoId, miembros, gastos: [], pagados: [], historial: [],
  };
  if (b.icono) g.icono = b.icono;
  for (const x of b.gastos) {
    const participantes = Object.keys(x.partes).map((n) => id[n]);
    if (x.tipo === 'pago') {
      g.gastos.push(nuevaSaldada({ id: nuevoId(), de: id[x.pagador], a: participantes[0], importe: x.importe, fecha: x.fecha, hora: ahora }));
      continue;
    }
    const porId = Object.fromEntries(Object.entries(x.partes).map(([n, c]) => [id[n], c]));
    const iguales = partes(x.importe, participantes, orden);
    const mismas = participantes.every((p) => iguales[p] === porId[p]);
    const gasto = { id: nuevoId(), concepto: x.concepto, importe: x.importe, pagador: id[x.pagador], participantes, fijos: mismas ? null : fijosValidos(x.importe, participantes, porId),
      categoria: x.categoria in CATS ? x.categoria : 'otros', catIA: categoriaPorReglas(x.concepto), fecha: x.fecha, creado: ahora, modificado: ahora, editado: false, eliminado: false, revision: null };
    if (x.original) gasto.original = { moneda: x.original.moneda, importe: x.original.importe, cambio: x.original.cambio, fecha: null };
    g.gastos.push(gasto);
  }
  if (tipo === 'casa' || fijos.length) {
    Object.assign(g, { tipo: 'casa', repetidos: [] });
    for (const f of fijos) {
      const participantes = Object.keys(f.partes).map((n) => id[n]);
      const porId = Object.fromEntries(Object.entries(f.partes).map(([n, c]) => [id[n], c]));
      const iguales = partes(f.importe, participantes, orden);
      g.repetidos.push({ id: nuevoId(), concepto: f.concepto, importe: f.importe, variable: !!f.variable, cada: f.cada, unidad: f.unidad, dia: f.dia, desde: f.ultimo, hasta: f.ultimo > hoy() ? f.ultimo : hoy(), // solo los que lleguen a partir de hoy
        pagador: id[f.pagador], participantes, fijos: participantes.every((p) => iguales[p] === porId[p]) ? null : fijosValidos(f.importe, participantes, porId),
        categoria: f.categoria in CATS ? f.categoria : 'otros', activa: true, creado: ahora, modificado: ahora });
    }
  }
  ponFotoEn(g);
  anota(g, 'importado', null, null, b.gastos.length, ORIGENES[b.origen] ?? b.origen);
  E.grupos.unshift(g);
  guarda();
  return g.id;
}

/** Entrar en un grupo: como un miembro que ya existe (`id`) o añadiéndose con un nombre nuevo. */
export function unirse(gid, { id, nombre, avatar = null }) {
  const g = grupo(gid);
  if (!g) return { error: 'sin-grupo' };
  if (!id) {
    const limpio = nombre.trim();
    if (g.miembros.some((m) => m.nombre.toLowerCase() === limpio.toLowerCase())) return { error: 'repetido' };
    id = nuevoId();
    g.miembros.push({ id, nombre: limpio, color: (g.miembros.length % 7) + 1, avatar });
  }
  g.yo = id;
  ponFotoEn(g); // mi foto de perfil también en este grupo (SPEC 3.24)
  anota(g, 'miembro', null);
  guarda();
  return { id };
}

/**
 * Quien creó el grupo le cambia el nombre, el icono o el lugar (SPEC 3.19 y 3.21). Cada cambio queda en el historial,
 * con el valor nuevo en la nota. Devuelve si ha cambiado algo.
 * @param {{ nombre: string, icono?: string|null, lugar?: {pais: string, ciudad?: string}|null }} datos `icono`: un emoji; vacío vuelve a la inicial.
 *   `lugar`: sin pasarlo no se toca; null lo quita
 */
export function renombra(gid, { nombre, icono = null, lugar, moneda }) {
  const g = grupo(gid);
  const limpio = String(nombre ?? '').trim().slice(0, 60);
  if (!soyCreador(g) || !limpio) return false;
  const nuevo = icono || null;
  const cambiaNombre = limpio !== g.nombre;
  const cambiaIcono = nuevo !== (g.icono ?? null);
  if (cambiaNombre) {
    g.nombre = limpio;
    anota(g, 'nombre', null, null, null, limpio);
  }
  if (cambiaIcono) {
    if (nuevo) g.icono = nuevo;
    else delete g.icono;
    anota(g, 'icono', null, null, null, nuevo);
  }
  const sitio = lugarLimpio(lugar);
  const cambiaLugar = lugar !== undefined && !mismoLugar(sitio, g.lugar);
  if (cambiaLugar) {
    if (sitio) g.lugar = sitio;
    else delete g.lugar;
    anota(g, 'lugar', null, null, null, sitio ? [sitio.ciudad, sitio.pais].filter(Boolean).join(', ') : null);
  }
  // La moneda solo cambia mientras el grupo no tiene gastos (SPEC 3.25): los importes no se convierten.
  const cambiaMoneda = moneda !== undefined && monedaValida(moneda) !== monedaDe(g) && !conGastos(g);
  if (cambiaMoneda) {
    g.moneda = monedaValida(moneda);
    anota(g, 'moneda', null, null, null, g.moneda);
  }
  if (cambiaNombre || cambiaIcono || cambiaLugar || cambiaMoneda) guarda();
  return cambiaNombre || cambiaIcono || cambiaLugar || cambiaMoneda;
}

/**
 * Quita de este dispositivo un grupo archivado, tras eliminarlo o salir de él en el servidor si está compartido.
 * Con `recuerdo`, el viaje se queda en mi mapa (SPEC 3.22).
 */
async function fuera(gid, enServidor, recuerdo = false) {
  const g = grupo(gid);
  if (!g || esEjemplo(g) || !archivado(g)) return { error: txt('Archiva el grupo antes') };
  const r = recuerdo ? recuerdoLimpio(g.id, { nombre: g.nombre, icono: g.icono, ...lugarDe(g), mio: cuentas(g).parte[g.yo] ?? 0 }) : null;
  if (enNube(g) && g.v != null) {
    if (enMarcha) await enMarcha; // que no suba cambios a un grupo que está desapareciendo
    await lista;
    await N.asegura();
    await enServidor(g);
  }
  olvida(gid);
  if (r) E.ajustes.recuerdos = [...recuerdos().filter((x) => x.id !== r.id), r];
  guarda(); // también sube el recuerdo, si hay sesión
  return {};
}

/**
 * Elimina un grupo archivado para todas las personas (SPEC 3.19). Solo quien lo creó. No se puede deshacer.
 * Falla (lanza) sin conexión, salvo que el grupo solo esté en este dispositivo.
 */
export async function eliminaGrupo(gid, { recuerdo = false } = {}) {
  if (!soyCreador(grupo(gid))) return { error: txt('Solo quien creó el grupo puede eliminarlo') };
  return fuera(gid, async (g) => {
    try {
      // Las fotos de tickets no se pueden borrar desde la base de datos: se quitan antes, con mi permiso de miembro.
      await N.borraTickets((await N.listaTickets(g.id)).map((f) => `${g.id}/${f.name}`));
    } catch {
      /* si falla, el grupo se elimina igual: las fotos quedan sin nadie que pueda verlas */
    }
    await N.elimina(g.id);
  }, recuerdo);
}

/** Salgo de un grupo archivado: desaparece de mis dispositivos y sigue para los demás (SPEC 3.19). */
export const saleGrupo = (gid, { recuerdo = false } = {}) => fuera(gid, (g) => N.sale(g.id), recuerdo);

export function regeneraEnlace(gid) {
  const g = grupo(gid);
  if (!g || g.yo !== g.creador) return false;
  g.codigo = codigoNuevo();
  guarda();
  return true;
}

/**
 * Alta o edición de un gasto.
 * @param {{ concepto: string, importe: number, pagador: string, participantes: string[], fijos?: Record<string, number>|null, categoria: string, ticket?: string|null, nueva?: { id: string, n: string, c: number }|null }} datos
 *   `fijos`: importes a mano en céntimos (SPEC 3.3); sin ellos, a partes iguales. `ticket`: la foto (SPEC 3.3); null la quita.
 *   `nueva`: categoría escrita a mano en el panel; si es la elegida, se añade a las del grupo (o se usa la que ya tenga ese nombre).
 * @param {string|null} [id] si viene, se edita ese gasto
 */
/**
 * @param {object} [extra] solo en un gasto nuevo: `id`, `fecha` y `repite` de un gasto que sale de una regla (grupos Casa)
 */
export function guardaGasto(gid, datos, id = null, extra = {}) {
  const g = grupo(gid);
  const catIA = categoriaPorReglas(datos.concepto);
  const { nueva, ...resto } = datos;
  datos = resto;
  if (nueva && datos.categoria === nueva.id) {
    const fijas = Object.entries(CATS).map(([cid, c]) => ({ id: cid, n: c.n }));
    const r = buscaOAnade(propiasValidas(g.categorias), nueva.n, nueva.id, fijas);
    if ('error' in r) datos.categoria = 'otros'; // otro móvil llenó las 5 mientras tanto
    else {
      datos.categoria = r.id;
      if (r.nueva) g.categorias = r.propias;
    }
  }
  datos = { ...datos, fijos: fijosValidos(datos.importe, datos.participantes, datos.fijos) };
  let gasto;
  if (id) {
    gasto = g.gastos.find((x) => x.id === id);
    const foto = fotoDe(gasto);
    if (!comparaEdicion(foto, { ...foto, ...datos }).hay) return gasto; // guardar sin cambiar nada no es una edición
    // Toda edición a mano queda en revisión (SPEC 3.6). Si ya lo estaba, se compara con cómo era antes de la primera.
    const enRevision = gasto.revision?.tipo === 'edicion' ? gasto.revision.antes : null;
    Object.assign(gasto, datos, { catIA, editado: true });
    if (!gasto.ticket) delete gasto.ticket;
    if (!gasto.original) delete gasto.original;
    if (!gasto.porLineas) delete gasto.porLineas;
    const original = enRevision ?? foto;
    // Si con la nueva edición vuelve a ser como era, ya no hay nada que revisar.
    gasto.revision = g.miembros.length > 1 && comparaEdicion(original, fotoDe(gasto)).hay ? { tipo: 'edicion', autor: g.yo, antes: original } : null;
    anota(g, 'edicion', gasto, foto.importe, gasto.importe);
  } else {
    gasto = { id: nuevoId(), ...datos, catIA, fecha: hoy(), creado: new Date().toISOString(), editado: false, eliminado: false, revision: null, ...extra };
    if (!gasto.ticket) delete gasto.ticket;
    if (!gasto.original) delete gasto.original;
    if (!gasto.porLineas) delete gasto.porLineas;
    g.gastos.push(gasto);
    anota(g, 'alta', gasto, null, gasto.importe);
  }
  recalculaPagos(g);
  guarda();
  return gasto;
}

/** Borrado lógico: el gasto se queda guardado y se puede restaurar desde el historial. */
// ---------- Gastos que se repiten (grupos «Casa o recurrente») ----------

/** ¿El grupo es de tipo Casa o recurrente? */
export const esCasa = (g) => g?.tipo === 'casa';
/** Las reglas que siguen en marcha. */
export const repetidos = (g) => (g?.repetidos ?? []).filter((r) => r.activa);

/**
 * Guarda un gasto nuevo que se repite: el de hoy y la regla para los siguientes.
 * @param {{ cada: number, unidad: 'd'|'s'|'m', dia: number, variable: boolean }} cada
 */
export function creaRepetido(gid, datos, cada) {
  const g = grupo(gid);
  if (!esCasa(g) || !cadaValido(cada.cada, cada.unidad, cada.dia)) return guardaGasto(gid, datos);
  const rid = nuevoId();
  const fecha = hoy();
  const gasto = guardaGasto(gid, datos, null, { id: `${rid}-${fecha}`, repite: rid });
  const ahora = new Date().toISOString();
  const regla = { id: rid, concepto: gasto.concepto, importe: gasto.importe, variable: !!cada.variable, cada: cada.cada, unidad: cada.unidad, dia: cada.dia, desde: fecha, hasta: fecha,
    pagador: gasto.pagador, participantes: [...gasto.participantes], fijos: gasto.fijos ?? null, categoria: gasto.categoria, activa: true, creado: ahora, modificado: ahora };
  (g.repetidos ??= []).push(regla);
  anota(g, 'repite', gasto, null, null, textoRegla(regla));
  guarda();
  return gasto;
}

/** Cambia cada cuánto, qué día, el importe o quién paga de una regla. Lo ya apuntado no se toca. */
export function cambiaRepetido(gid, rid, cambios) {
  const g = grupo(gid);
  const r = g?.repetidos?.find((x) => x.id === rid);
  if (!r) return false;
  const nuevo = { ...r, ...cambios };
  if (!cadaValido(nuevo.cada, nuevo.unidad, nuevo.dia)) return false;
  // Con otro calendario, se cuenta desde lo último apuntado para no repetir ni saltarse nada.
  if (nuevo.cada !== r.cada || nuevo.unidad !== r.unidad || nuevo.dia !== r.dia) nuevo.desde = r.hasta;
  nuevo.variable = nuevo.variable || !nuevo.importe;
  nuevo.modificado = new Date().toISOString();
  Object.assign(r, nuevo);
  anota(g, 'repite-cambio', null, null, null, textoRegla(r), { concepto: r.concepto });
  guarda();
  return true;
}

/** Deja de repetir un gasto. Lo ya apuntado se queda. */
export function quitaRepetido(gid, rid) {
  const g = grupo(gid);
  const r = g?.repetidos?.find((x) => x.id === rid);
  if (!r) return;
  Object.assign(r, { activa: false, modificado: new Date().toISOString() });
  anota(g, 'repite-fin', null, null, null, null, { concepto: r.concepto });
  guarda();
}

/** La próxima fecha de una regla de importe variable que ya ha llegado y está sin apuntar, o null. */
export function pendienteDe(r, dia = hoy()) {
  return r.variable && r.activa ? fechasEntre(r, r.hasta, dia, 1)[0] ?? null : null;
}

/** Apunta un gasto que llega de una regla en su fecha (los de importe variable, cuando alguien dice cuánto ha sido). */
function apuntaDe(g, r, fecha, importe) {
  const id = `${r.id}-${fecha}`;
  if (fecha > r.hasta) r.hasta = fecha;
  if (g.gastos.some((x) => x.id === id)) return null;
  const gasto = { id, concepto: r.concepto, importe, pagador: r.pagador, participantes: [...r.participantes], fijos: fijosValidos(importe, r.participantes, r.fijos),
    categoria: r.categoria, catIA: categoriaPorReglas(r.concepto), fecha, creado: new Date().toISOString(), editado: false, eliminado: false, revision: null, repite: r.id };
  g.gastos.push(gasto);
  anota(g, 'alta', gasto, null, importe, null, { autor: r.pagador, auto: true });
  return gasto;
}

/** Apunta un fijo de importe variable que ha llegado, con lo escrito en Nuevo gasto, en su fecha. */
export function apuntaPendiente(gid, rid, fecha, datos) {
  const g = grupo(gid);
  const r = g?.repetidos?.find((x) => x.id === rid);
  if (!r || g.gastos.some((x) => x.id === `${rid}-${fecha}`)) return guardaGasto(gid, datos);
  if (fecha > r.hasta) r.hasta = fecha;
  if (datos.importe) Object.assign(r, { importe: datos.importe, modificado: new Date().toISOString() }); // la próxima vez se enseña como aproximado
  return guardaGasto(gid, datos, null, { id: `${rid}-${fecha}`, fecha, repite: rid });
}

/**
 * Apunta solos los gastos fijos que han llegado hasta hoy, en los grupos Casa en los que estoy.
 * Los de importe variable esperan a que alguien diga cuánto han sido. Devuelve cuántos ha apuntado.
 */
export function apuntaRepetidos(dia = hoy()) {
  let n = 0;
  for (const g of E.grupos) {
    if (!esCasa(g) || !g.yo || esEjemplo(g)) continue;
    let antes = n;
    for (const r of repetidos(g)) {
      if (r.variable || !g.miembros.some((m) => m.id === r.pagador)) continue;
      for (const f of fechasEntre(r, r.hasta, dia)) if (apuntaDe(g, r, f, r.importe)) n++;
    }
    if (n > antes) recalculaPagos(g);
  }
  if (n) guarda();
  return n;
}

export function eliminaGasto(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  gasto.eliminado = true;
  gasto.revision = null;
  anota(g, 'borrado', gasto, null, gasto.importe);
  recalculaPagos(g);
  guarda();
}

export function restauraGasto(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  gasto.eliminado = false;
  anota(g, 'restauracion', gasto, null, gasto.importe);
  recalculaPagos(g);
  guarda();
}

/** Lo que se guarda del gasto para compararlo después y poder volver a él (SPEC 3.6). */
function fotoDe(gasto) {
  const f = Object.fromEntries([...CAMPOS_EDICION, 'porLineas'].map((k) => [k, structuredClone(gasto[k] ?? null)]));
  if (f.ticket == null) delete f.ticket; // sin foto, el campo no se guarda
  if (f.original == null) delete f.original; // en la moneda del grupo, tampoco
  if (f.porLineas == null) delete f.porLineas; // sin repartir por líneas, tampoco (al volver atrás se quitan aparte)
  return { ...f, participantes: f.participantes ?? [] };
}

/** Aprueba una edición en revisión: el gasto se queda como está. No la puede aprobar quien la hizo. */
export function apruebaEdicion(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  if (gasto?.revision?.tipo !== 'edicion' || gasto.revision.autor === g.yo) return false;
  gasto.revision = null;
  anota(g, 'edicion-aprobada', gasto);
  guarda();
  return true;
}

/**
 * Vuelve un gasto en revisión a como estaba antes de la primera edición. No lo puede hacer quien lo editó.
 * En el historial queda como una edición más, para que avise igual que cualquier cambio.
 */
export function deshaceEdicion(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  if (gasto?.revision?.tipo !== 'edicion' || gasto.revision.autor === g.yo) return false;
  const despues = gasto.importe;
  const antes = gasto.revision.antes;
  Object.assign(gasto, structuredClone(antes), { catIA: categoriaPorReglas(antes.concepto), revision: null });
  if (!antes.porLineas) delete gasto.porLineas; // las líneas puestas en la edición se van con ella
  gasto.fijos = fijosValidos(gasto.importe, gasto.participantes, gasto.fijos);
  anota(g, 'edicion', gasto, despues, gasto.importe, null, { vuelta: true });
  recalculaPagos(g);
  guarda();
  return true;
}

/** Peticiones de revisión de antes del 10/12/2026: acepta el cambio propuesto. No lo puede aceptar quien lo pidió. */
export function aceptaCambio(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  if (!gasto.revision || gasto.revision.autor === g.yo) return false;
  const p = propuesta(gasto);
  const antes = gasto.importe;
  gasto.importe = p.importe[1];
  if (p.fuera) gasto.participantes = gasto.participantes.filter((x) => x !== p.fuera);
  gasto.fijos = p.fijos[1]; // quien sale pierde su importe a mano; si ya no caben, a partes iguales (SPEC 5, 2c)
  gasto.revision = null;
  gasto.editado = true;
  anota(g, 'cambio-aceptado', gasto, antes, gasto.importe, null, { quitar: p.fuera, entre: gasto.participantes.length });
  recalculaPagos(g);
  guarda();
  return true;
}

/** Peticiones de revisión de antes del 10/12/2026: se cierra sin cambiar el gasto. Si la cierra quien la pidió, queda como retirada. */
export function cierraRevision(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  const mia = gasto.revision?.autor === g.yo;
  gasto.revision = null;
  anota(g, mia ? 'revision-retirada' : 'revision-cerrada', gasto);
  guarda();
}

/**
 * Marca o desmarca un pago como hecho y lo anota en el historial (tipos `pago` y `pago-quitado`).
 * Marcarlo añade una deuda saldada (SPEC 3.5); desmarcarlo la quita (borrado lógico, para que llegue a los demás).
 * Marcarlo avisa a la otra persona del pago (SPEC 3.12). Devuelve cómo queda.
 */
export function alternaPago(gid, clave) {
  const g = grupo(gid);
  const p = cuentas(g).pagos.find((x) => x.clave === clave);
  if (!p) return false;
  const hora = new Date().toISOString();
  if (p.hecho) Object.assign(g.gastos.find((x) => x.id === p.gasto), { eliminado: true, modificado: hora });
  else g.gastos.push(nuevaSaldada({ id: nuevoId(), de: p.de, a: p.a, importe: p.importe, fecha: hoy(), hora }));
  anota(g, p.hecho ? 'pago-quitado' : 'pago', null, null, p.importe, null, { pago: { de: p.de, a: p.a } });
  guarda();
  return !p.hecho;
}
