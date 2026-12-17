// Tipo de un error para las estadísticas de uso anónimas (SPEC 3.17).
// Solo sale una palabra de una lista fija: nunca el mensaje, la pila ni nada que haya escrito alguien.

/** Los tipos posibles. Caben en el «tramo» del servidor: minúsculas y guiones, hasta 20 letras. */
export const TIPOS = ['red', 'sesion', 'servidor', 'abortado', 'espacio', 'permiso', 'externo', 'tipo', 'referencia', 'sintaxis', 'rango', 'otro'];

const DE_JS = { TypeError: 'tipo', ReferenceError: 'referencia', SyntaxError: 'sintaxis', RangeError: 'rango' };

/**
 * @param {unknown} e el error: `ev.error ?? ev.message` de un evento `error`, o `ev.reason` de `unhandledrejection`
 * @returns {string} uno de TIPOS
 */
export function tipoError(e) {
  if (e == null) return 'otro';
  const obj = typeof e === 'object' ? /** @type {Record<string, unknown>} */ (e) : null;
  const nombre = String(obj?.name ?? '');
  const mensaje = typeof e === 'string' ? e : String(obj?.message ?? '');
  // Un script de otro dominio (Google, la librería de Supabase) solo deja ver «Script error.».
  if (/^script error\.?$/i.test(mensaje.trim())) return 'externo';
  if (nombre === 'AbortError') return 'abortado';
  if (nombre === 'QuotaExceededError') return 'espacio';
  if (nombre === 'NotAllowedError' || nombre === 'SecurityError') return 'permiso';
  // Sin conexión: cada navegador lo dice a su manera.
  if (/failed to fetch|networkerror|load failed|network request failed|network connection was lost|internet connection appears to be offline/i.test(mensaje)) return 'red';
  // Errores de la sesión de Supabase (AuthApiError, AuthSessionMissingError…).
  if (nombre.startsWith('Auth')) return 'sesion';
  // Respuestas de error de la base de datos (PostgREST trae `code`; otras, `status`).
  if (obj && ((typeof obj.code === 'string' && /^(PGRST\d+|[0-9A-Z]{5})$/.test(obj.code)) || (typeof obj.status === 'number' && obj.status >= 400))) return 'servidor';
  return DE_JS[nombre] ?? 'otro';
}
