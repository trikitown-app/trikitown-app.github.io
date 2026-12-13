// Reglas del formulario de reparto que no son cálculo de saldos. Puras: sin interfaz ni red.

/**
 * El chip "Todos" del reparto (SPEC 3.3): con todos marcados los desmarca; si falta alguno, los marca a todos.
 * @param {string[]} ids miembros del grupo, en su orden
 * @param {string[]} participantes los marcados ahora
 * @returns {string[]}
 */
export const alternaTodos = (ids, participantes) => (ids.every((id) => participantes.includes(id)) ? [] : [...ids]);
