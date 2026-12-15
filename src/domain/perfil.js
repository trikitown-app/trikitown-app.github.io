// Foto de perfil (SPEC 3.24): cálculos sin pantalla ni red.
// Un miembro guarda en `foto` la ruta de su foto en el almacén `perfiles` (`<id de usuario>/<id>.jpg`) o, en los
// grupos que solo viven en el móvil, la foto misma como `data:image/jpeg;base64,…`.

const UUID = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const RUTA = new RegExp(`^(${UUID})/${UUID}\\.jpg$`);
const DATOS = /^data:image\/jpeg;base64,[A-Za-z0-9+/]+=*$/;

/** Lado del cuadrado que se guarda: de sobra para el círculo más grande (64 px en pantallas de 3x). */
export const LADO = 256;
/** Lo más que se sube (el almacén admite algo más) y lo más que se guarda dentro de un grupo del móvil. */
export const MAX_NUBE = 100_000;
export const MAX_LOCAL = 60_000;

/** ¿Es una ruta del almacén de perfiles? */
export const esRutaPerfil = (x) => typeof x === 'string' && RUTA.test(x);
/** ¿Es una foto guardada dentro del grupo? */
export const esFotoLocal = (x) => typeof x === 'string' && x.length <= MAX_LOCAL * 1.4 && DATOS.test(x);
/** La carpeta (id de usuario) de una ruta, o null. */
export const duenoDe = (ruta) => (typeof ruta === 'string' ? RUTA.exec(ruta)?.[1] ?? null : null);

/** La foto de un miembro que llega de fuera: una ruta del almacén, una foto local o null. */
export const fotoValida = (x) => (esRutaPerfil(x) || esFotoLocal(x) ? x : null);

/** Ruta nueva para una foto de la persona. Cada foto lleva un nombre nuevo: nunca se sobrescribe. */
export const rutaPerfil = (usuario, id) => `${usuario}/${id}.jpg`;

/**
 * El recorte: el cuadrado más grande centrado en la foto y la medida a la que se dibuja, `lado` como mucho, sin agrandar.
 * @returns {{ x: number, y: number, s: number, lado: number }} origen y lado del cuadrado en la foto; lado del resultado
 */
export function recorteCuadrado(ancho, alto, lado = LADO) {
  const a = Math.max(1, Math.round(ancho));
  const h = Math.max(1, Math.round(alto));
  const s = Math.min(a, h);
  return { x: Math.floor((a - s) / 2), y: Math.floor((h - s) / 2), s, lado: Math.min(lado, s) };
}

/**
 * Las fotos de mi carpeta que ya se pueden borrar: todas menos la que uso.
 * @param {string} usuario mi id
 * @param {{ name: string }[]} archivos lo que hay en mi carpeta
 * @param {string|null} actual la ruta que uso ahora
 */
export function perfilesSobrantes(usuario, archivos, actual) {
  return archivos.map((a) => `${usuario}/${a.name}`).filter((r) => esRutaPerfil(r) && r !== actual);
}

/**
 * Mi foto según mis grupos, para un dispositivo que todavía no la tiene apuntada: la del miembro que soy,
 * en el primer grupo de la lista que la tenga en mi carpeta.
 * @param {{ yo?: string|null, miembros: { id: string, foto?: string }[] }[]} grupos
 */
export function fotoEnGrupos(grupos, usuario) {
  for (const g of grupos) {
    const f = g.miembros?.find((m) => m.id === g.yo)?.foto;
    if (duenoDe(f) === usuario) return f;
  }
  return null;
}
