// Personas de un Triki. Cálculo puro: no sabe nada de red ni de pantallas.

/**
 * Quién ha entrado ya en el Triki: quien lo creó y quien ha hecho algo en él (entrar por el enlace también queda apuntado).
 * A quien se añadió a mano y no ha entrado nunca se le puede elegir en «¿Quién eres?» (SPEC 7).
 * @param {{ creador?: string|null, miembros: { id: string }[], historial?: { autor: string|null }[] }} g
 * @returns {Set<string>} ids de miembros
 */
export function yaDentro(g) {
  const activos = new Set([g.creador, ...(g.historial ?? []).map((h) => h.autor)]);
  return new Set(g.miembros.map((m) => m.id).filter((id) => activos.has(id)));
}
