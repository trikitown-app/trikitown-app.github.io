// Fusión de dos copias del mismo grupo, para cuando dos dispositivos han escrito a la vez.
// Cálculo puro: no sabe nada de red ni de pantallas.

import { fusionaPropias } from './propias.js?v=0.9.46';
import { fusionaRepetidos } from './repetir.js?v=0.9.46';
import { fusionaCamino, fusionaMapas } from './viaje.js?v=0.9.46';

const fecha = (x) => x.modificado ?? x.creado ?? '';

/**
 * @param {object} local la copia de este dispositivo (lleva `yo`, quién soy en el grupo)
 * @param {object} remoto la copia que hay guardada en la base de datos
 * @returns {object} el grupo fusionado, sin campos propios del dispositivo
 *
 * - Código: el de la base de datos.
 * - Nombre, icono y lugar (SPEC 3.19 y 3.21): gana el último cambio. Si es de este dispositivo y aún no ha subido, los míos; si no, los de la base de datos.
 * - Personas: las de los dos lados; la mía, como la tengo yo (por si cambié el avatar).
 * - Gastos: los de los dos lados; si un gasto está en ambos, gana el cambio más reciente.
 * - Historial: solo crece, así que se suman las entradas de los dos lados, por hora.
 * - Pagos marcados: los de los dos lados (el almacén descarta después los que ya no existan).
 * - Categorías propias: las de los dos lados, sin repetir.
 * - Tipo de Triki: se elige al crear y no cambia; si un lado lo tiene, se queda.
 * - Gastos que se repiten: los de los dos lados; si una regla está en ambos, gana el cambio más reciente.
 * - Camino del viaje y mapa de cada uno (SPEC 3.36): gana el más reciente; el mapa, persona a persona.
 */
export function fusiona(local, remoto) {
  const { yo, ...mio } = local;
  const remotos = new Map(remoto.miembros.map((m) => [m.id, m]));
  const locales = new Map(mio.miembros.map((m) => [m.id, m]));
  const miembros = [...remoto.miembros.map((m) => (m.id === yo && locales.has(m.id) ? locales.get(m.id) : m)), ...mio.miembros.filter((m) => !remotos.has(m.id))];

  const gastos = new Map(remoto.gastos.map((x) => [x.id, x]));
  for (const x of mio.gastos) {
    const otro = gastos.get(x.id);
    if (!otro || fecha(x) >= fecha(otro)) gastos.set(x.id, x);
  }

  const historial = new Map(remoto.historial.map((h) => [h.id, h]));
  for (const h of mio.historial) historial.set(h.id, h);

  const todo = [...historial.values()].sort((a, b) => Date.parse(a.hora) - Date.parse(b.hora));
  const subidas = new Set(remoto.historial.map((h) => h.id));
  /** ¿El último cambio de ese tipo se hizo aquí y todavía no está en la base de datos? */
  const mia = (tipo) => {
    const ultima = todo.findLast((h) => h.tipo === tipo);
    return !!ultima && !subidas.has(ultima.id);
  };
  const { icono, lugar, destinos, ...sinIcono } = remoto;
  const elIcono = mia('icono') ? mio.icono : icono;
  const elLugar = mia('lugar') ? mio.lugar : lugar;
  const losDestinos = mia('destinos') ? mio.destinos : destinos;

  return {
    ...sinIcono,
    ...(mia('nombre') ? { nombre: mio.nombre } : {}),
    ...(elIcono ? { icono: elIcono } : {}),
    ...(elLugar ? { lugar: elLugar } : {}),
    ...(losDestinos ? { destinos: losDestinos } : {}),
    miembros,
    gastos: [...gastos.values()].sort((a, b) => (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : 0)),
    historial: todo,
    pagados: [...new Set([...(remoto.pagados ?? []), ...(mio.pagados ?? [])])],
    ...(remoto.categorias || mio.categorias ? { categorias: fusionaPropias(remoto.categorias, mio.categorias) } : {}),
    ...(remoto.tipo || mio.tipo ? { tipo: remoto.tipo ?? mio.tipo } : {}),
    ...(remoto.repetidos || mio.repetidos ? { repetidos: fusionaRepetidos(remoto.repetidos, mio.repetidos) } : {}),
    ...(remoto.camino || mio.camino ? { camino: fusionaCamino(remoto.camino, mio.camino) } : {}),
    ...(remoto.mapas || mio.mapas ? { mapas: fusionaMapas(remoto.mapas, mio.mapas) } : {}),
  };
}
