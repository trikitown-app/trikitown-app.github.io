// Avisos al móvil (Web Push), SPEC 3.12. Pide el permiso, registra el service worker (sw.js)
// y guarda en la nube dónde enviar los avisos de este dispositivo.
// La clave de aquí es la pública: la privada, la que firma los avisos, solo está en Supabase.
import { esApp } from './plataforma.js?v=0.9.59';
import * as N from './nube.js?v=0.9.59';
import { txt, idioma } from './idioma.js?v=0.9.59';

const CLAVE_PUBLICA = 'BBAdVdUAkElzU4J307u5UnRcq9niw0dfY9P8C-en0BFerCFxnmuQKalCpzswbxWW7kIo5Y97t8wx7OyWg2N8ZVo';

/** Formatos del aviso: [valor, nombre, explicación]. */
export const FORMATOS = [
  ['completa', txt('Completa'), txt('Quién añadió qué, el importe y tu saldo en ese grupo.')],
  ['saldo', txt('Compacta'), txt('Una línea: el gasto, su importe y tu saldo. Solo si cambia tu saldo.')],
];

// Dentro de la app de iPhone no hay Web Push: los avisos son los del sistema de Apple y se piden a la app
// por el puente `avisos` (ios/TrikiTown/Avisos.swift). El iPhone se guarda como una dirección de Apple.
const puente = esApp ? globalThis.webkit?.messageHandlers?.avisos ?? null : null;
const pide = (que) => puente.postMessage({ que });
/** Lo que se guarda en p256dh y auth cuando el dispositivo es un iPhone con la app: allí no hay claves de cifrado. */
export const SIN_CLAVE = 'apns';
/** ¿Es la dirección de un iPhone en el servicio de avisos de Apple? */
export const esDireccionApple = (d) => typeof d === 'string' && /^https:\/\/api\.(sandbox\.)?push\.apple\.com\/3\/device\/[0-9a-f]{64,200}$/.test(d);

const hayWeb = typeof navigator !== 'undefined' && 'serviceWorker' in navigator && typeof PushManager !== 'undefined' && typeof Notification !== 'undefined';
/** ¿Aquí se pueden recibir avisos? En iPhone, en la app o con la web en la pantalla de inicio. */
export const hay = esApp ? !!puente : hayWeb; // en la app solo por su puente: la vista web de Android no recibe avisos

// En la app el permiso se pregunta al sistema, que tarda un instante: se espera aquí (con tope) para que el resto lo lea sin esperar.
let permisoApp = 'default';
let ajustesApp = false;
const conTope = (promesa, siNo) => Promise.race([promesa.catch(() => siNo), new Promise((r) => setTimeout(() => r(siNo), 800))]);
/** Pregunta el permiso al sistema y, si está bloqueado, si esta versión de la app sabe abrir los ajustes del iPhone (desde la 1.1). */
async function miraPermiso() {
  permisoApp = await conTope(pide('estado'), permisoApp);
  ajustesApp = permisoApp === 'denied' && (await conTope(pide('puedeAjustes'), false)) === true;
}
if (puente) await miraPermiso();
/** 'default' (aún no se ha preguntado), 'granted' o 'denied'. */
export const permiso = () => (puente ? permisoApp : hay ? Notification.permission : 'denied');

/** ¿Están bloqueados y puede la app llevar a los ajustes del iPhone? (SPEC 3.12) */
export const hayAjustes = () => ajustesApp;
/** Abre los ajustes de TrikiTown en el iPhone. */
export const abreAjustes = () => pide('ajustes').catch(() => false);
/** Al volver a la app: ¿ha cambiado el permiso mientras tanto? En el navegador se lee siempre al momento. */
export async function haCambiado() {
  if (!puente) return false;
  const antes = permisoApp;
  await miraPermiso();
  return permisoApp !== antes;
}

/** Dirección de Apple de este iPhone, o null si el sistema no la da. */
async function direccionApp() {
  const d = await pide('direccion').catch(() => null);
  return esDireccionApple(d) ? d : null;
}
// Los avisos llegan en el idioma de la app. Se apunta cuál sabe ya el servidor, para decírselo otra vez solo si cambia.
const CLAVE_IDIOMA = 'trikitown.idiomaAvisos';
/** Si el servidor aún no sabe de idiomas, falla sin ruido: los avisos siguen llegando, en español. */
async function ponIdioma(endpoint) {
  try {
    await N.ponIdiomaAvisos(endpoint, idioma());
    localStorage.setItem(CLAVE_IDIOMA, idioma());
  } catch {}
}
/** ¿El idioma de la app ha cambiado desde la última vez que se le dijo al servidor? */
export const idiomaPendiente = () => {
  try { return localStorage.getItem(CLAVE_IDIOMA) !== idioma(); } catch { return false; }
};

async function guardaApp(formato) {
  const d = await direccionApp();
  if (!d) return false;
  await N.asegura();
  await N.guardaSuscripcion(d, SIN_CLAVE, SIN_CLAVE, formato);
  await ponIdioma(d);
  return true;
}

const bytes = (b64) => Uint8Array.from(atob(b64.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const registro = async () => (await navigator.serviceWorker.getRegistration('./')) ?? navigator.serviceWorker.register('sw.js', { scope: './' });
const suscripcion = async () => (await navigator.serviceWorker.getRegistration('./'))?.pushManager.getSubscription() ?? null;

async function guarda(sub, formato) {
  const { endpoint, keys } = sub.toJSON();
  await N.asegura(); // un invitado también recibe avisos: su sesión anónima es la que se guarda
  await N.guardaSuscripcion(endpoint, keys.p256dh, keys.auth, formato);
  await ponIdioma(endpoint);
}

/**
 * Pide permiso y activa los avisos en este dispositivo. Llamar desde un toque: el sistema lo exige.
 * @returns {Promise<'granted'|'denied'|'default'|'error'>}
 */
export async function activa(formato) {
  if (puente) {
    try {
      permisoApp = await pide('permiso');
      if (permisoApp !== 'granted') {
        await miraPermiso();
        return permisoApp;
      }
      return (await guardaApp(formato)) ? 'granted' : 'error';
    } catch {
      return 'error';
    }
  }
  if (!hay) return 'denied';
  const p = await Notification.requestPermission();
  if (p !== 'granted') return p;
  try {
    const reg = await registro();
    await navigator.serviceWorker.ready;
    const sub = (await reg.pushManager.getSubscription()) ?? (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(CLAVE_PUBLICA) }));
    await guarda(sub, formato);
    return 'granted';
  } catch {
    return 'error';
  }
}

/** Cambia el formato, o vuelve a guardar la suscripción a nombre de la sesión actual. */
export async function actualiza(formato) {
  if (puente) return permiso() === 'granted' && guardaApp(formato).catch(() => false);
  if (!hay || permiso() !== 'granted') return false;
  const sub = await suscripcion().catch(() => null);
  if (!sub) return false;
  await guarda(sub, formato).catch(() => null);
  return true;
}

/** Apaga los avisos en este dispositivo. */
export async function desactiva() {
  if (puente) {
    const d = await direccionApp();
    if (d) await N.quitaSuscripcion(d).catch(() => null);
    return;
  }
  if (!hay) return;
  const sub = await suscripcion().catch(() => null);
  if (!sub) return;
  await N.quitaSuscripcion(sub.endpoint).catch(() => null);
  await sub.unsubscribe().catch(() => null);
}

/** Al abrir la app se quita el globo del icono. */
export function limpiaGlobo() {
  if (puente) {
    pide('globo').catch(() => {});
    // De paso se relee el permiso: puede haber cambiado en los ajustes del iPhone mientras la app estaba detrás.
    pide('estado').then((p) => (permisoApp = p)).catch(() => {});
    return;
  }
  if (typeof navigator !== 'undefined' && navigator.clearAppBadge) navigator.clearAppBadge().catch(() => {});
}

/** Tocar un aviso con la app ya abierta: el service worker dice qué grupo abrir. */
export function alTocarAviso(fn) {
  if (puente) {
    // La app guarda el grupo del aviso tocado hasta que la página lo pide: al cargar, y cuando la app avisa con un evento.
    const recoge = () => pide('pendiente').then((g) => g && fn(String(g))).catch(() => {});
    addEventListener('aviso-tocado', recoge);
    recoge();
    return;
  }
  if (hay) navigator.serviceWorker.addEventListener('message', (ev) => ev.data?.abre && fn(String(ev.data.abre)));
}
