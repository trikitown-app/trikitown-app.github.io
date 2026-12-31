// Resumen para los widgets de iPhone (SPEC 3.23). Cálculo puro en céntimos enteros: sin interfaz, sin red.
// La web lo pasa a la app (lib/widgets.js), la app lo guarda en un espacio compartido y los widgets lo pintan.

import { saldos } from './saldos.js?v=0.9.58';
import { pagosPendientes } from './pagos.js?v=0.9.58';
import { txt, idioma } from '../lib/idioma.js?v=0.9.58';

/**
 * @typedef {{ nombre: string, centimos: number }} Deudor
 * @typedef {{ a: string, centimos: number }} Deuda
 * @typedef {{ id: string, nombre: string, icono: string, color: number, moneda: string, saldo: number, teDeben: Deudor[], debes: Deuda|null }} GrupoWidget
 * @typedef {{ version: 1, idioma: string, actualizado: string, ultimo: string|null, grupos: GrupoWidget[] }} ResumenWidgets
 */

/** Como mucho tantos grupos: el resumen tiene que ser pequeño. */
const MAX_GRUPOS = 30;

/** El grupo de ejemplo (el viaje a la India), igual que `esEjemplo` de almacen.js. */
const esEjemplo = (g) => String(g?.id ?? '').startsWith('demo-');

/** ¿Está archivado? Vale el objeto de ajustes `archivados` (id → hora), un Set o una lista de ids. */
function archivadoEn(archivados, id) {
  if (!archivados) return false;
  if (archivados instanceof Set) return archivados.has(id);
  if (Array.isArray(archivados)) return archivados.includes(id);
  return !!archivados[id];
}

/** El icono del grupo o, sin icono, su inicial en mayúscula (como `letraGrupo` de ui/html.js). */
const iconoDe = (g) => g.icono || (String(g.nombre ?? '').trim()[0] ?? '?').toUpperCase();

/**
 * El resumen de un grupo desde mi punto de vista: mi saldo, quién me debe (pagos pendientes a mi favor,
 * de mayor a menor; van todas, porque el widget las cuenta y las suma, y pinta las que caben) y el mayor pago que debo yo.
 * @param {any} g grupo como lo guarda almacen.js
 * @param {number} i su posición en la lista, para el color de la inicial (--av-1 … --av-7)
 * @returns {GrupoWidget}
 */
export function resumenGrupo(g, i = 0) {
  const ids = (g.miembros ?? []).map((m) => m.id);
  const nombre = (id) => (g.miembros ?? []).find((m) => m.id === id)?.nombre ?? txt('Alguien');
  const s = saldos(ids, g.gastos ?? []);
  const pagos = pagosPendientes(ids, g.gastos ?? [], s);
  const aMiFavor = pagos.filter((p) => p.a === g.yo).sort((a, b) => b.importe - a.importe);
  const mios = pagos.filter((p) => p.de === g.yo).sort((a, b) => b.importe - a.importe);
  return {
    id: String(g.id),
    nombre: String(g.nombre ?? ''),
    icono: iconoDe(g),
    color: (i % 7) + 1,
    moneda: typeof g.moneda === 'string' && /^[A-Z]{3}$/.test(g.moneda) ? g.moneda : 'EUR',
    saldo: s.saldo[g.yo] ?? 0,
    teDeben: aMiFavor.map((p) => ({ nombre: nombre(p.de), centimos: p.importe })),
    debes: mios.length ? { a: nombre(mios[0].a), centimos: mios[0].importe } : null,
  };
}

/**
 * Resumen pequeño para los widgets. Entran los grupos activos en los que ya sé quién soy: ni archivados
 * ni el grupo de ejemplo (salvo que sea el único que hay). Van en el orden de la lista de Inicio.
 * @param {any[]} grupos los de `A.grupos()`
 * @param {{ archivados?: Record<string, unknown>|Set<string>|string[]|null, ultimo?: string|null, ahora?: Date }} [opciones]
 *   `archivados`: `A.ajuste('archivados')`; `ultimo`: id del último grupo abierto; `ahora`: para las pruebas
 * @returns {ResumenWidgets}
 */
export function resumenWidgets(grupos, { archivados = null, ultimo = null, ahora = new Date() } = {}) {
  const conIndice = (grupos ?? []).map((g, i) => /** @type {[any, number]} */ ([g, i]));
  const activos = conIndice.filter(([g]) => g && g.yo && !archivadoEn(archivados, g.id));
  const reales = activos.filter(([g]) => !esEjemplo(g));
  const elegidos = (reales.length ? reales : activos).slice(0, MAX_GRUPOS);
  const lista = elegidos.map(([g, i]) => resumenGrupo(g, i));
  return {
    version: 1,
    idioma: idioma(), // los widgets hablan el mismo idioma que la app, también si se eligió en Ajustes
    actualizado: ahora.toISOString(),
    ultimo: ultimo && lista.some((g) => g.id === ultimo) ? ultimo : null,
    grupos: lista,
  };
}
