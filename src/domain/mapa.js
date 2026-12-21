// Mapa de Trikis (SPEC 3.21): lo que lleva gastado quien mira, por país. Cálculo puro, en céntimos.

/**
 * @typedef {{ id: string, pais?: string|null, ciudad?: string|null, mio: number }} Sitio un grupo: dónde es y lo que llevo gastado yo en él
 * @param {Sitio[]} sitios mis grupos (sin los archivados)
 * @returns {{ total: number, paises: { iso: string, gastado: number, grupos: string[], ciudades: string[] }[], ciudades: number, sinLugar: string[] }}
 *   `total`: lo gastado en los grupos con lugar. `paises`: de más a menos gastado. `ciudades`: cuántas distintas.
 *   `sinLugar`: los grupos que no salen en el mapa.
 */
export function porPais(sitios) {
  const paises = new Map();
  const sinLugar = [];
  let total = 0;
  let ciudades = 0;
  for (const s of sitios) {
    if (!s.pais) {
      sinLugar.push(s.id);
      continue;
    }
    let p = paises.get(s.pais);
    if (!p) paises.set(s.pais, (p = { iso: s.pais, gastado: 0, grupos: [], ciudades: [] }));
    p.gastado += s.mio;
    p.grupos.push(s.id);
    total += s.mio;
    const ciudad = (s.ciudad ?? '').trim();
    if (ciudad && !p.ciudades.some((c) => c.toLowerCase() === ciudad.toLowerCase())) {
      p.ciudades.push(ciudad);
      ciudades++;
    }
  }
  return { total, paises: [...paises.values()].sort((a, b) => b.gastado - a.gastado || a.iso.localeCompare(b.iso)), ciudades, sinLugar };
}

/** Deja un lugar listo para guardar: país en dos letras mayúsculas y ciudad recortada; null si no hay país. */
export function lugarLimpio(lugar) {
  const pais = String(lugar?.pais ?? '').trim().toUpperCase();
  if (!/^[A-Z]{2}$/.test(pais)) return null;
  const ciudad = String(lugar?.ciudad ?? '').trim().slice(0, 40);
  return ciudad ? { pais, ciudad } : { pais };
}

/** ¿Son el mismo lugar? */
export const mismoLugar = (a, b) => (a?.pais ?? null) === (b?.pais ?? null) && (a?.ciudad ?? null) === (b?.ciudad ?? null);

/**
 * Recuerdo del mapa (SPEC 3.22): lo que queda de un grupo eliminado «solo de la lista».
 * Deja uno listo para guardar o enseñar, o null si no vale (sin país, nombre vacío, importe raro).
 * @param {string} id el id del grupo que fue
 * @param {any} d { nombre, icono?, pais, ciudad?, mio }
 * @returns {{ id: string, nombre: string, icono?: string, pais: string, ciudad?: string, mio: number }|null}
 */
export function recuerdoLimpio(id, d) {
  const lugar = lugarLimpio(d);
  const nombre = String(d?.nombre ?? '').trim().slice(0, 60);
  if (typeof id !== 'string' || !id || id.length > 64 || !lugar || !nombre) return null;
  if (!Number.isSafeInteger(d.mio) || d.mio < 0) return null;
  const r = { id, nombre, ...lugar, mio: d.mio };
  if (typeof d.icono === 'string' && d.icono && d.icono.length <= 16) r.icono = d.icono;
  return r;
}
