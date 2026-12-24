// Informe de cierre del Triki (SPEC 3.14). Cálculo puro: sin red ni interfaz, con pruebas en tests/informe.test.mjs.
// Todo en céntimos enteros. Los empates los gana quien va antes en el orden de miembros, para que el informe no cambie solo.
import { partesDe } from './saldos.js?v=0.9.45';
import { formato } from './dinero.js?v=0.9.45';
import { txt, txtN } from '../lib/idioma.js?v=0.9.45';

/**
 * @typedef {{ concepto: string, importe: number, pagador: string, participantes: string[], fecha: string, cat: string }} GastoInforme
 * `cat`: la categoría ya resuelta (las de "IA automática" llegan con la que asignó la IA).
 */

/** La clave con el valor más alto; en empate, la primera del orden. */
const mayor = (orden, valor) => orden.reduce((a, id) => (valor(id) > valor(a) ? id : a), orden[0]);
const menor = (orden, valor) => orden.reduce((a, id) => (valor(id) < valor(a) ? id : a), orden[0]);

/**
 * Las cifras del informe, o null si no hay gastos.
 * @param {{ miembros: { id: string }[], gastos: GastoInforme[] }} d gastos vivos (sin los eliminados)
 */
export function informe({ miembros, gastos }) {
  if (!gastos.length || !miembros.length) return null;
  const orden = miembros.map((m) => m.id);
  const pagado = Object.fromEntries(orden.map((id) => [id, 0]));
  const veces = Object.fromEntries(orden.map((id) => [id, 0]));
  const disfrute = Object.fromEntries(orden.map((id) => [id, 0]));
  const porCat = new Map();
  let total = 0;

  for (const x of gastos) {
    total += x.importe;
    if (x.pagador in pagado) {
      pagado[x.pagador] += x.importe;
      veces[x.pagador] += 1;
    }
    for (const [id, c] of Object.entries(partesDe(x, orden))) if (id in disfrute) disfrute[id] += c;
    porCat.set(x.cat, (porCat.get(x.cat) ?? 0) + x.importe);
  }

  const fechas = gastos.map((x) => x.fecha).sort();
  const categorias = [...porCat.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([cat, t]) => ({ cat, total: t, pct: total ? Math.round((t * 100) / total) : 0 }));

  const banco = mayor(orden, (id) => pagado[id]);
  // La cartera: quien menos ha pagado, sin contar a quien ya es el banco (en un grupo de uno no hay cartera).
  const resto = orden.filter((id) => id !== banco);
  const cartera = resto.length ? menor(resto, (id) => pagado[id]) : null;

  const disfruta = mayor(orden, (id) => disfrute[id]);
  // Todo a medias: cada gasto deja como mucho un céntimo de diferencia al repartir, y por un céntimo no gana nadie.
  const igual = orden.length > 1 && disfrute[disfruta] - disfrute[menor(orden, (id) => disfrute[id])] <= gastos.length;
  return {
    total,
    gastos: gastos.length,
    personas: orden.length,
    desde: fechas[0],
    hasta: fechas.at(-1),
    porPersona: Math.round(total / orden.length),
    categorias,
    banco: { id: banco, total: pagado[banco], veces: veces[banco] },
    cartera: cartera && { id: cartera, total: pagado[cartera], veces: veces[cartera] },
    disfruta: { id: disfruta, total: disfrute[disfruta], igual },
  };
}

/** Debajo de "La cartera se quedó en el hotel": nunca pagó o pagó poco. */
export function textoCartera(c) {
  if (!c.total) return txt('No ha sacado la tarjeta en todo el viaje');
  return txt('Solo sacó la tarjeta {x}: {importe}', { x: txtN(c.veces, 'una vez', '{n} veces'), importe: formato(c.total) });
}
