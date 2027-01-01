// Nube: la base de datos compartida y las cuentas (Supabase).
// Solo habla con el servidor; qué se guarda y cuándo lo decide almacen.js.
// La dirección y la clave de aquí son públicas a propósito: lo que protege los datos son
// las reglas de la base de datos (cada persona solo lee los grupos en los que ha entrado).

import { esApp, WEB } from './plataforma.js?v=0.9.59';
import { txt } from './idioma.js?v=0.9.59';
import { rotuloValido } from '../domain/rotulo.js?v=0.9.59';

const DIRECCION = 'https://eyirpckaxfkzmxlgarvt.supabase.co';
const CLAVE_PUBLICA = 'sb_publishable_Id6-T9hYJDaEzQJvt3Pc-w_sFIsIlVB';

// La librería se carga antes, desde vendor/, y deja `supabase` como variable global.
// En las pruebas (Node) no existe: la nube queda apagada y la app funciona solo en el dispositivo.
const sb = globalThis.supabase?.createClient
  ? globalThis.supabase.createClient(DIRECCION, CLAVE_PUBLICA, { auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } })
  : null;

export const activa = !!sb;

/** @typedef {{ id: string, correo: string|null, anonimo: boolean, rotulo: string|null, muneco: boolean }} Usuario */
/** @type {Usuario|null} */
let actual = null;
/** Comprobante de la sesión, para llamar a la función de avisos sin esperar a la librería. */
let token = null;
const deSesion = (s) => {
  token = s?.access_token ?? null;
  return s?.user ? { id: s.user.id, correo: s.user.email ?? null, anonimo: !!s.user.is_anonymous, rotulo: rotuloValido(s.user.app_metadata?.rotulo), muneco: s.user.app_metadata?.muneco === true } : null;
};

/** Quién tiene la sesión abierta en este dispositivo, o null. */
export const usuario = () => actual;

/**
 * Recupera la sesión guardada (o la que llega en la dirección al volver de Google o de un correo).
 * @param {(evento: string, otraPersona: boolean) => void} alCambiar se llama cuando la sesión cambia
 */
export async function inicia(alCambiar) {
  if (!sb) return null;
  sb.auth.onAuthStateChange((evento, sesion) => {
    const antes = actual?.id ?? null;
    actual = deSesion(sesion);
    // Fuera de la llamada: la librería no admite que se le pidan cosas desde dentro de este aviso.
    setTimeout(() => alCambiar(evento, antes !== (actual?.id ?? null)), 0);
  });
  const { data } = await sb.auth.getSession();
  actual = deSesion(data.session);
  return actual;
}

let abriendo = null;
/** Si no hay sesión, abre una de invitado (sin correo ni contraseña). Si se pide dos veces a la vez, se abre una sola. */
export async function asegura() {
  if (actual) return actual;
  abriendo ??= (async () => {
    const { data, error } = await sb.auth.signInAnonymously();
    if (error) throw error;
    actual = deSesion(data.session);
    return actual;
  })().finally(() => (abriendo = null));
  return abriendo;
}

// ---------- Estadísticas de uso (SPEC 3.17) ----------

/**
 * Envía un lote de contadores anónimos. Va sin la sesión, a propósito: el servidor no sabe de quién es.
 * `keepalive` deja que salga aunque la app se esté cerrando.
 */
export function cuentaUso(lote, version) {
  return fetch(`${DIRECCION}/rest/v1/rpc/cuenta_uso`, {
    method: 'POST',
    keepalive: true,
    headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
    body: JSON.stringify({ p_lote: lote, p_version: version }),
  });
}

/**
 * Deja una sugerencia en el cajón. También sin la sesión: llega el texto, no quién lo ha escrito.
 * @returns {Promise<'bien'|'red'|'error'>}
 */
export async function enviaSugerencia(texto, idioma, version) {
  try {
    const r = await fetch(`${DIRECCION}/rest/v1/rpc/envia_sugerencia`, {
      method: 'POST',
      headers: { apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
      body: JSON.stringify({ p_texto: texto, p_idioma: idioma, p_version: version }),
    });
    return r.ok && (await r.json()) === true ? 'bien' : 'error';
  } catch {
    return 'red';
  }
}

// ---------- Importar de Tricount ----------

/**
 * Pide al servidor los datos de un grupo compartido de Tricount (función `importa-tricount`).
 * @param {string} clave la del enlace (tricount.com/<clave>)
 * @returns {Promise<{ Registry: object } | { error: 'no-existe'|'tricount'|'red'|'clave' }>}
 */
export async function leeTricount(clave) {
  try {
    const r = await fetch(`${DIRECCION}/functions/v1/importa-tricount`, {
      method: 'POST',
      headers: { apikey: CLAVE_PUBLICA, ...(token ? { Authorization: `Bearer ${token}` } : {}), 'Content-Type': 'application/json' },
      body: JSON.stringify({ clave }),
    });
    const datos = await r.json().catch(() => ({}));
    if (r.ok && datos.Registry) return datos;
    return { error: datos.error === 'no-existe' || datos.error === 'clave' ? datos.error : 'tricount' };
  } catch {
    return { error: 'red' };
  }
}

// ---------- Grupos ----------

async function rpc(nombre, args) {
  const { data, error } = await sb.rpc(nombre, args);
  if (error) throw error;
  return data;
}

/** Todos mis grupos: [{ id, datos, version, miembro }]. `miembro` es quién soy en cada uno. */
export async function trae() {
  const [grupos, accesos] = await Promise.all([sb.from('grupos').select('id,datos,version'), sb.from('accesos').select('grupo,miembro')]);
  if (grupos.error || accesos.error) throw grupos.error ?? accesos.error;
  const soy = new Map(accesos.data.map((a) => [a.grupo, a.miembro]));
  return grupos.data.map((g) => ({ ...g, miembro: soy.get(g.id) ?? null }));
}

/** Un grupo mío, o null. */
export async function uno(id) {
  const { data, error } = await sb.from('grupos').select('id,datos,version').eq('id', id).maybeSingle();
  if (error) throw error;
  return data;
}

/** Sube un grupo nuevo. Devuelve su versión. */
export const crea = (datos, miembro) => rpc('crea_grupo', { p_id: datos.id, p_datos: datos, p_miembro: miembro });
/** Guarda un grupo si en el servidor sigue la versión que yo tenía. Devuelve la nueva, o -1 si alguien escribió antes. */
export const guarda = (datos, version) => rpc('guarda_grupo', { p_id: datos.id, p_datos: datos, p_version: version });
/** Entra en un grupo con el código de su enlace. Devuelve { id, datos, version, miembro } o null si no existe. */
export const entra = (codigo, miembro = null) => rpc('entra_grupo', { p_codigo: codigo, p_miembro: miembro });
/** Apunta qué persona del grupo soy. */
export const soy = (id, miembro) => rpc('soy', { p_id: id, p_miembro: miembro });

/** Borra un grupo para todo el mundo. Solo lo consigue quien lo creó (SPEC 3.19). */
export const elimina = (id) => rpc('elimina_grupo', { p_id: id });
/** Quita mi acceso a un grupo: sigue para los demás. */
export const sale = (id) => rpc('sal_grupo', { p_id: id });
/** Por qué ya no veo un grupo: 'eliminado' (alguien lo borró), 'salido' (salí desde otro dispositivo) o null.
 *  Si la pregunta falla, lanza: tomarlo por un «no» dejaba en el móvil un grupo ya eliminado, o volvía a entrar en uno del que se salió. */
export const estado = (id) => rpc('estado_grupo', { p_id: id });

/** Avisa cada vez que cambia alguno de mis grupos en el servidor. */
export function escucha(alCambiar) {
  sb?.channel('grupos').on('postgres_changes', { event: '*', schema: 'public', table: 'grupos' }, () => alCambiar()).subscribe();
}

// ---------- Recuerdos del mapa (SPEC 3.22) ----------

/** Mis recuerdos: [{ id, datos }]. Solo veo los míos (regla de la tabla). */
export async function traeRecuerdos() {
  const { data, error } = await sb.from('recuerdos').select('id,datos');
  if (error) throw error;
  return data;
}
/** Guarda (o reemplaza) un recuerdo mío. */
export async function guardaRecuerdo(id, datos) {
  const { error } = await sb.from('recuerdos').upsert({ id, datos }, { onConflict: 'usuario,id' });
  if (error) throw error;
}
/** Borra un recuerdo mío. */
export async function borraRecuerdo(id) {
  const { error } = await sb.from('recuerdos').delete().eq('id', id);
  if (error) throw error;
}

// ---------- Fotos de tickets (SPEC 3.3) ----------
// Almacén privado `tickets`: las reglas de la base de datos solo dejan tocar la carpeta de un grupo a sus miembros.
const tickets = () => sb.storage.from('tickets');

/** Sube una foto ya reducida. Nunca sustituye otra: cada foto lleva un nombre nuevo. */
export async function subeTicket(ruta, blob) {
  await asegura();
  const { error } = await tickets().upload(ruta, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
  if (error) throw error;
}

/** Descarga una foto con la sesión. Devuelve el Blob. */
export async function bajaTicket(ruta) {
  const { data, error } = await tickets().download(ruta);
  if (error) throw error;
  return data;
}

/** Lo que hay en la carpeta de un grupo: [{ name, created_at }]. */
export async function listaTickets(grupo) {
  const { data, error } = await tickets().list(grupo, { limit: 1000 });
  if (error) throw error;
  return data ?? [];
}

/** Borra fotos que ya no usa ningún gasto. */
export async function borraTickets(rutas) {
  if (!rutas.length) return;
  const { error } = await tickets().remove(rutas);
  if (error) throw error;
}

// ---------- Foto de perfil (SPEC 3.24) ----------
// Almacén privado `perfiles`: una carpeta por persona (`<id de usuario>/<id>.jpg`). Subir y borrar, solo en la propia;
// leer, solo quien comparte algún grupo con el dueño (reglas de la base de datos).
const perfiles = () => sb.storage.from('perfiles');

/** Sube mi foto ya recortada. Nunca sustituye otra: cada foto lleva un nombre nuevo. */
export async function subePerfil(ruta, blob) {
  await asegura();
  const { error } = await perfiles().upload(ruta, blob, { contentType: 'image/jpeg', upsert: false, cacheControl: '31536000' });
  if (error) throw error;
}

/** Descarga la foto de alguien con la sesión. Devuelve el Blob. */
export async function bajaPerfil(ruta) {
  const { data, error } = await perfiles().download(ruta);
  if (error) throw error;
  return data;
}

/** Lo que hay en mi carpeta: [{ name }]. */
export async function listaMisPerfiles() {
  if (!actual) return [];
  const { data, error } = await perfiles().list(actual.id, { limit: 100 });
  if (error) throw error;
  return data ?? [];
}

/** Borra fotos de mi carpeta. */
export async function borraPerfiles(rutas) {
  if (!rutas.length) return;
  const { error } = await perfiles().remove(rutas);
  if (error) throw error;
}

// ---------- Avisos al móvil ----------

/** Guarda la suscripción de este dispositivo (endpoint y claves que da el navegador) y su formato. */
export const guardaSuscripcion = (endpoint, p256dh, auth, formato) =>
  rpc('guarda_suscripcion', { p_endpoint: endpoint, p_p256dh: p256dh, p_auth: auth, p_formato: formato });
/** En qué idioma llegan los avisos a este dispositivo ('es' o 'en'). Va aparte de guarda_suscripcion para no cambiarla. */
export const ponIdiomaAvisos = (endpoint, idioma) => rpc('pon_idioma_avisos', { p_endpoint: endpoint, p_idioma: idioma });
/** Deja de enviar avisos a este dispositivo. */
export const quitaSuscripcion = (endpoint) => rpc('quita_suscripcion', { p_endpoint: endpoint });

// Tras subir cambios de un grupo se pide a la función `avisa` que avise al resto.
// Se espera un poco para juntar cambios seguidos en un solo aviso; si la app se cierra antes, sale ya.
const ESPERA_AVISO = 2500;
const porAvisar = new Map();

/** Quita la espera de un grupo, para que el aviso salga con la próxima petición y no antes. */
export function frenaAviso(grupo) {
  clearTimeout(porAvisar.get(grupo));
  porAvisar.delete(grupo);
}

function envia(grupo) {
  frenaAviso(grupo);
  if (!token) return null;
  const pide = (keepalive) =>
    fetch(`${DIRECCION}/functions/v1/avisa`, {
      method: 'POST',
      keepalive,
      headers: { Authorization: `Bearer ${token}`, apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
      body: JSON.stringify({ grupo }),
    });
  // keepalive deja terminar la llamada aunque se cierre la app; si el navegador no lo admite aquí, sin él.
  return pide(true).catch(() => pide(false)).catch(() => null);
}

/** Pide ya un aviso y devuelve a cuántos móviles ha llegado, o null si no se sabe. `que`: el campo de la respuesta que lo cuenta. */
async function avisaYa(grupo, que) {
  const r = await envia(grupo);
  const d = r?.ok ? await r.json().catch(() => null) : null;
  return Number.isInteger(d?.[que]) ? d[que] : null;
}
export const avisaRuleta = (grupo) => avisaYa(grupo, 'ruleta');
export const avisaInvita = (grupo) => avisaYa(grupo, 'invita');

/** Pide avisar a los demás miembros de un grupo de lo que se acaba de subir. */
export function avisa(grupo) {
  if (!sb) return;
  clearTimeout(porAvisar.get(grupo));
  porAvisar.set(grupo, setTimeout(() => envia(grupo), ESPERA_AVISO));
}
if (typeof document !== 'undefined') {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') for (const g of [...porAvisar.keys()]) envia(g);
  });
}

// ---------- Cuentas ----------

// Dentro de la app de iPhone los correos de confirmación vuelven a la web publicada (SPEC 3.18).
const aqui = () => (esApp ? WEB : location.origin + location.pathname);

const MENSAJES = {
  invalid_credentials: txt('Correo o contraseña incorrectos'),
  email_not_confirmed: txt('Confirma antes tu correo con el enlace que te enviamos'),
  weak_password: txt('La contraseña necesita al menos 8 caracteres'),
  same_password: txt('Esa ya es tu contraseña'),
  user_already_exists: txt('Ese correo ya tiene cuenta. Entra con tu contraseña'),
  email_exists: txt('Ese correo ya tiene cuenta. Entra con tu contraseña'),
  email_address_invalid: txt('Ese correo no parece válido'),
  validation_failed: txt('Revisa el correo y la contraseña'),
  over_email_send_rate_limit: txt('Se han enviado demasiados correos seguidos. Prueba dentro de un rato'),
  over_request_rate_limit: txt('Demasiados intentos. Prueba dentro de un rato'),
};
/** ¿El servidor ha rechazado la contraseña? Solo entonces se marca su campo. */
const esClave = (error) => error?.code === 'invalid_credentials' || error?.code === 'weak_password';
/** Texto para la persona a partir de un error del servidor. */
const dice = (error) => MENSAJES[error?.code] ?? (error?.name === 'AuthRetryableFetchError' || error instanceof TypeError ? txt('Sin conexión. Prueba otra vez') : txt('No se ha podido. Prueba otra vez'));

/** Crea una cuenta con correo y contraseña. Devuelve { error, clave } (`clave`: es por la contraseña) o { confirmar: true } si falta abrir el correo. */
export async function registra(correo, clave) {
  const { data, error } = await sb.auth.signUp({ email: correo, password: clave, options: { emailRedirectTo: aqui() } });
  if (error) return { error: dice(error), clave: esClave(error) };
  // Con un correo ya registrado el servidor no lo dice (para no delatar a nadie): devuelve una cuenta sin identidades.
  if (data.user && !data.user.identities?.length) return { error: MENSAJES.user_already_exists };
  return { confirmar: !data.session };
}

export async function entraCorreo(correo, clave) {
  const { error } = await sb.auth.signInWithPassword({ email: correo, password: clave });
  return error ? { error: dice(error), clave: esClave(error) } : {};
}

/** ¿Está activado el acceso con Google en el servidor? */
export async function hayGoogle() {
  try {
    const r = await fetch(`${DIRECCION}/auth/v1/settings`, { headers: { apikey: CLAVE_PUBLICA } });
    return !!(await r.json()).external?.google;
  } catch {
    return false;
  }
}

/** Lleva a la pantalla de Google; al volver, la sesión ya está abierta. */
export async function entraGoogle() {
  const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo: aqui() } });
  return error ? { error: dice(error) } : {};
}

/**
 * Entra con el comprobante que da el botón de Google, sin pasar por la página de Supabase.
 * @param {string} token comprobante firmado por Google
 * @param {string} nonce número de un solo uso, sin resumir (a Google se le dio su resumen)
 */
export async function entraGoogleToken(token, nonce) {
  const { error } = await sb.auth.signInWithIdToken({ provider: 'google', token, nonce });
  return error ? { error: dice(error) } : {};
}

/**
 * Entra con el comprobante que consigue la app de iPhone, de Apple o de Google (SPEC 3.18).
 * @param {'apple'|'google'} proveedor
 * @param {{ token: string, nonce: string, acceso?: string, nombre?: string, codigo?: string }} c lo que devuelve `pideAccesoNativo`
 */
export async function entraNativo(proveedor, c) {
  const { error } = await sb.auth.signInWithIdToken({ provider: proveedor, token: c.token, nonce: c.nonce, ...(c.acceso ? { access_token: c.acceso } : {}) });
  if (error) return { error: dice(error) };
  // Apple solo da el nombre la primera vez: se guarda en la cuenta, sin frenar la entrada si falla.
  if (c.nombre) await sb.auth.updateUser({ data: { full_name: c.nombre } }).catch(() => null);
  // El servidor guarda el permiso de Apple para poder retirarlo si se borra la cuenta. No frena la entrada.
  if (proveedor === 'apple' && c.codigo) appleCuenta({ accion: 'guarda', codigo: c.codigo });
  return {};
}

/**
 * Llama a la función `apple-cuenta` con la sesión actual. Nunca falla hacia fuera: entrar y borrar la cuenta
 * siguen aunque Apple o la función no contesten.
 * @param {{ accion: 'guarda', codigo: string } | { accion: 'retira' }} cuerpo
 */
async function appleCuenta(cuerpo) {
  try {
    const { data } = await sb.auth.getSession();
    const ficha = data?.session?.access_token;
    if (!ficha) return;
    await fetch(`${DIRECCION}/functions/v1/apple-cuenta`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${ficha}`, apikey: CLAVE_PUBLICA, 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
    });
  } catch {
    // Sin red o sin función: no hay nada que hacer aquí.
  }
}

export async function cambiaClave(clave) {
  const { error } = await sb.auth.updateUser({ password: clave });
  return error ? { error: dice(error) } : {};
}

/** Envía un correo con un enlace para poner una contraseña nueva. */
export async function olvido(correo) {
  const { error } = await sb.auth.resetPasswordForEmail(correo, { redirectTo: aqui() });
  return error ? { error: dice(error) } : {};
}

/** Borra la cuenta en el servidor (SPEC 7) y cierra la sesión aquí. */
export async function borraCuenta() {
  // Antes de borrar: si se entró con Apple, se retira el permiso de la app en esa cuenta de Apple (Apple lo exige).
  await appleCuenta({ accion: 'retira' });
  // Mi foto de perfil se borra antes: después ya no habría sesión para hacerlo (la base de datos no borra ficheros).
  const mias = await listaMisPerfiles().catch(() => null);
  if (!mias) return { error: txt('No se ha podido borrar la cuenta. Prueba otra vez') };
  try {
    await borraPerfiles(mias.map((a) => `${actual.id}/${a.name}`));
  } catch {
    return { error: txt('No se ha podido borrar la cuenta. Prueba otra vez') };
  }
  const { error } = await sb.rpc('borrar_mi_cuenta');
  if (error) return { error: txt('No se ha podido borrar la cuenta. Prueba otra vez') };
  await sb.auth.signOut({ scope: 'local' }).catch(() => null);
  actual = null;
  return {};
}

/** Cierra la sesión en este dispositivo. */
export async function sal() {
  await sb.auth.signOut({ scope: 'local' });
  actual = null;
}
