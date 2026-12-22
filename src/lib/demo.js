// Grupo de ejemplo: un viaje de 3 semanas por la India (seis ciudades) entre seis amigos, con importes en céntimos.
// Sirve para enseñar la app (?demo=1) y como caso de prueba de los cálculos. Está pensado para que
// se vea todo: reparto entre algunos, un gasto de una sola persona, importes a mano, dos ediciones en
// revisión (una cambia el importe, otra el importe y quién entra), un gasto editado y revisado, uno eliminado, un pago ya marcado,
// las siete categorías y un día sin gastos en mitad del viaje.
import { saldos, pagosMinimos } from '../domain/saldos.js?v=0.9.40';
import { nuevaSaldada } from '../domain/saldadas.js?v=0.9.40';
import { txt } from './idioma.js?v=0.9.40';

const TODOS = ['tu', 'ana', 'marcos', 'lucia', 'dani', 'paula'];
const menos = (...fuera) => TODOS.filter((id) => !fuera.includes(id));
/** Edición pendiente de revisar (SPEC 3.6): quién la hizo y cómo era el gasto antes. */
const enRevision = (autor, concepto, importe, pagador, participantes = TODOS) => ({ tipo: 'edicion', autor, antes: { concepto, importe, pagador, participantes: [...participantes], fijos: null, categoria: 'ia' } });

// Las ciudades del viaje (SPEC 3.35): cada gasto lleva la de su día. Los visados y el seguro se pagaron antes de salir, sin ciudad.
const ETAPAS = [[5, 7, 'Delhi'], [8, 9, 'Agra'], [11, 13, 'Jaipur'], [15, 16, 'Jodhpur'], [18, 19, 'Varanasi'], [22, 25, 'Bombay']];
const ciudadDel = (d) => ETAPAS.find(([desde, hasta]) => d >= desde && d <= hasta)?.[2] ?? null;

// [concepto, céntimos, pagador, participantes (null = todos), día de noviembre, extras]
const GASTOS = [
  [txt('Visados (3 fotos de Dani)'), 15000, 'paula', null, 4],
  [txt('Seguro «por si la vaca»'), 9600, 'paula', null, 4],
  [txt('Taxi: nos cobró el triple'), 1800, 'tu', null, 5],
  [txt('Hotel con mono incluido'), 21000, 'ana', null, 5],
  [txt('Cena «no spicy» (picaba)'), 3120, 'marcos', null, 5],
  [txt('SIM sin cobertura'), 1400, 'dani', ['dani'], 5],
  [txt('Traslado: 9 en un tuk-tuk'), 450, 'lucia', null, 6],
  [txt('Entradas Fuerte Rojo'), 4200, 'lucia', null, 6],
  [txt('Desayuno: 14 chais'), 560, 'tu', null, 6],
  [txt('Comida callejera valiente'), 1850, 'marcos', menos('paula'), 7],
  [txt('Farmacia: mucho Fortasec'), 2340, 'paula', ['tu', 'marcos', 'dani'], 7],
  [txt('Tren nocturno con sorpresa'), 5400, 'dani', null, 8],
  [txt('Entradas Taj Mahal'), 7800, 'lucia', null, 9],
  [txt('Guía que lo sabía todo'), 2000, 'ana', null, 9],
  [txt('Fotos estilo Lady Di'), 1500, 'paula', ['paula', 'lucia', 'ana'], 9],
  [txt('Propina por los zapatos'), 300, 'tu', null, 9],
  [txt('Bus con Bollywood a tope'), 3600, 'marcos', null, 11],
  [txt('Hotel con pavos reales'), 39000, 'ana', null, 11],
  [txt('Excursión en jeep'), 4800, 'lucia', menos('dani'), 12],
  [txt('Cena con marionetas'), 5400, 'dani', null, 12],
  [txt('Cervezas en la azotea'), 2880, 'dani', null, 13, { editado: true, revision: enRevision('dani', txt('Cervezas en la azotea'), 2400, 'dani') }], // faltaba una ronda
  // El día 14 no hay gastos: día de recuperación. Los días de viaje entre ciudades, tampoco.
  [txt('Yoga a las 6 de la mañana'), 1800, 'paula', ['paula', 'ana', 'tu'], 15],
  [txt('Alfombra «auténtica»'), 12000, 'marcos', ['marcos'], 15],
  [txt('Sastre: trajes en 24 h'), 13500, 'tu', ['tu', 'dani', 'marcos'], 16, { fijos: { dani: 7500 } }], // Dani se hizo dos
  [txt('Almuerzo en el palacio'), 9600, 'ana', null, 16, { editado: true, revision: enRevision('marcos', txt('Almuerzo en el palacio'), 10600, 'ana', menos('paula')) }], // Paula también comió
  [txt('Encantador de serpientes'), 500, 'dani', null, 16],
  [txt('Vuelo interno (rezamos)'), 42000, 'tu', null, 18],
  [txt('Tour en barca, Ganges'), 3000, 'lucia', null, 18],
  [txt('Hostal junto al Ganges'), 14400, 'marcos', null, 18],
  [txt('Súper: papel higiénico'), 640, 'marcos', null, 18, { editado: true }],
  [txt('Fiesta Holi improvisada'), 1500, 'dani', null, 22],
  [txt('Tintorería post-Holi'), 2700, 'tu', null, 23],
  [txt('Cena: 11 curris y 23 naan'), 8700, 'tu', null, 23],
  [txt('Copas de despedida'), 3300, 'marcos', null, 24],
  [txt('Taxi con visita al primo'), 2200, 'lucia', null, 25],
  [txt('Maleta extra: la alfombra'), 6500, 'ana', ['marcos'], 25],
  [txt('Peaje a una vaca sagrada'), 200, 'dani', null, 6, { eliminado: true }],
];

// [autor, tipo, concepto del gasto, antes, después, día, hora]
const HISTORIAL = [
  ['ana', 'alta', txt('Maleta extra: la alfombra'), null, 6500, 25, '11:42'],
  ['lucia', 'alta', txt('Taxi con visita al primo'), null, 2200, 25, '09:05'],
  ['marcos', 'edicion', txt('Almuerzo en el palacio'), 10600, 9600, 17, '10:30'],
  ['ana', 'edicion-aprobada', txt('Súper: papel higiénico'), null, null, 18, '22:10'],
  ['marcos', 'edicion', txt('Súper: papel higiénico'), 460, 640, 18, '21:05'],
  ['tu', 'alta', txt('Vuelo interno (rezamos)'), null, 42000, 18, '08:15'],
  ['tu', 'alta', txt('Sastre: trajes en 24 h'), null, 13500, 16, '19:20'],
  ['dani', 'edicion', txt('Cervezas en la azotea'), 2400, 2880, 14, '11:20'],
  ['dani', 'alta', txt('Cervezas en la azotea'), null, 2880, 13, '23:40'],
  ['lucia', 'alta', txt('Entradas Taj Mahal'), null, 7800, 9, '06:10'],
  ['dani', 'borrado', txt('Peaje a una vaca sagrada'), null, 200, 6, '18:12'],
  ['paula', 'alta', txt('Farmacia: mucho Fortasec'), null, 2340, 7, '16:48'],
  ['dani', 'miembro', null, null, null, 4, '20:10'],
  ['paula', 'miembro', null, null, null, 4, '19:48'],
  ['tu', 'grupo', null, null, 3, 4, '19:30'],
];

const dia = (d) => `2026-11-${String(d).padStart(2, '0')}`;

/** Devuelve una copia nueva del grupo de ejemplo. */
export function grupoDemo() {
  const gastos = GASTOS.map(([concepto, importe, pagador, participantes, d, extra], i) => ({
    id: `demo-g${i + 1}`,
    concepto,
    importe,
    pagador,
    participantes: [...(participantes ?? TODOS)],
    categoria: 'ia',
    fecha: dia(d),
    creado: `${dia(d)}T12:00:${String(i).padStart(2, '0')}`,
    editado: false,
    eliminado: false,
    revision: null,
    lugar: ciudadDel(d) ? { pais: 'IN', ciudad: ciudadDel(d) } : null,
    ...extra,
  }));
  const idDe = (concepto) => gastos.find((g) => g.concepto === concepto)?.id ?? null;
  const historial = HISTORIAL.map(([autor, tipo, concepto, antes, despues, d, hora]) => ({
    autor,
    tipo,
    gasto: concepto ? idDe(concepto) : null,
    concepto,
    antes,
    despues,
    hora: `${dia(d)}T${hora}:00`,
  }));
  // Un pago ya marcado entre dos personas que no son quien mira, para que se vea el avance.
  const s = saldos(TODOS, gastos);
  const hecho = pagosMinimos(s.saldo, s.orden).find((p) => p.de !== 'tu' && p.a !== 'tu');
  if (hecho) gastos.push(nuevaSaldada({ id: 'demo-ds1', ...hecho, fecha: dia(25), hora: `${dia(25)}T20:31:00` }));
  if (hecho) historial.unshift({ autor: hecho.a, tipo: 'pago', gasto: null, concepto: null, antes: null, despues: hecho.importe, pago: { de: hecho.de, a: hecho.a }, hora: `${dia(25)}T20:31:00` });
  return {
    id: 'demo-india',
    nombre: txt('India · 3 semanas'),
    icono: '🧳',
    codigo: 'india-7KQ2',
    moneda: 'EUR',
    creado: '2026-11-04T19:30:00',
    creador: 'tu',
    yo: 'tu',
    lugar: { pais: 'IN', ciudad: 'Delhi' },
    miembros: [
      { id: 'tu', nombre: 'Luis', color: 1 },
      { id: 'ana', nombre: 'Ana', color: 2, avatar: '🦚' },
      { id: 'marcos', nombre: 'Marcos', color: 3, avatar: '🐘' },
      { id: 'lucia', nombre: 'Lucía', color: 4, avatar: '🧘' },
      { id: 'dani', nombre: 'Dani', color: 5, avatar: '🌶️' },
      { id: 'paula', nombre: 'Paula', color: 6, avatar: '🐒' },
    ],
    gastos,
    pagados: [],
    historial: historial.map((h, i) => ({ id: `demo-h${i + 1}`, ...h })),
  };
}
