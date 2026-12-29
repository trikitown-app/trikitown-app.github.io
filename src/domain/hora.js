// La hora de los cambios, para juntar copias del mismo grupo hechas en varios móviles. Cálculo puro.

/**
 * La hora de un apunte nuevo, siempre posterior a `ultima`. El reloj de un móvil puede ir atrasado: sin esto, un pago
 * quedaría antes del gasto que lo causó y la lista cambiaría, o un cambio nuevo perdería contra uno viejo al juntar copias.
 * @param {string} [ultima] hora ISO del último apunte o del último cambio
 * @param {Date} [reloj]
 * @returns {string} hora ISO
 */
export function horaTras(ultima = '', reloj = new Date()) {
  const ahora = reloj.toISOString();
  if (!(ultima >= ahora)) return ahora;
  const t = Date.parse(/Z$/.test(ultima) ? ultima : `${ultima}Z`);
  return Number.isFinite(t) ? new Date(t + 1).toISOString() : ahora;
}

const fecha = (x) => x.modificado ?? x.creado ?? '';
/** El mismo texto para el mismo contenido, vengan sus campos en el orden que vengan (la base de datos los cambia de orden). */
const enTexto = (x) => JSON.stringify(x, (_, v) => (v && typeof v === 'object' && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : 1))) : v));

/**
 * ¿Se queda `x` y no `otro`? Gana el cambio más reciente; a la misma hora, uno fijo: si cada móvil se quedara con el suyo,
 * nunca se pondrían de acuerdo.
 */
export const gana = (x, otro) => (fecha(x) === fecha(otro) ? enTexto(x) >= enTexto(otro) : fecha(x) > fecha(otro));
