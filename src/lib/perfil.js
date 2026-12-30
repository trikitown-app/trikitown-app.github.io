// Foto de perfil (SPEC 3.24): recortar y reducir en el móvil, subir, enseñar y borrar.
// El recorte y qué fotos sobran los decide domain/perfil.js; aquí solo el lienzo y la red.
// Una sola foto para todos mis grupos: el ajuste `miFoto` guarda { ruta, datos } (la ruta en el almacén `perfiles`
// y la misma foto como `data:`), y almacen.js la pone en el miembro que soy de cada grupo.
import * as N from './nube.js?v=0.9.55';
import * as A from './almacen.js?v=0.9.55';
import { abre, comprime, aTexto } from './tickets.js?v=0.9.55';
import { recorteCuadrado, rutaPerfil, esRutaPerfil, esFotoLocal, duenoDe, perfilesSobrantes, fotoEnGrupos, MAX_LOCAL } from '../domain/perfil.js?v=0.9.55';
import { ponUrlFoto } from '../ui/html.js?v=0.9.55';

/** Fotos ya descargadas: ruta → dirección `blob:`. */
const listas = new Map();
/** Descargas en curso (ruta → promesa de su dirección), y las que fallaron (ruta → hora) para no repetirlas en cada repintado. */
const pedidas = new Map();
const fallidas = new Map();
const REINTENTO = 5 * 60_000;

/** Cambia en pantalla los círculos que esperaban esta foto, sin repintar nada más. */
function ensena(ruta, url) {
  for (const el of document.querySelectorAll('.av[data-foto]')) {
    if (el.dataset.foto !== ruta) continue;
    el.removeAttribute('data-foto');
    el.classList.remove('em');
    el.classList.add('foto');
    el.innerHTML = '';
    const img = document.createElement('img');
    img.alt = '';
    img.src = url;
    el.append(img);
  }
}

/** Descarga una foto y la enseña donde se la esperaba. Devuelve su dirección, o null si no se puede ver. */
function pide(foto) {
  if (!pedidas.has(foto)) {
    pedidas.set(foto, N.bajaPerfil(foto)
      .then(
        (blob) => {
          const url = URL.createObjectURL(blob);
          listas.set(foto, url);
          ensena(foto, url);
          return url;
        },
        () => (fallidas.set(foto, Date.now()), null), // sin conexión, ya no está o no compartimos grupo: sale el emoji o la inicial
      )
      .finally(() => pedidas.delete(foto)));
  }
  return pedidas.get(foto);
}

/** La dirección para enseñar una foto de perfil, o null si todavía no está (y entonces se pide). */
function urlDe(foto) {
  if (esFotoLocal(foto)) return foto;
  if (!esRutaPerfil(foto)) return null;
  if (listas.has(foto)) return listas.get(foto);
  if (N.activa && N.usuario() && Date.now() - (fallidas.get(foto) ?? 0) >= REINTENTO) pide(foto);
  return null;
}
ponUrlFoto(urlDe);

const ESPERA_FOTO = 4000; // lo más que una imagen para compartir espera a una foto que aún no se ha bajado

/**
 * Las fotos de estas personas, ya cargadas para dibujarlas en una imagen (el informe y la tarjeta de recordar).
 * La mía sale de la copia del móvil, también sin conexión. Quien no tiene foto, o no se puede ver, no está en el mapa.
 * @param {{ foto?: string|null }[]} miembros
 * @returns {Promise<Map<string, HTMLImageElement>>} foto → imagen
 */
export async function fotosDe(miembros) {
  const fotos = new Map(), mia = A.ajuste('miFoto');
  await Promise.all([...new Set(miembros.map((m) => m.foto).filter(Boolean))].map(async (foto) => {
    const local = mia?.ruta === foto && esFotoLocal(mia.datos) ? mia.datos : null;
    let url = local ?? urlDe(foto);
    if (!url && esRutaPerfil(foto) && N.activa && N.usuario()) {
      url = await Promise.race([pide(foto), new Promise((ok) => setTimeout(ok, ESPERA_FOTO, null))]);
    }
    if (!url) return;
    const img = new Image();
    img.src = url;
    await img.decode().then(() => fotos.set(foto, img), () => null); // una foto estropeada no deja sin informe
  }));
  return fotos;
}

/** La foto elegida, recortada en el cuadrado centrado y reducida a JPEG. */
async function recorta(archivo) {
  const img = await abre(archivo);
  const r = recorteCuadrado(img.naturalWidth, img.naturalHeight);
  const lienzo = document.createElement('canvas');
  lienzo.width = lienzo.height = r.lado;
  const c = lienzo.getContext('2d');
  c.fillStyle = '#fff'; // una foto con transparencia no se queda negra en JPEG
  c.fillRect(0, 0, r.lado, r.lado);
  c.imageSmoothingQuality = 'high';
  c.drawImage(img, r.x, r.y, r.s, r.s, 0, 0, r.lado, r.lado);
  return comprime(lienzo, MAX_LOCAL); // cabe dentro de un grupo del móvil y, de sobra, en el almacén
}

/** Sube la foto a mi carpeta y la deja lista para enseñarla. Devuelve su ruta. */
async function sube(blob) {
  const yo = await N.asegura();
  const ruta = rutaPerfil(yo.id, crypto.randomUUID());
  await N.subePerfil(ruta, blob);
  listas.set(ruta, URL.createObjectURL(blob));
  return ruta;
}

/** Borra de mi carpeta las fotos que ya no uso, cuando mis grupos ya llevan la nueva. */
async function limpia() {
  const yo = N.usuario();
  if (!yo) return;
  try {
    await A.sincroniza();
    const actual = A.ajuste('miFoto')?.ruta ?? null;
    await N.borraPerfiles(perfilesSobrantes(yo.id, await N.listaMisPerfiles(), duenoDe(actual) === yo.id ? actual : null));
  } catch {
    // sin conexión: se intenta la próxima vez que cambie la foto
  }
}

/** Pone una foto nueva desde un fichero de la cámara o la fototeca. Falla si no se puede leer o subir. */
export async function ponFoto(archivo) {
  let blob;
  try {
    blob = await recorta(archivo);
  } catch (e) {
    throw Object.assign(e ?? new Error('foto'), { alLeer: true });
  }
  const datos = await aTexto(blob);
  const ruta = N.activa ? await sube(blob) : null; // sin servidor (las pruebas) solo va a los grupos del móvil
  A.ponMiFoto({ ruta, datos });
  limpia();
}

/** Quita mi foto de todos mis grupos y la borra del almacén. */
export function quitaFoto() {
  A.ponMiFoto(null);
  limpia();
}

/** Mi foto como la pinta avatar(): la de la nube si la hay, si no la del móvil. */
export function miFoto() {
  const f = A.ajuste('miFoto');
  return f?.ruta || f?.datos || null;
}

/** La foto guardada como `data:` vuelve a ser un Blob (sin fetch: la CSP no deja pedir direcciones `data:`). */
function deTexto(datos) {
  const bin = atob(datos.slice(datos.indexOf(',') + 1));
  const b = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
  return new Blob([b], { type: 'image/jpeg' });
}

let revisando = false;
/**
 * Tras cada sincronización, pone al día mi foto con la sesión que hay:
 * - Un dispositivo sin la foto apuntada la toma de mis grupos (la puse en otro móvil).
 * - Si la sesión es otra (de invitado a cuenta) o la foto se puso sin servidor, se sube a mi carpeta.
 */
export async function revisa() {
  const yo = N.usuario();
  if (revisando || !N.activa || !yo) return;
  revisando = true;
  try {
    const f = A.ajuste('miFoto');
    if (!f) {
      const ruta = fotoEnGrupos(A.grupos(), yo.id);
      if (!ruta) return;
      const blob = await N.bajaPerfil(ruta);
      listas.set(ruta, URL.createObjectURL(blob));
      A.ponMiFoto({ ruta, datos: await aTexto(blob) });
    } else if (f.datos && duenoDe(f.ruta) !== yo.id) {
      A.ponMiFoto({ ruta: await sube(deTexto(f.datos)), datos: f.datos });
    }
  } catch {
    // sin conexión: se intenta en la próxima sincronización
  } finally {
    revisando = false;
  }
}
