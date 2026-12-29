// Fusión de dos copias del mismo grupo, para cuando dos dispositivos han escrito a la vez.
// Cálculo puro: no sabe nada de red ni de pantallas.

import { gana } from './hora.js?v=0.9.53';
import { fusionaPropias } from './propias.js?v=0.9.53';
import { fusionaRepetidos } from './repetir.js?v=0.9.53';
import { fusionaCamino, fusionaMapas } from './viaje.js?v=0.9.53';

/** El gasto que se queda, con la ciudad que se puso más tarde de las dos copias. */
function conSuCiudad(queda, x, otro) {
  const hora = (y) => y.ciudadHora ?? '';
  if (hora(x) === hora(otro)) return queda;
  const c = hora(x) > hora(otro) ? x : otro;
  if (c === queda) return queda;
  const { lugar, ciudadPor, ...resto } = queda;
  return { ...resto, ...(c.lugar ? { lugar: c.lugar } : {}), ...(c.ciudadPor ? { ciudadPor: c.ciudadPor } : {}), ciudadHora: c.ciudadHora };
}

/**
 * @param {object} local la copia de este dispositivo (lleva `yo`, quién soy en el grupo)
 * @param {object} remoto la copia que hay guardada en la base de datos
 * @returns {object} el grupo fusionado, sin campos propios del dispositivo
 *
 * - Código: el de la base de datos.
 * - Nombre, icono y lugar (SPEC 3.19 y 3.21): gana el último cambio. Si es de este dispositivo y aún no ha subido, los míos; si no, los de la base de datos.
 * - Personas: las de los dos lados; la mía, como la tengo yo (por si cambié el avatar).
 * - Moneda: la de la base de datos si ya tiene gastos; si no, la de los gastos de este dispositivo o la que se haya elegido aquí.
 * - Gastos: los de los dos lados; si un gasto está en ambos, gana el cambio más reciente (a la misma hora, el mismo en todos los móviles).
 *   La ciudad va aparte, con su propia hora: ponerla no pisa un importe corregido en otro móvil.
 * - Historial: solo crece, así que se suman las entradas de los dos lados: primero las de la base de datos y detrás las que aún no han subido.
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
    gastos.set(x.id, otro ? conSuCiudad(gana(x, otro) ? x : otro, x, otro) : x);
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
  const hayGastos = (g) => g.gastos.some((x) => !x.eliminado);
  const moneda = !hayGastos(remoto) && (hayGastos(mio) || mia('moneda')) ? mio.moneda ?? 'EUR' : remoto.moneda; // los grupos antiguos, sin moneda, van en euros

  return {
    ...sinIcono,
    ...(mia('nombre') ? { nombre: mio.nombre } : {}),
    ...(moneda ? { moneda } : {}),
    ...(elIcono ? { icono: elIcono } : {}),
    ...(elLugar ? { lugar: elLugar } : {}),
    ...(losDestinos ? { destinos: losDestinos } : {}),
    miembros,
    gastos: [...gastos.values()].sort((a, b) => (a.creado < b.creado ? -1 : a.creado > b.creado ? 1 : 0)),
    // Lo del servidor conserva su sitio y lo mío va detrás: el servidor avisa de lo que haya después de lo último avisado.
    historial: [...remoto.historial, ...mio.historial.filter((h) => !subidas.has(h.id))],
    pagados: [...new Set([...(remoto.pagados ?? []), ...(mio.pagados ?? [])])],
    ...(remoto.categorias || mio.categorias ? { categorias: fusionaPropias(remoto.categorias, mio.categorias) } : {}),
    ...(remoto.tipo || mio.tipo ? { tipo: remoto.tipo ?? mio.tipo } : {}),
    ...(remoto.repetidos || mio.repetidos ? { repetidos: fusionaRepetidos(remoto.repetidos, mio.repetidos) } : {}),
    ...(remoto.camino || mio.camino ? { camino: fusionaCamino(remoto.camino, mio.camino) } : {}),
    ...(remoto.mapas || mio.mapas ? { mapas: fusionaMapas(remoto.mapas, mio.mapas) } : {}),
  };
}
