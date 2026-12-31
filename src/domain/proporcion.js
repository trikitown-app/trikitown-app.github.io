// Los importes a mano de un gasto fijo cuando cambia lo que cuesta. Cálculo puro, en céntimos enteros.

import { fijosValidos } from './saldos.js?v=0.9.57';

/**
 * Los importes a mano para otro importe, guardando la proporción: si de 1.000 € se pagaban 600 y 400, de 1.100 € son 660 y 440.
 * Sin esto, al subir el alquiler se pasaba a partes iguales sin decirlo. Los céntimos sueltos van a quien más se acerca al siguiente.
 * Si lo escrito a mano no es de todos y sigue cabiendo, se queda igual y el resto se reparte entre los demás; si ya no cabe, baja en proporción.
 * @param {number} importe
 * @param {string[]} participantes
 * @param {Record<string, number>|null|undefined} fijos
 * @param {number} [antes] lo que costaba; hace falta si lo escrito a mano no es de todos
 */
export function fijosEnProporcion(importe, participantes, fijos, antes = 0) {
  const validos = fijosValidos(importe, participantes, fijos);
  if (validos || !fijos) return validos;
  const suyos = Object.entries(fijos).filter(([id]) => participantes.includes(id));
  const deTodos = suyos.length === new Set(participantes).size;
  const total = deTodos ? suyos.reduce((a, [, c]) => a + c, 0) : antes;
  if (!(total > 0)) return null;
  const filas = suyos.map(([id, c]) => {
    const exacto = (BigInt(c) * BigInt(importe)) / BigInt(total);
    return { id, c: Number(exacto), resto: Number((BigInt(c) * BigInt(importe)) % BigInt(total)) };
  });
  let faltan = !deTodos ? 0 : importe - filas.reduce((a, f) => a + f.c, 0);
  for (const f of [...filas].sort((a, b) => b.resto - a.resto || (a.id < b.id ? -1 : 1))) if (faltan-- > 0) f.c++;
  return fijosValidos(importe, participantes, Object.fromEntries(filas.map((f) => [f.id, f.c])));
}
