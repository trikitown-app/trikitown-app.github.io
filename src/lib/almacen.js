// Almacén de datos. Es la única puerta a los datos para las pantallas.
// Todo se lee y se escribe primero en este dispositivo (localStorage), al instante; después se
// sincroniza con la base de datos compartida (nube.js) para que el resto del grupo lo vea.
import { esSaldada, nuevaSaldada, pagoDe, convierteMarcas, idDePago } from '../domain/saldadas.js?v=0.9.58';
import { pagosPendientes } from '../domain/pagos.js?v=0.9.58';
import { horaTras } from '../domain/hora.js?v=0.9.58';
import { monedaValida } from '../domain/monedas.js?v=0.9.58';
import { fijosEnProporcion } from '../domain/proporcion.js?v=0.9.58';
import { saldos, clavePago, propuesta, fijosValidos, comparaEdicion as comparaCampos, CAMPOS_EDICION, partes, partesDe } from '../domain/saldos.js?v=0.9.58';
import { mismasLineas } from '../domain/ticket-reparto.js?v=0.9.58';
export { propuesta };

/**
 * Antes y después de una edición (SPEC 3.6), con las líneas del ticket (3.30) y la fecha (3.3): `lineas` es [había, hay] si cambiaron.
 * Se comparan aquí y no en saldos.js, que tiene una copia idéntica en el servidor. En las ediciones de antes de la 0.9.50 no hay fecha.
 */
export function comparaEdicion(antes, ahora) {
  const c = comparaCampos(antes, ahora);
  const lineas = mismasLineas(antes.porLineas, ahora.porLineas) ? null : [!!antes.porLineas, !!ahora.porLineas];
  const fecha = antes.fecha && ahora.fecha && antes.fecha !== ahora.fecha ? [antes.fecha, ahora.fecha] : null;
  return { ...c, lineas, fecha, hay: c.hay || !!lineas || !!fecha };
}
import { fusiona, rescata } from '../domain/fusion.js?v=0.9.58';
import { lugarLimpio, mismoLugar, recuerdoLimpio, recuerdoDelViaje, recuerdoCorto } from '../domain/mapa.js?v=0.9.58';
import { paradasLimpias, destinosLimpios } from '../domain/viaje.js?v=0.9.58';
import { conCiudadDelDia } from '../domain/ciudad.js?v=0.9.58';
import { limpiaGrupo } from '../domain/limpieza.js?v=0.9.58';
import * as N from './nube.js?v=0.9.58';
import { categoriaPorReglas, CATS } from './categorias.js?v=0.9.58';
import { buscaOAnade, propiasValidas } from '../domain/propias.js?v=0.9.58';
import { grupoDemo } from './demo.js?v=0.9.58';
import { grupoCasa, grupoPlan } from './ejemplos.js?v=0.9.58';
import { hoy } from './fechas.js?v=0.9.58';
import { fechasEntre, cadaValido, textoRegla } from '../domain/repetir.js?v=0.9.58';
import { txt } from './idioma.js?v=0.9.58';
import { ISOS } from './lugares.js?v=0.9.58';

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
    if (o?.version !== 1 || !Array.isArray(o.grupos)) return VACIO();
    // Unos ajustes estropeados (nulos, un texto) no impiden arrancar: se vuelve a los de fábrica y los grupos se conservan.
    const ajustes = o.ajustes && typeof o.ajustes === 'object' && !Array.isArray(o.ajustes) ? o.ajustes : VACIO().ajustes;
    return { ...VACIO(), ...o, ajustes, grupos: o.grupos.map((g) => limpiaGrupo(g)).filter(Boolean) };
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

/** Escribe en el dispositivo. Devuelve false si no deja (sin sitio): los datos siguen en memoria hasta cerrar. */
function escribe() {
  try {
    disco?.setItem(CLAVE, JSON.stringify(E));
  } catch {
    return false;
  }
  canal?.postMessage(1);
  return true;
}

let enRiesgo = false; // hay algo que solo está en memoria: si se cierra la app, se pierde
let avisaGuardado = () => {};
/**
 * Avisa a la interfaz de si lo último ha quedado guardado (SPEC 6): false en cada cambio que el dispositivo no deja
 * guardar, y true una vez cuando ya está a salvo, aquí o en el servidor. Mientras todo va bien, no avisa.
 * @param {(bien: boolean) => void} f
 */
export const alGuardar = (f) => void (avisaGuardado = f);
function aSalvo() {
  if (!enRiesgo) return;
  enRiesgo = false;
  avisaGuardado(true);
}
/** `importa`: si se pierde algo que haya que decir. Un ajuste o una pista ya vista, no. */
function guardaLocal(importa = true) {
  if (escribe()) return aSalvo();
  if (!importa) return;
  enRiesgo = true;
  avisaGuardado(false);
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
  const { yo, v, sucio, suelto, yoNube, enlaceMio, ...resto } = g;
  return resto;
}

// Texto de cada grupo tal como está en el servidor, para saber cuáles tienen cambios sin subir.
const subido = new Map();
// La última versión de cada grupo que subió este móvil. Si el servidor sigue en ella, nadie ha escrito después.
const mias = new Map();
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
let falloRed = false; // el fallo es de conexión, no que el servidor haya rechazado algo
let rechazado = null; // el nombre del grupo que el servidor no deja guardar (por ejemplo, por ser demasiado grande)
let reloj = null;
// ¿Está este móvil al día con el servidor? Mientras no, los gastos fijos esperan: puede que alguien ya haya cambiado o parado la regla.
let alDia = false;
let desde = Date.now(); // cuándo empezó la espera: con mala conexión no dura más de 10 segundos
let esperan = false; // algún fijo se ha quedado esperando
const ESPERA = 10_000;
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
function guarda(importa = true) {
  for (const g of E.grupos) if (enNube(g) && subido.get(g.id) !== JSON.stringify(paraNube(g))) g.sucio = true;
  guardaLocal(importa);
  if (!N.activa) return;
  clearTimeout(reloj);
  reloj = setTimeout(sincroniza, 500);
}

/** Pone en un grupo local lo que hay en el servidor, conservando quién soy. */
function ponRemoto(l, r, miembro) {
  const yo = l.yo ?? miembro ?? null;
  const datos = rescata(r.datos, l);
  for (const k of Object.keys(l)) delete l[k];
  Object.assign(l, r.datos, { yo, v: r.version, yoNube: miembro ?? null });
  subido.set(l.id, JSON.stringify(paraNube(l)));
  if (datos === r.datos) return;
  // Un móvil sin actualizar dejó a 0 los importes grandes: se quedan los de aquí y se suben, sin avisar a nadie.
  Object.assign(l, datos, { sucio: true });
  callados.set(l.id, l.historial.length);
}

/**
 * Lo contrario: este móvil, con una versión antigua, guardó a 0 los importes grandes. Los recupera del servidor aunque no
 * haya cambiado nada allí; si no, los subiría a 0 con lo próximo que se apunte.
 */
function recupera(l, r) {
  const sano = rescata(l, r.datos);
  if (sano === l) return;
  const alDiaYa = !l.sucio && l.v === r.version;
  Object.assign(l, sano);
  if (alDiaYa) ponRemoto(l, r, r.miembro);
}

/** Mezcla un grupo local con cambios sin subir con lo que hay en el servidor. Queda pendiente de subir. */
function mezcla(l, r) {
  const { yo, yoNube, codigo, enlaceMio } = l;
  const junto = fusiona({ ...paraNube(l), yo }, r.datos);
  for (const k of Object.keys(l)) delete l[k];
  // Un enlace nuevo que aún no ha subido se conserva: ya se ha dicho que el anterior no sirve.
  Object.assign(l, junto, { yo, yoNube, v: r.version, sucio: true }, enlaceMio ? { codigo, enlaceMio } : {});
  recalculaPagos(l);
}

// Hasta que no se sabe si hay una sesión guardada no se abre otra: se espera a `lista`.
let lista = Promise.resolve();

/** Un fallo que trae código es una respuesta del servidor (rechaza ese grupo); sin código, no hay conexión. */
const esRechazo = (e) => !!e?.code;

async function pasada() {
  await lista;
  if (!N.usuario() && !E.grupos.some(enNube)) return; // ni sesión que leer ni nada que subir
  await N.asegura();
  const remotos = (await N.trae()).map(desdeNube).filter(Boolean);
  const vistos = new Set(remotos.map((r) => r.id));

  // 1. Lo del servidor llega al dispositivo.
  for (const r of remotos) {
    const l = grupo(r.id);
    if (l) recupera(l, r);
    if (l && l.v !== r.version && mias.get(l.id) === r.version) {
      // Lo que hay es lo que subí yo, y aquí ya se ha deshecho: no hay nada que juntar. Juntarlo traería de vuelta lo deshecho.
      l.v = r.version;
      l.sucio = JSON.stringify(paraNube(l)) !== subido.get(l.id);
    }
    if (!l) E.grupos.push({ ...r.datos, yo: r.miembro ?? null, v: r.version, yoNube: r.miembro ?? null });
    else if (!l.sucio) {
      if (l.v !== r.version) llega(l);
      if (l.v !== r.version || l.yoNube !== (r.miembro ?? null)) ponRemoto(l, r, r.miembro);
    } else if (l.v !== r.version) {
      llega(l);
      mezcla(l, r);
    }
    if (!subido.has(r.id)) subido.set(r.id, JSON.stringify(r.datos));
  }

  // 2. Grupos de este dispositivo que esta sesión no tiene en el servidor.
  const fuera = [];
  let fallo = null, sinRed = false;
  rechazado = null;
  const noSube = (l) => (e) => {
    fallo ??= e;
    sinRed ||= !esRechazo(e);
    if (/datos no validos/.test(e?.message)) rechazado ??= l.nombre; // el servidor no lo admite: pesa más de 1 MB, unos 1.400 gastos
  };
  const nuevoAqui = async (l) => {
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
      else {
        llega(l);
        if (l.sucio) mezcla(l, r);
        else ponRemoto(l, r, r.miembro);
      }
    }
  };
  for (const l of E.grupos.filter((g) => enNube(g) && !vistos.has(g.id))) await nuevoAqui(l).catch(noSube(l));
  fuera.forEach(olvida);

  // Los pagos marcados con versiones anteriores pasan a deudas saldadas y suben con lo demás.
  for (const l of E.grupos) {
    const limpio = !l.sucio;
    if (!convierte(l) || !enNube(l)) continue;
    l.sucio = true;
    if (limpio) callados.set(l.id, l.historial.length); // solo sube la conversión: no hay nada que avisar
  }

  // 3. Lo cambiado aquí sube al servidor. Si uno falla, los demás suben igual.
  for (const l of E.grupos.filter((g) => enNube(g) && g.v != null)) await subeUno(l).catch(noSube(l));
  await pasaRecuerdos();
  falloNube = !!fallo;
  falloRed = sinRed;
  alDia = true;
  // Si el dispositivo no deja guardar pero todo ha subido, ya no hay nada que perder. Lo contrario ya se avisó al cambiarlo.
  if (escribe() || !E.grupos.some((g) => g.sucio || (enNube(g) && g.v == null))) aSalvo();
  for (const f of oyentes) f();
}

/** Sube un grupo con cambios; si alguien ha escrito antes, los junta y lo vuelve a intentar. */
async function subeUno(l) {
  if (l.yo && l.yo !== l.yoNube) {
    await N.soy(l.id, l.yo);
    l.yoNube = l.yo;
  }
  for (let intento = 0; l.sucio && intento < 3; intento++) {
    const texto = JSON.stringify(paraNube(l));
    const version = await N.guarda(JSON.parse(texto), l.v);
    if (version > 0) {
      l.v = version;
      mias.set(l.id, version);
      if (l.codigo === JSON.parse(texto).codigo) delete l.enlaceMio;
      subido.set(l.id, texto);
      const callado = callados.get(l.id) === JSON.parse(texto).historial.length; // si además hay algo nuevo, sí se avisa
      callados.delete(l.id);
      if (!callado) N.avisa(l.id); // los demás miembros reciben un aviso en el móvil (SPEC 3.12)
      l.sucio = JSON.stringify(paraNube(l)) !== texto; // por si se ha tocado mientras subía
    } else {
      const r = desdeNube(await N.uno(l.id)); // alguien escribió antes: se mezcla y se reintenta
      if (!r) break;
      llega(l);
      mezcla(l, r);
    }
  }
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
  alDia = false;
  desde = Date.now();
  enMarcha = pasada()
    .catch((e) => {
      falloRed = !esRechazo(e);
      falloNube = true; // sin conexión o servidor caído: lo pendiente sigue marcado y se reintenta
    })
    .finally(() => {
      enMarcha = null;
      alDia = true;
      if (esperan) for (const f of oyentes) f(); // sin conexión se apuntan igual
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
export const nube = () => ({ activa: N.activa, usuario: N.usuario(), pendiente: E.grupos.some((g) => enNube(g) && (g.sucio || g.v == null)), fallo: falloNube, rechazado });

/** Abre un grupo que este dispositivo no conoce a partir del código de su enlace. Devuelve el grupo o null. */
export async function traePorCodigo(codigo) {
  if (!N.activa) return null;
  await lista;
  await N.asegura();
  const r = desdeNube(await N.entra(codigo, null));
  if (!r) return null;
  const l = grupo(r.id);
  if (l) {
    if (l.v !== r.version) llega(l);
    if (l.sucio) {
      mezcla(l, r); // lo apuntado aquí y aún sin subir no se pierde
      clearTimeout(reloj);
      reloj = setTimeout(sincroniza, 500);
    } else ponRemoto(l, r, r.miembro);
  } else {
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

/**
 * Cierra la sesión: sube lo pendiente y quita de este dispositivo los grupos compartidos.
 * Si queda algo sin subir porque no hay conexión, no la cierra y devuelve `{ error }`: lo apuntado se perdería.
 * @param {{ igual?: boolean }} [o] `igual`: se cierra de todos modos (al borrar los datos del dispositivo, que ya se confirma)
 */
export async function cierraSesion({ igual = false } = {}) {
  const sinSubir = () => !igual && nube().pendiente && { error: txt('Hay cambios sin subir. Conéctate y prueba otra vez') };
  if (globalThis.navigator?.onLine === false && sinSubir()) return sinSubir(); // sin esperar a que falle cada intento
  await sincroniza();
  if (nube().pendiente && !falloRed) await sincroniza(); // si ya había una pasada en marcha, hace falta otra
  if (falloRed && sinSubir()) return sinSubir();
  await N.sal();
  E.grupos = E.grupos.filter((g) => !(enNube(g) && g.v != null && !g.sucio)); // lo que el servidor haya rechazado se queda aquí
  E.ajustes.recuerdos = recuerdos().filter((r) => !r.nube); // los de la cuenta vuelven al entrar
  E.ajustes.recuerdosQuitados = [];
  guardaLocal();
  return {};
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

/**
 * Saldos y pagos mínimos del grupo, con la marca de cuáles están hechos. En un viaje, los `vivos` sin ciudad llevan la de los
 * demás gastos de su día (SPEC 3.35): son copias, solo para enseñar.
 */
export function cuentas(g) {
  const ids = g.miembros.map((m) => m.id);
  const s = saldos(ids, g.gastos);
  const sin = g.gastos.filter((x) => !x.eliminado && !esSaldada(x));
  const vivos = esViaje(g) ? conCiudadDelDia(sin) : sin;
  // Deudas saldadas (SPEC 3.5): los pagos ya hechos. No cuentan como gastos.
  const saldadas = g.gastos.filter((x) => !x.eliminado && esSaldada(x)).sort((a, b) => (a.creado < b.creado ? -1 : 1));
  const pagos = [
    ...pagosPendientes(ids, g.gastos, s).map((p) => ({ ...p, clave: clavePago(p), hecho: false })),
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

/** Un Triki de ejemplo (SPEC 3.41: el viaje a la India, el piso o el cumpleaños): vive solo en este dispositivo y nunca se sube. */
export const esEjemplo = (g) => String(g?.id ?? '').startsWith('demo-');
/** Dónde es un grupo, para el mapa (SPEC 3.21): { pais, ciudad? } o null. El viaje de ejemplo cargado antes de que hubiera mapa sale en la India. */
export const lugarDe = (g) => g?.lugar ?? (g?.id === 'demo-india' ? { pais: 'IN', ciudad: 'Delhi' } : null);
/** El modo del Triki (SPEC 3.37): 'viaje', 'plan' o 'casa'. Los de antes, sin tipo, son viajes. */
export const modoDe = (g) => (g?.tipo === 'casa' || g?.tipo === 'plan' ? g.tipo : 'viaje');
/** Destinos limpios y que existen: un código inventado que llegue de otro móvil no sale en el mapa ni en las listas. */
const paisesQueHay = (lista) => destinosLimpios(lista).filter((p) => ISOS.includes(p));
/** Solo los viajes tienen destinos, camino y mapa. */
export const esViaje = (g) => modoDe(g) === 'viaje';
/** Los países de un viaje (SPEC 3.37). Un Triki de antes con «¿Dónde?» cuenta como un viaje a ese país. */
export function destinosDe(g) {
  if (!esViaje(g)) return [];
  if (Array.isArray(g?.destinos)) return paisesQueHay(g.destinos);
  const pais = lugarDe(g)?.pais;
  return pais ? [pais] : [];
}

// ---------- Llevar el viaje al mapa (SPEC 3.36) ----------

/** El camino que dejó quien cerró el Triki, o null. */
export const caminoDe = (g) => g?.camino?.paradas ?? null;
/** Lo que llevé yo a mi mapa: las paradas en orden, o null si no está en mi mapa. */
export function miMapa(g) {
  const ps = g?.mapas?.[g?.yo]?.paradas;
  // Guardado sin paradas solo vale mientras el viaje tenga destinos que iluminar (SPEC 3.37): si se quitan, deja de estar en mi mapa.
  return ps && (ps.length || destinosDe(g).length) ? ps : null;
}

/** Quien cierra el Triki deja el camino ordenado para todos (va en el informe y en el enlace de cada uno). */
export function ponCamino(gid, lista) {
  const g = grupo(gid);
  const ps = paradasLimpias(lista);
  if (!g?.yo || esEjemplo(g) || !ps.length) return false;
  g.camino = { paradas: ps, por: g.yo, hecho: new Date().toISOString() };
  guarda();
  return true;
}

/**
 * Llevo el viaje a mi mapa con estas paradas. Sin paradas también vale si el viaje tiene destinos (SPEC 3.37);
 * con null, o sin nada que enseñar, lo quito. Solo lo veo yo, pero viaja con el grupo a mis otros dispositivos.
 */
export function ponMiMapa(gid, lista) {
  const g = grupo(gid);
  if (!g?.yo || esEjemplo(g)) return false;
  const ps = lista ? paradasLimpias(lista) : null;
  const hecho = new Date().toISOString();
  g.mapas = { ...(g.mapas ?? {}), [g.yo]: ps && (ps.length || destinosDe(g).length) ? { paradas: ps, hecho } : { quitado: true, hecho } };
  guarda();
  return true;
}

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
    if (esEjemplo(g)) continue; // en un ejemplo no hay nadie más: sus gastos fijos se apuntan solos y no lo sacan de ahí
    if (g?.historial?.some((h) => h.hora > hora && h.autor !== g.yo && CAMBIOS_DE_GASTO.has(h.tipo))) {
      delete a[gid];
      vuelven.push(g.nombre);
    }
  }
  if (vuelven.length) guardaLocal();
  return vuelven;
}

// ---------- Deshacer ----------

// Grupos a los que ha llegado algo del servidor desde la última foto, con cómo estaban aquí justo antes de llegar.
// La foto no tiene eso que ha llegado: restaurarla lo borraría para todos.
const llegados = new Map();
/** Apunta que al grupo `l` le va a llegar algo del servidor. */
const llega = (l) => llegados.has(l.id) || llegados.set(l.id, JSON.stringify(paraNube(l)));

export const instantanea = () => {
  llegados.clear();
  return JSON.stringify(E);
};
/**
 * Vuelve a la foto. Un grupo al que ha llegado algo de otra persona desde la foto se queda como está.
 * @returns {boolean} false si por eso la acción se ha quedado sin deshacer
 */
export function restaura(texto) {
  const ahora = new Map(E.grupos.map((g) => [g.id, g]));
  E = JSON.parse(texto);
  let entero = true;
  E.grupos = E.grupos.map((g) => {
    const a = ahora.get(g.id);
    if (a && llegados.has(g.id)) {
      // Si la acción tocó este grupo, ya no se puede separar de lo que ha llegado: no se deshace.
      if (llegados.get(g.id) !== JSON.stringify(paraNube(g))) entero = false;
      return a;
    }
    // La foto es de antes de subir: se conserva la versión del servidor que se conoce ahora.
    if (a?.v != null) Object.assign(g, { v: a.v, yoNube: a.yoNube });
    if (a && enNube(g)) daHoraALoDeshecho(g, a);
    return g;
  });
  guarda();
  return entero;
}

/**
 * Deshacer es un cambio más: si volviera con su hora vieja, al juntar copias ganaría la acción deshecha y volvería sola.
 * Lleva la hora de la acción y un milisegundo: gana a lo deshecho, pero no a lo que otra persona haya hecho después.
 * Lo que la acción añadió se queda eliminado; lo que la app apuntó sola mientras tanto (un fijo que ha llegado) sigue.
 * @param {any} g el grupo como estaba en la foto
 * @param {any} a el grupo como está ahora
 */
function daHoraALoDeshecho(g, a) {
  const hora = (x) => horaTras(x.modificado ?? x.creado, new Date(0));
  const sinCiudad = ({ lugar, ciudadPor, ciudadHora, ...x }) => JSON.stringify(x);
  const habia = new Set(g.historial.map((h) => h.id));
  const solos = a.historial.filter((h) => h.auto && !habia.has(h.id));
  g.historial.push(...solos);
  const mios = new Map(g.gastos.map((x) => [x.id, x]));
  for (const x of a.gastos) {
    const y = mios.get(x.id);
    if (y) {
      // La ciudad que haya llegado sola a otro gasto no es de esta acción: se queda.
      if (sinCiudad(x) === sinCiudad(y)) {
        for (const k of ['lugar', 'ciudadPor', 'ciudadHora']) if (x[k]) y[k] = x[k]; else delete y[k];
      }
      else {
        y.modificado = hora(x);
        if ((x.ciudadHora ?? '') !== (y.ciudadHora ?? '')) y.ciudadHora = horaTras(x.ciudadHora, new Date(0)); // y si era de esta, vuelve
      }
    } else g.gastos.push(solos.some((h) => h.gasto === x.id) ? x : { ...x, eliminado: true, revision: null, modificado: hora(x) });
  }
  const reglas = new Map((g.repetidos ?? []).map((r) => [r.id, r]));
  for (const r of a.repetidos ?? []) {
    const y = reglas.get(r.id);
    if (!y) (g.repetidos ??= []).push({ ...r, activa: false, modificado: hora(r) });
    else {
      if (JSON.stringify({ ...r, hasta: '' }) !== JSON.stringify({ ...y, hasta: '' })) y.modificado = hora(r);
      if (solos.some((h) => h.gasto === `${r.id}-${r.hasta}`)) y.hasta = r.hasta;
    }
  }
  // El nombre, el icono, el lugar, los destinos y la moneda los decide la última entrada del historial (ver fusion.js):
  // si el cambio ya había salido, se anota que vuelve a como estaba.
  const nota = { nombre: g.nombre, icono: g.icono ?? null, lugar: g.lugar ? [g.lugar.ciudad, g.lugar.pais].filter(Boolean).join(', ') : null, destinos: g.destinos?.join(' ') || null, moneda: monedaDe(g) };
  for (const h of a.historial.filter((x) => x.tipo in nota && !habia.has(x.id) && (enMarcha || subido.get(g.id)?.includes(x.id)))) {
    g.historial.push(h, { ...h, id: nuevoId(), nota: nota[h.tipo], hora: horaTras(h.hora) });
  }
}

// ---------- Escritura ----------

export function ponAjuste(clave, valor) {
  E.ajustes[clave] = valor;
  guarda(false);
}

/** Archiva o desarchiva un grupo para quien usa este dispositivo. */
export function archiva(gid, si) {
  const a = { ...(E.ajustes.archivados ?? {}) };
  if (si) a[gid] = new Date().toISOString();
  else delete a[gid];
  E.ajustes.archivados = a;
  guardaLocal();
}

/** Quita un Triki de ejemplo de este dispositivo. Solo los de ejemplo: los compartidos no se borran desde aquí. */
export function quitaEjemplo(gid) {
  if (!esEjemplo(grupo(gid))) return;
  E.grupos = E.grupos.filter((g) => g.id !== gid);
  if (E.ajustes.archivados?.[gid]) delete E.ajustes.archivados[gid];
  guardaLocal();
}

// ---------- Recuerdos del mapa (SPEC 3.22) ----------
// Un grupo eliminado «solo de la lista» se queda en el mapa de quien lo eliminó: nombre, icono, su
// camino por ciudades, sus países, cuándo fue y lo que gastó. Se guarda aquí y, con sesión, en la tabla `recuerdos`, que solo ve su dueño.
// `nube`: ya está en el servidor. Los borrados esperan en `recuerdosQuitados` hasta poder borrarse allí.

/** @returns {(import('../domain/mapa.js').Recuerdo & { nube?: boolean })[]} */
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
      try {
        await N.guardaRecuerdo(id, datos);
      } catch (e) {
        if (e?.code !== '23514') throw e; // no cabe (límite de la tabla): se guarda sin el camino, para no parar el resto
        await N.guardaRecuerdo(id, recuerdoCorto(datos));
      }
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
  if (gasto) gasto.modificado = horaTras(gasto.modificado ?? gasto.creado); // para saber qué cambio es el más reciente al fusionar dos copias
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
  const vigentes = new Set(pagosPendientes(g.miembros.map((m) => m.id), g.gastos).map(clavePago));
  g.pagados = g.pagados.filter((c) => vigentes.has(c));
}

/** El ejemplo de India de 10 días (hasta la 0.9.27) se reconoce por su fecha de creación; el de 3 semanas empieza un día antes. */
const EJEMPLO_10_DIAS = '2026-11-05T19:30:00';
/**
 * Quien tenía un ejemplo antiguo (Lisboa, o la India de 10 días sin ciudades) pasa al actual: son datos inventados,
 * no se pierde nada, y sin las ciudades el ejemplo no enseña el camino del viaje (SPEC 3.36). Solo ocurre una vez.
 * @returns {boolean} si lo ha cambiado
 */
export function renuevaEjemplo() {
  if (!E.grupos.some((g) => g.id === 'demo-lisboa' || (g.id === 'demo-india' && g.creado === EJEMPLO_10_DIAS))) return false;
  cargaDemo();
  return true;
}

const EL_VIAJE = ['demo-india', 'demo-lisboa']; // el de Lisboa es el primer ejemplo que hubo
function preparado(g) {
  for (const x of g.gastos) x.catIA = categoriaPorReglas(x.concepto);
  if (g.yo) ponFotoEn(g); // mi foto de perfil va dentro de los ejemplos (SPEC 3.24)
  if (g.yo && E.ajustes.miAvatar) ponAvatarEn(g);
  return g;
}

/** Carga (o recarga) el viaje de ejemplo, activo. Con `invitado`, sin elegir todavía quién soy. */
export function cargaDemo({ invitado = false } = {}) {
  const g = grupoDemo();
  if (invitado) g.yo = null;
  E.grupos = [preparado(g), ...E.grupos.filter((x) => !EL_VIAJE.includes(x.id))];
  guarda();
  return g.id;
}

/**
 * Carga los tres ejemplos, viaje, casa y plan, archivados (SPEC 3.41). Los que ya estuvieran se cambian por uno nuevo,
 * salvo con `faltan`, que los deja como están. Con `solo`, únicamente el de ese modo (SPEC 3.48).
 * @param {{ faltan?: boolean, solo?: 'viaje'|'casa'|'plan'|null }} [o]
 */
export function cargaEjemplos({ faltan = false, solo = null } = {}) {
  const nuevos = [grupoDemo(), grupoCasa(), grupoPlan()].filter((g) => (!faltan || !grupo(g.id)) && (!solo || modoDe(g) === solo));
  const ids = new Set(nuevos.map((g) => g.id));
  E.grupos = [...E.grupos.filter((x) => !ids.has(x.id)), ...nuevos.map(preparado)];
  const ahora = new Date().toISOString();
  E.ajustes.archivados = { ...(E.ajustes.archivados ?? {}), ...Object.fromEntries([...ids].map((id) => [id, ahora])) };
  guarda();
}

/**
 * Los ejemplos de quien entra por primera vez: una sola vez por dispositivo, y solo si no trae ya Trikis en su cuenta.
 * @param {string|null} [enlace] código del enlace con el que llega: ese Triki no cuenta como traído
 */
export function estrenaEjemplos(enlace = null) {
  const trae = E.grupos.some((g) => !esEjemplo(g) && g.codigo !== enlace);
  E.ajustes.ejemplos = trae ? 'no' : 'si';
  if (trae) guarda(false);
  else cargaEjemplos({ faltan: true });
}

/** Pone mi avatar en el miembro que soy de un grupo. Devuelve si ha cambiado. */
function ponAvatarEn(g) {
  const yo = g.miembros.find((m) => m.id === g.yo), avatar = E.ajustes.miAvatar ?? null;
  if (!yo || (yo.avatar ?? null) === avatar) return false;
  yo.avatar = avatar;
  return true;
}

/** Cambia mi cara (foto o avatar) en los grupos que diga `cambia`. Es un cambio de aspecto: sube sin avisar a nadie al móvil. */
function cambiaMiCara(cambia) {
  for (const g of E.grupos) {
    const limpio = enNube(g) && !g.sucio && subido.get(g.id) === JSON.stringify(paraNube(g));
    if (cambia(g) && limpio) callados.set(g.id, g.historial.length);
  }
  guarda();
}

/** Mi avatar. En un dispositivo que aún no lo tiene apuntado, el que ya llevo en mis grupos. */
export function miAvatar() {
  if (E.ajustes.miAvatar !== undefined) return E.ajustes.miAvatar;
  return E.grupos.filter((g) => !esEjemplo(g)).map((g) => g.miembros.find((m) => m.id === g.yo)?.avatar).find(Boolean) ?? null;
}

/** Cambia mi avatar, el mismo en todos mis grupos (SPEC 3.24). Vacío vuelve a la inicial. */
export function ponMiAvatar(avatar) {
  E.ajustes.miAvatar = avatar || null;
  cambiaMiCara(ponAvatarEn);
}

/** Quien eligió su avatar antes de la 0.9.44 lo tenía solo en Ajustes: se pone, una vez, en los grupos donde aún sale su inicial. */
export function estrenaAvatar() {
  if (E.ajustes.avatarEnTodos) return;
  E.ajustes.avatarEnTodos = true;
  if (E.ajustes.miAvatar) cambiaMiCara((g) => !g.miembros.find((m) => m.id === g.yo)?.avatar && ponAvatarEn(g));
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
  cambiaMiCara(ponFotoEn);
}

/** @param {{ nombre: string, yo: string, otros: string[], avatar?: string|null, icono?: string|null, lugar?: {pais: string, ciudad?: string}|null }} datos `avatar`: el de quien crea el grupo; `icono`: el del grupo; `lugar`: dónde es, para el mapa (SPEC 3.21) */
/** La moneda del grupo (SPEC 3.25); los grupos de antes, en euros. */
export const monedaDe = (g) => monedaValida(g?.moneda);
/** ¿Tiene algún gasto sin eliminar? Las deudas saldadas también cuentan: van en su moneda. */
export const conGastos = (g) => (g?.gastos ?? []).some((x) => !x.eliminado);
/** ¿Ya no se puede cambiar la moneda? Con gastos, o con fijos en marcha: sus importes también van en ella. */
export const monedaFija = (g) => conGastos(g) || repetidos(g).length > 0;

export function creaGrupo({ nombre, yo, otros, avatar = null, icono = null, lugar = null, destinos = [], moneda = 'EUR', tipo = 'viaje' }) {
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
  // Modo del Triki (SPEC 3.37): solo el viaje tiene destinos; sin tipo guardado, es un viaje.
  if (tipo === 'casa') Object.assign(g, { tipo: 'casa', repetidos: [] });
  else if (tipo === 'plan') g.tipo = 'plan';
  else if (paisesQueHay(destinos).length) g.destinos = paisesQueHay(destinos);
  ponFotoEn(g);
  anota(g, 'grupo', null, null, otros.length);
  E.grupos.unshift(g);
  guarda();
  return g.id;
}

const ORIGENES = { tricount: 'Tricount', splitwise: 'Splitwise' };

/**
 * Crea un Triki con un grupo traído de otra app (ver domain/importa.js), con todos sus gastos en su fecha.
 * Los saldos quedan como en la app de origen. `tipo` lo elige quien importa (Viaje, Plan o Casa). En Casa, los `fijos`
 * se siguen apuntando solos desde el último (los de importe variable, cuando alguien diga cuánto han sido).
 * @param {{ origen: string, nombre: string, moneda: string, personas: string[], gastos: any[] }} b el borrador
 * @param {{ yo: string, tipo?: 'viaje'|'plan'|'casa', fijos?: any[], avatar?: string|null }} opciones `yo`: el nombre de quien importa
 * @returns {string} el id del grupo
 */
export function importaGrupo(b, { yo, tipo = 'viaje', destinos = [], fijos = [], avatar = null }) {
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
  if (tipo === 'casa' || (fijos.length && tipo !== 'plan')) {
    Object.assign(g, { tipo: 'casa', repetidos: [] });
    for (const f of fijos) {
      const participantes = Object.keys(f.partes).map((n) => id[n]);
      const porId = Object.fromEntries(Object.entries(f.partes).map(([n, c]) => [id[n], c]));
      const iguales = partes(f.importe, participantes, orden);
      g.repetidos.push({ id: nuevoId(), concepto: f.concepto, importe: f.importe, variable: !!f.variable, cada: f.cada, unidad: f.unidad, dia: f.dia, desde: f.ultimo, hasta: f.ultimo > hoy() ? f.ultimo : hoy(), // solo los que lleguen a partir de hoy
        pagador: id[f.pagador], participantes, fijos: participantes.every((p) => iguales[p] === porId[p]) ? null : fijosValidos(f.importe, participantes, porId),
        categoria: f.categoria in CATS ? f.categoria : 'otros', activa: true, creado: ahora, modificado: ahora });
    }
  } else if (tipo === 'plan') g.tipo = 'plan';
  else if (paisesQueHay(destinos).length) g.destinos = paisesQueHay(destinos);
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
  if (E.ajustes.miAvatar) ponAvatarEn(g); // y mi avatar, si tengo: quien dice «Soy yo» entraba con la inicial
  anota(g, 'miembro', null);
  guarda();
  return { id };
}

/**
 * Añade personas a mano (SPEC 3.19): puede cualquiera del grupo. Entran en los gastos nuevos; los de antes no cambian.
 * Las que ya están, o vienen repetidas, no entran.
 * @param {string[]} nombres
 * @returns {string[]} los nombres añadidos
 */
export function anadePersonas(gid, nombres) {
  const g = grupo(gid);
  if (!g?.yo || esEjemplo(g)) return [];
  const nuevas = [];
  for (const n of nombres) {
    const limpio = String(n ?? '').trim().slice(0, 30);
    if (!limpio || g.miembros.some((m) => m.nombre.toLowerCase() === limpio.toLowerCase())) continue;
    g.miembros.push({ id: nuevoId(), nombre: limpio, color: (g.miembros.length % 7) + 1, avatar: null });
    nuevas.push(limpio);
  }
  if (!nuevas.length) return nuevas;
  anota(g, 'persona', null, null, null, nuevas.join(', '));
  guarda();
  return nuevas;
}

/**
 * Quien creó el grupo le cambia el nombre, el icono o el lugar (SPEC 3.19 y 3.21). Cada cambio queda en el historial,
 * con el valor nuevo en la nota. Devuelve si ha cambiado algo.
 * @param {{ nombre: string, icono?: string|null, lugar?: {pais: string, ciudad?: string}|null }} datos `icono`: un emoji; vacío vuelve a la inicial.
 *   `lugar`: sin pasarlo no se toca; null lo quita
 *   `destinos`: los países del viaje (SPEC 3.37); sin pasarlos no se tocan. Solo en viajes
 */
export function renombra(gid, { nombre, icono = null, lugar, destinos, moneda }) {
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
  const paises = destinos === undefined ? null : paisesQueHay(destinos);
  const cambiaDestinos = !!paises && esViaje(g) && paises.join() !== destinosDe(g).join();
  if (cambiaDestinos) {
    g.destinos = paises;
    anota(g, 'destinos', null, null, null, paises.join(' ') || null);
  }
  // La moneda solo cambia mientras el grupo no tiene gastos (SPEC 3.25): los importes no se convierten.
  const cambiaMoneda = moneda !== undefined && monedaValida(moneda) !== monedaDe(g) && !monedaFija(g);
  if (cambiaMoneda) {
    g.moneda = monedaValida(moneda);
    anota(g, 'moneda', null, null, null, g.moneda);
  }
  const cambia = cambiaNombre || cambiaIcono || cambiaLugar || cambiaDestinos || cambiaMoneda;
  if (cambia) guarda();
  return cambia;
}

/**
 * Quita de este dispositivo un grupo archivado, tras eliminarlo o salir de él en el servidor si está compartido.
 * Con `recuerdo`, el viaje se queda en mi mapa (SPEC 3.22).
 */
async function fuera(gid, enServidor, recuerdo = false) {
  const g = grupo(gid);
  if (!g || esEjemplo(g) || !archivado(g)) return { error: txt('Archiva el grupo antes') };
  // Se queda en mi mapa igual que estaba: su camino, sus países, sus fechas y lo que gasté (SPEC 3.22, 3.36 y 3.37).
  let r = null;
  if (recuerdo && miMapa(g)) {
    const k = cuentas(g);
    r = recuerdoDelViaje({ ...g, moneda: monedaDe(g) }, { camino: miMapa(g), destinos: destinosDe(g), gastos: k.vivos, cuanto: (x) => partesDe(x, k.orden)[g.yo] ?? 0, mio: k.parte[g.yo] ?? 0 });
  }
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
export const saleGrupo = (gid, { recuerdo = false } = {}) => fuera(gid, async (g) => {
  // Lo último que apunté tiene que llegar a los demás: después de salir ya no podría subirlo.
  if (g.sucio) await sincroniza();
  if (g.sucio && falloRed) throw new Error('sin conexión');
  await N.sale(g.id);
}, recuerdo);

export function regeneraEnlace(gid) {
  const g = grupo(gid);
  if (!g || g.yo !== g.creador) return false;
  g.codigo = codigoNuevo();
  if (enNube(g)) g.enlaceMio = true; // hasta que suba: ver mezcla()
  guarda();
  return true;
}

/**
 * Alta o edición de un gasto.
 * @param {{ concepto: string, importe: number, pagador: string, participantes: string[], fijos?: Record<string, number>|null, categoria: string, ticket?: string|null, nueva?: { id: string, n: string, c: number }|null }} datos
 *   `fijos`: importes a mano en céntimos (SPEC 3.3); sin ellos, a partes iguales. `ticket`: la foto (SPEC 3.3); null la quita.
 *   `nueva`: categoría escrita a mano en el panel; si es la elegida, se añade a las del grupo (o se usa la que ya tenga ese nombre).
 *   `fecha`: el día elegido en la rueda (SPEC 3.3); sin él, hoy, o el que ya tenía al editar.
 *   `ciudad`: la que se ha dejado marcada al elegir otro día (SPEC 3.35); `aMano` si se ha tocado. Sin ella, no se dice nada de la ciudad.
 * @param {string|null} [id] si viene, se edita ese gasto
 */
/**
 * @param {object} [extra] solo en un gasto nuevo: `id`, `fecha` y `repite` de un gasto que sale de una regla (grupos Casa)
 */
export function guardaGasto(gid, datos, id = null, extra = {}) {
  const g = grupo(gid);
  const catIA = categoriaPorReglas(datos.concepto);
  const { nueva, fecha, ciudad, ...resto } = datos;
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
    if (esSaldada(gasto)) return gasto; // una deuda saldada no se edita (SPEC 3.5)
    const foto = fotoDe(gasto);
    if (!comparaEdicion(foto, { ...foto, ...datos, fecha: fecha ?? foto.fecha }).hay) return gasto; // guardar sin cambiar nada no es una edición
    // Toda edición a mano queda en revisión (SPEC 3.6). Si ya lo estaba, se compara con cómo era antes de la primera.
    const enRevision = gasto.revision?.tipo === 'edicion' ? gasto.revision.antes : null;
    Object.assign(gasto, datos, { catIA, editado: true });
    if (fecha && fecha !== gasto.fecha) {
      gasto.fecha = fecha;
      // La ciudad que puso el móvil era la del otro día: manda la de este. Si se vuelve al de antes, vuelve la suya.
      if (gasto.ciudadPor !== 'mano') ponCiudad(gasto, enRevision?.fecha === fecha ? enRevision : {});
    }
    if (ciudad) ponCiudad(gasto, { lugar: ciudad.lugar, ciudadPor: ciudad.aMano ? 'mano' : null });
    if (!gasto.ticket) delete gasto.ticket;
    if (!gasto.original) delete gasto.original;
    if (!gasto.porLineas) delete gasto.porLineas;
    const original = enRevision ?? foto;
    // Si con la nueva edición vuelve a ser como era, ya no hay nada que revisar.
    gasto.revision = g.miembros.length > 1 && comparaEdicion(original, fotoDe(gasto)).hay ? { tipo: 'edicion', autor: g.yo, antes: original } : null;
    anota(g, 'edicion', gasto, foto.importe, gasto.importe);
  } else {
    gasto = { id: nuevoId(), ...datos, catIA, fecha: fecha ?? hoy(), creado: new Date().toISOString(), editado: false, eliminado: false, revision: null, ...extra };
    if (ciudad) ponCiudad(gasto, { lugar: ciudad.lugar, ciudadPor: ciudad.aMano ? 'mano' : null });
    if (!gasto.ticket) delete gasto.ticket;
    if (!gasto.original) delete gasto.original;
    if (!gasto.porLineas) delete gasto.porLineas;
    // Un fijo apuntado, eliminado y vuelto a apuntar en la misma fecha ocupa el sitio del eliminado.
    const viejo = g.gastos.findIndex((x) => x.id === gasto.id);
    if (viejo >= 0) gasto.creado = horaTras(g.gastos.splice(viejo, 1)[0].modificado, new Date(gasto.creado));
    g.gastos.push(gasto);
    anota(g, 'alta', gasto, null, gasto.importe);
  }
  recalculaPagos(g);
  guarda();
  return gasto;
}

/** Deja un gasto con esa ciudad y esa marca, o sin ellas. */
function ponCiudad(gasto, { lugar = null, ciudadPor = null }) {
  // Con su propia hora: al juntar copias, poner la ciudad no pisa el importe que otra persona haya corregido.
  gasto.ciudadHora = horaTras([gasto.ciudadHora, gasto.modificado, gasto.creado].reduce((a, b) => (b > a ? b : a), ''));
  if (lugar?.ciudad) gasto.lugar = { pais: lugar.pais, ciudad: lugar.ciudad };
  else delete gasto.lugar;
  if (ciudadPor) gasto.ciudadPor = ciudadPor;
  else delete gasto.ciudadPor;
}

/**
 * La ciudad de un gasto (SPEC 3.35), sin anotar nada en Actividad, sin revisión y sin avisar a nadie: no cambia las cuentas.
 * `mano`: la pone o la quita (null) una persona, y manda siempre. `movil`: la que ha visto el móvil al guardar, o null si estaba fuera
 * de los países del viaje; llega unos segundos después y no pisa nada de lo que ya se sepa.
 * @param {{ pais: string, ciudad: string }|null} lugar
 * @param {'mano'|'movil'} por
 * @returns {boolean} si ha cambiado algo
 */
export function ponCiudadGasto(gid, id, lugar, por) {
  const gasto = grupo(gid)?.gastos.find((x) => x.id === id);
  if (!gasto || gasto.eliminado) return false;
  if (por === 'movil' && (gasto.lugar || gasto.ciudadPor)) return false;
  ponCiudad(gasto, { lugar, ciudadPor: por === 'mano' ? 'mano' : lugar ? null : 'fuera' });
  guarda();
  return true;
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
  const gasto = guardaGasto(gid, datos, null, { id: `${rid}-${fecha}`, repite: rid, fecha }); // aquí el día lo pone la regla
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
  if (nuevo.cada !== r.cada || nuevo.unidad !== r.unidad || nuevo.dia !== r.dia) {
    nuevo.desde = desdeOtroCalendario(nuevo, r.hasta);
    // Con otro ritmo no se apuntan de golpe los días que ya han pasado: cuenta desde mañana.
    const manana = new Date(Date.parse(hoy()) + 86_400_000).toISOString().slice(0, 10);
    if ((nuevo.cada !== r.cada || nuevo.unidad !== r.unidad) && nuevo.desde < manana) nuevo.desde = manana;
  }
  nuevo.variable = nuevo.variable || !nuevo.importe;
  if (nuevo.importe) nuevo.fijos = fijosEnProporcion(nuevo.importe, nuevo.participantes, nuevo.fijos, r.importe);
  nuevo.modificado = horaTras(r.modificado);
  Object.assign(r, nuevo);
  anota(g, 'repite-cambio', null, null, null, textoRegla(r), { concepto: r.concepto });
  guarda();
  return true;
}

/** Desde cuándo cuenta un calendario nuevo: el primer día del periodo que toca después del de lo último apuntado. Así no se cobra dos veces el mismo mes. */
function desdeOtroCalendario(r, dia) {
  const [a, m, d] = dia.split('-').map(Number);
  const iso = (...f) => new Date(Date.UTC(...f)).toISOString().slice(0, 10);
  if (r.unidad === 'm') return iso(a, m - 1 + r.cada, 1);
  const lunes = d - ((new Date(Date.UTC(a, m - 1, d)).getUTCDay() + 6) % 7);
  return r.unidad === 's' ? iso(a, m - 1, lunes + 7 * r.cada) : iso(a, m - 1, d + r.cada);
}

/** Deja de repetir un gasto. Lo ya apuntado se queda. */
export function quitaRepetido(gid, rid) {
  const g = grupo(gid);
  const r = g?.repetidos?.find((x) => x.id === rid);
  if (!r) return;
  Object.assign(r, { activa: false, modificado: horaTras(r.modificado) });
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
  const gasto = { id, concepto: r.concepto, importe, pagador: r.pagador, participantes: [...r.participantes], fijos: fijosEnProporcion(importe, r.participantes, r.fijos),
    categoria: r.categoria, catIA: categoriaPorReglas(r.concepto), fecha, creado: new Date().toISOString(), editado: false, eliminado: false, revision: null, repite: r.id };
  g.gastos.push(gasto);
  // El mismo id de entrada en todos los móviles: si dos lo apuntan antes de sincronizar, en Actividad sale una vez.
  anota(g, 'alta', gasto, null, importe, null, { id: `auto-${id}`, autor: r.pagador, auto: true });
  // Con la hora de la regla, o la del día antes si la regla cambió después: lo apuntado solo nunca gana a lo que una persona
  // haya hecho con ese gasto en otro móvil.
  const vispera = new Date(Date.parse(fecha) - 86_400_000).toISOString(), regla = r.modificado ?? r.creado ?? vispera;
  gasto.modificado = regla < vispera ? regla : vispera;
  return gasto;
}

/** ¿Ese fijo ya está apuntado en esa fecha? Otra persona puede haberlo hecho con el panel abierto. */
export const yaApuntado = (gid, rid, fecha) => !!grupo(gid)?.gastos.some((x) => x.id === `${rid}-${fecha}` && !x.eliminado);

/** Apunta un fijo de importe variable que ha llegado, con lo escrito en Nuevo gasto, en su fecha. Null si ya estaba apuntado. */
export function apuntaPendiente(gid, rid, fecha, datos) {
  const g = grupo(gid);
  const r = g?.repetidos?.find((x) => x.id === rid);
  if (!r) return guardaGasto(gid, datos);
  if (yaApuntado(gid, rid, fecha)) return null;
  if (fecha > r.hasta) r.hasta = fecha;
  if (datos.importe) r.importe = datos.importe; // la próxima vez se enseña como aproximado. Sin hora nueva: no revive una regla que alguien haya parado
  return guardaGasto(gid, datos, null, { id: `${rid}-${fecha}`, fecha, repite: rid });
}

/**
 * Apunta solos los gastos fijos que han llegado hasta hoy, en los grupos Casa en los que estoy.
 * Los de importe variable esperan a que alguien diga cuánto han sido. Devuelve cuántos ha apuntado.
 */
export function apuntaRepetidos(dia = hoy()) {
  let n = 0;
  const espera = !alDia && Date.now() - desde < ESPERA;
  esperan = false;
  for (const g of E.grupos) {
    if (!esCasa(g) || !g.yo) continue;
    if (espera && enNube(g)) {
      esperan = true;
      continue;
    }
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

/** ¿Ha cambiado la moneda del grupo desde que se apuntó? Entonces su importe es de la de antes: 30 € volverían como 30 ¥ (SPEC 3.25). */
export const deOtraMoneda = (g, gasto) => g.historial.some((h) => h.tipo === 'moneda' && h.hora > gasto.creado);

/** Devuelve false, sin tocar nada, si el gasto es de cuando el grupo tenía otra moneda. */
export function restauraGasto(gid, id) {
  const g = grupo(gid);
  const gasto = g.gastos.find((x) => x.id === id);
  if (deOtraMoneda(g, gasto)) return false;
  gasto.eliminado = false;
  anota(g, 'restauracion', gasto, null, gasto.importe);
  recalculaPagos(g);
  guarda();
  return true;
}

/** Lo que se guarda del gasto para compararlo después y poder volver a él (SPEC 3.6). */
function fotoDe(gasto) {
  const f = Object.fromEntries([...CAMPOS_EDICION, 'porLineas', 'fecha', 'lugar', 'ciudadPor'].map((k) => [k, structuredClone(gasto[k] ?? null)]));
  for (const k of ['fecha', 'lugar', 'ciudadPor']) if (f[k] == null) delete f[k];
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
  // Aprobar no cambia el gasto: conserva su hora, para no pisar una edición posterior que aún no haya llegado aquí (ver fusion.js).
  const { modificado } = gasto;
  anota(g, 'edicion-aprobada', gasto);
  gasto.revisado = gasto.modificado;
  if (modificado) gasto.modificado = modificado;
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
  const { lugar, ciudadPor, ...antes } = gasto.revision.antes;
  // Si vuelve a otro día, vuelve con la ciudad que tenía. La puesta a mano se queda, y la que llegó mientras tanto también.
  if (antes.fecha && antes.fecha !== gasto.fecha && gasto.ciudadPor !== 'mano') ponCiudad(gasto, { lugar, ciudadPor });
  Object.assign(gasto, structuredClone(antes), { catIA: categoriaPorReglas(antes.concepto), revision: null });
  for (const k of ['porLineas', 'original', 'ticket']) if (!antes[k]) delete gasto[k]; // lo puesto en la edición se va con ella
  gasto.fijos = fijosValidos(gasto.importe, gasto.participantes, gasto.fijos);
  anota(g, 'edicion', gasto, despues, gasto.importe, null, { vuelta: true });
  recalculaPagos(g);
  guarda();
  return true;
}

/** ¿Ha cambiado ese gasto desde que se abrió para editar? `visto`: su última hora entonces. Null si sigue igual. */
export function cambiadoDesde(gid, id, visto) {
  const x = grupo(gid)?.gastos.find((y) => y.id === id);
  if (!x || x.eliminado) return 'eliminado';
  return (x.modificado ?? x.creado) === visto ? null : 'cambiado';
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

/** Una tirada de verdad de la ruleta queda en Actividad (tipo `ruleta`). `invita`: quien ha salido lo paga todo. No avisa a nadie. */
export function anotaRuleta(gid, miembroId, invita) {
  const g = grupo(gid);
  if (!g?.miembros.some((m) => m.id === miembroId)) return;
  anota(g, 'ruleta', null, null, null, null, { miembro: miembroId, invita });
  guarda();
}

/**
 * Avisa a los demás móviles de lo que ha salido, solo si quien ha tirado lo pide (tipo `ruleta-aviso`).
 * Devuelve a cuántos móviles ha llegado, o null si no se ha podido saber (sin conexión, un ejemplo o el servidor aún no sabe de la ruleta).
 */
export async function avisaRuleta(gid, miembroId, invita) {
  const g = grupo(gid);
  if (!g || !enNube(g) || !g.miembros.some((m) => m.id === miembroId)) return null;
  anota(g, 'ruleta-aviso', null, null, null, null, { miembro: miembroId, invita });
  guarda();
  return subeYAvisa(gid, N.avisaRuleta);
}

/** Sube ya lo pendiente de un grupo y pide su aviso con `pide`. Null si no ha podido subir. */
async function subeYAvisa(gid, pide) {
  N.frenaAviso(gid);
  let vueltas = 0;
  do await sincroniza(); while (grupo(gid)?.sucio && !falloNube && ++vueltas < 3); // si ya había una pasada en marcha, hace falta otra
  const l = grupo(gid);
  return !l || l.sucio ? null : pide(gid);
}

/**
 * «Invito yo»: avisa a quien ya no debe nada (la entrada `invitacion` la ha dejado alternaPago). Devuelve a cuántos de sus móviles
 * ha llegado, o null si no se ha podido saber (sin conexión, un ejemplo o el servidor aún no sabe de invitaciones).
 */
export const avisaInvita = async (gid) => (grupo(gid) && enNube(grupo(gid)) ? subeYAvisa(gid, N.avisaInvita) : null);

/**
 * Marca o desmarca un pago como hecho y lo anota en el historial (tipos `pago` y `pago-quitado`).
 * Marcarlo añade una deuda saldada (SPEC 3.5); desmarcarlo la quita (borrado lógico, para que llegue a los demás).
 * Los demás pagos de la lista no cambian (ver domain/pagos.js). Marcarlo avisa a la otra persona del pago (SPEC 3.12). Devuelve cómo queda.
 * Con `invita` no se ha pagado: quien cobra lo perdona («Invito yo»). Cuenta igual en los saldos y en el historial es `invitacion`,
 * que un servidor sin actualizar no confunde con un pago.
 */
export function alternaPago(gid, clave, invita = false) {
  const g = grupo(gid);
  const p = cuentas(g).pagos.find((x) => x.clave === clave);
  if (!p) return false;
  if (p.hecho) {
    const x = g.gastos.find((y) => y.id === p.gasto);
    Object.assign(x, { eliminado: true, modificado: horaTras(x.modificado) });
  } else {
    const id = idDePago(g.gastos, clavePago(p));
    // Después de todo lo apuntado y de lo último que le pasó a ese mismo pago, aunque el reloj del móvil vaya atrasado.
    const hora = horaTras([...g.gastos.map((x) => x.creado), g.gastos.find((x) => x.id === id)?.modificado].reduce((a, b) => (b > a ? b : a), ''));
    g.gastos = [...g.gastos.filter((x) => x.id !== id), nuevaSaldada({ id, de: p.de, a: p.a, importe: p.importe, fecha: hoy(), hora, invita })];
  }
  anota(g, p.hecho ? 'pago-quitado' : invita ? 'invitacion' : 'pago', null, null, p.importe, null, { pago: { de: p.de, a: p.a }, ...(p.hecho && p.invita && { invita: true }) });
  guarda();
  return !p.hecho;
}
