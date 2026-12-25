// Los otros dos Trikis de ejemplo (SPEC 3.41): una casa con sus gastos fijos y un plan de un fin de semana.
// El viaje está en demo.js. Son datos inventados, con importes en céntimos. Las fechas se calculan desde el día en
// que se cargan: así «Este mes» y «la semana pasada» tienen algo que enseñar siempre.
import { saldos, pagosMinimos } from '../domain/saldos.js?v=0.9.46';
import { nuevaSaldada } from '../domain/saldadas.js?v=0.9.46';
import { fechasEntre, textoRegla } from '../domain/repetir.js?v=0.9.46';
import { hoy } from './fechas.js?v=0.9.46';
import { txt } from './idioma.js?v=0.9.46';

const DIA_MS = 86_400_000;
const dos = (n) => String(n).padStart(2, '0');
const iso = (t) => new Date(t).toISOString().slice(0, 10);
const utc = (dia) => Date.parse(`${dia}T00:00:00Z`);
/** El día que cae `n` días antes. */
const antesDe = (dia, n) => iso(utc(dia) - n * DIA_MS);
/** El día `d` del mes que está a `n` meses del de `dia` (`n` negativo, hacia atrás). */
const enMes = (dia, n, d) => {
  const [a, m] = dia.split('-').map(Number);
  return iso(Date.UTC(a, m - 1 + n, d));
};

const gastoDe = (id, fecha, hora, [concepto, importe, pagador, participantes, extra]) => ({
  id, concepto, importe, pagador, participantes: [...participantes], fijos: null, categoria: 'ia', fecha, creado: `${fecha}T${hora}:00`,
  editado: false, eliminado: false, revision: null, ...extra,
});

// ---------- Casa: Piso compartido ----------

const PISO = ['tu', 'nora', 'ivan'];
const FACTURAS = 'p-facturas';
const SUSCRIPCIONES = 'p-suscrip';

// [id, concepto, céntimos (varios: uno por vez, en orden), pagador, cada, unidad, día, categoría, extras]
const FIJOS = [
  ['alquiler', txt('Alquiler'), [114000], 'tu', 1, 'm', 1, 'ia', { fijos: { nora: 44000 } }], // Nora tiene la habitación grande
  ['luz', txt('Luz'), [6240, 7115, 8460, 7890, 6935, 7320], 'nora', 1, 'm', 8, FACTURAS, { variable: true, espera: true }],
  ['gas', txt('Gas'), [3890, 5475, 4620], 'ivan', 2, 'm', 12, FACTURAS, { variable: true }],
  ['agua', txt('Agua'), [4180, 3945, 4310], 'ivan', 2, 'm', 20, FACTURAS, { variable: true }],
  ['internet', 'Internet', [3990], 'nora', 1, 'm', 5, FACTURAS],
  ['comunidad', txt('Comunidad'), [4500], 'tu', 1, 'm', 3, FACTURAS],
  ['limpieza', txt('Limpieza'), [3600], 'tu', 2, 's', 1, 'otros'],
  ['netflix', 'Netflix', [1599], 'nora', 1, 'm', 15, SUSCRIPCIONES],
  ['spotify', 'Spotify', [2099], 'ivan', 1, 'm', 18, SUSCRIPCIONES],
  ['seguro', txt('Seguro'), [15600], 'tu', 12, 'm', 10, FACTURAS],
];

// La compra de cada semana: los conceptos y los importes dan vueltas por separado, para que no se repitan juntos.
const COMPRAS = [
  txt('Súper: fuimos con hambre'), txt('Súper: lo de siempre'), txt('Súper: «solo leche»'), txt('Súper: papel higiénico'),
  txt('Fruta que nadie comerá'), txt('Súper: cuatro hummus'), txt('Súper: aceite, qué dolor'), txt('Súper: táperes nuevos'),
];
const TICKETS = [7845, 5230, 1890, 4615, 2370, 6120, 5480];
const HORAS = ['19:12', '20:41', '11:35', '18:27', '12:50'];

// [días antes de hoy, concepto, céntimos, pagador, participantes, extras]
const SUELTOS = [
  [3, txt('Desatascador, sin culpas'), 890, 'ivan', PISO],
  [9, txt('Pizzas: nadie cocinó'), 3450, 'tu', PISO],
  [16, txt('Planta nueva (la tercera)'), 1995, 'nora', PISO],
  [25, txt('Bombillas, por fin'), 1240, 'ivan', PISO],
  [38, txt('Freidora de aire'), 8990, 'tu', PISO],
  [53, txt('Cena de la paz'), 4380, 'ivan', PISO],
  [67, txt('Cerrajero: sin llaves'), 9500, 'nora', ['ivan']], // las llaves eran de Iván
  [81, txt('Mueble: sobran tornillos'), 6490, 'tu', PISO],
  [99, txt('Ventilador compartido'), 3995, 'nora', PISO],
  [118, txt('Cervezas de bienvenida'), 2160, 'ivan', PISO],
  [131, txt('Sartén «antiadherente»'), 2799, 'tu', ['tu', 'nora']],
];

/**
 * El piso compartido: seis meses de gastos fijos, compras y sueltos, con cada mes saldado menos el último.
 * @param {string} dia el día en que se carga, 'AAAA-MM-DD'
 */
export function grupoCasa(dia = hoy()) {
  const desde = enMes(dia, -5, 1);
  const ayer = antesDe(dia, 1);
  const creado = `${antesDe(desde, 2)}T19:30:00`;
  const gastos = [];
  const repetidos = [];
  for (const [id, concepto, importes, pagador, cada, unidad, d, categoria, { fijos = null, variable = false, espera = false } = {}] of FIJOS) {
    const rid = `demo-casa-${id}`;
    const regla = { cada, unidad, dia: d, desde };
    const fechas = fechasEntre(regla, null, dia);
    // La luz no tiene puesto lo último: se ve cómo pide su importe.
    const puestas = espera ? fechas.slice(0, -1) : fechas;
    const extra = { fijos, categoria, repite: rid };
    puestas.forEach((f, n) => gastos.push(gastoDe(`${rid}-${f}`, f, '00:05', [concepto, importes[n % importes.length], pagador, PISO, extra])));
    repetidos.push({
      id: rid, concepto, importe: importes[Math.max(0, puestas.length - 1) % importes.length], variable, ...regla, hasta: espera ? puestas.at(-1) ?? desde : dia,
      pagador, participantes: [...PISO], fijos, categoria, activa: true, creado, modificado: creado,
    });
  }
  for (let n = 0, f = antesDe(dia, 2); f >= desde; n++, f = antesDe(f, 7)) {
    gastos.push(gastoDe(`demo-casa-c${n + 1}`, f, HORAS[n % HORAS.length], [COMPRAS[n % COMPRAS.length], TICKETS[n % TICKETS.length], PISO[n % 3], PISO]));
  }
  SUELTOS.map(([n, ...x]) => [antesDe(dia, n), x]).filter(([f]) => f >= desde)
    .forEach(([f, x], n) => gastos.push(gastoDe(`demo-casa-s${n + 1}`, f, HORAS[(n + 2) % HORAS.length], x)));
  gastos.sort((a, b) => (a.creado < b.creado ? -1 : 1));

  // El día 2 de cada mes se pagan lo del mes anterior. Lo de este mes queda por saldar.
  const pagos = [];
  for (let m = -4; m <= 0; m++) {
    const f = enMes(dia, m, 2);
    if (f > ayer) break;
    const s = saldos(PISO, [...gastos, ...pagos].filter((x) => x.fecha < enMes(dia, m, 1)));
    pagosMinimos(s.saldo, s.orden).forEach((p, n) => pagos.push(nuevaSaldada({ id: `demo-casa-p${m + 5}-${n + 1}`, ...p, fecha: f, hora: `${f}T10:15:0${n}` })));
  }

  // La actividad: cómo empezó, qué se hizo fijo y lo del último mes.
  const historial = [
    { autor: 'tu', tipo: 'grupo', gasto: null, concepto: null, antes: null, despues: 2, hora: creado },
    ...repetidos.map((r, n) => ({ autor: r.pagador, tipo: 'repite', gasto: null, concepto: r.concepto, antes: null, despues: null, nota: textoRegla(r), hora: `${antesDe(desde, 1)}T20:${dos(n)}:00` })),
    ...gastos.filter((x) => x.fecha >= antesDe(dia, 31)).map((x) => ({ autor: x.pagador, tipo: 'alta', gasto: x.id, concepto: x.concepto, antes: null, despues: x.importe, hora: x.creado, ...(x.repite ? { auto: true } : {}) })),
    ...pagos.filter((x) => x.fecha >= antesDe(dia, 31)).map((x) => ({ autor: x.participantes[0], tipo: 'pago', gasto: null, concepto: null, antes: null, despues: x.importe, pago: { de: x.pagador, a: x.participantes[0] }, hora: x.creado })),
  ].sort((a, b) => (a.hora < b.hora ? -1 : 1));

  return {
    id: 'demo-casa',
    nombre: txt('Piso compartido'),
    icono: '🏠',
    codigo: 'piso-7KQ3',
    moneda: 'EUR',
    tipo: 'casa',
    creado,
    creador: 'tu',
    yo: 'tu',
    miembros: [
      { id: 'tu', nombre: 'Luis', color: 1 },
      { id: 'nora', nombre: 'Nora', color: 2, avatar: '🦉' },
      { id: 'ivan', nombre: 'Iván', color: 4, avatar: '🐙' },
    ],
    categorias: [{ id: FACTURAS, n: txt('Facturas'), c: 5 }, { id: SUSCRIPCIONES, n: txt('Suscripciones'), c: 3 }],
    repetidos,
    gastos: [...gastos, ...pagos],
    pagados: [],
    historial: historial.map((h, n) => ({ id: `demo-casa-h${n + 1}`, ...h })),
  };
}

// ---------- Plan: Cumple de Marcos ----------

const FIESTA = ['tu', 'ana', 'marcos', 'lucia', 'dani', 'paula', 'jorge'];
const sin = (...fuera) => FIESTA.filter((id) => !fuera.includes(id));

// [día (0 viernes, 1 sábado, 2 domingo), hora, concepto, céntimos, pagador, participantes, extras]
const CUMPLE = [
  [0, '18:20', txt('Regalo (Marcos, no mires)'), 18000, 'ana', sin('marcos')], // quien cumple años no paga su regalo
  [0, '19:05', txt('Globos: 34 y subiendo'), 1850, 'lucia', sin('marcos')],
  [1, '12:30', txt('Tarta de tres pisos'), 4200, 'paula', FIESTA],
  [1, '23:05', txt('Cena: menú «sorpresa»'), 24500, 'tu', FIESTA, { fijos: { jorge: 2600 } }], // Jorge no bebe vino
  [1, '23:20', txt('Taxis: no cabíamos en uno'), 2340, 'dani', FIESTA],
  [1, '23:35', txt('Karaoke: tres horas'), 10500, 'lucia', FIESTA],
  [1, '23:45', txt('Chupitos: idea de Dani'), 3600, 'dani', sin('paula')],
  [1, '23:55', txt('Taxi: Jorge se durmió'), 1480, 'tu', ['jorge']],
  [2, '11:10', txt('Churros de emergencia'), 1960, 'paula', FIESTA],
  [2, '11:40', txt('Ibuprofeno para siete'), 640, 'marcos', FIESTA],
  [2, '13:00', txt('Bombones para la vecina'), 1500, 'ana', FIESTA],
];

/**
 * El plan: el último fin de semana que ya ha terminado, sin nada saldado todavía.
 * @param {string} dia el día en que se carga, 'AAAA-MM-DD'
 */
export function grupoPlan(dia = hoy()) {
  const domingo = antesDe(dia, new Date(utc(dia)).getUTCDay() || 7);
  const viernes = antesDe(domingo, 2);
  const creado = `${antesDe(viernes, 6)}T19:30:00`;
  const gastos = CUMPLE.map(([d, hora, ...x], i) => gastoDe(`demo-plan-g${i + 1}`, antesDe(viernes, -d), hora, x));
  const historial = [
    { autor: 'tu', tipo: 'grupo', gasto: null, concepto: null, antes: null, despues: 6, hora: creado },
    ...gastos.map((x) => ({ autor: x.pagador, tipo: 'alta', gasto: x.id, concepto: x.concepto, antes: null, despues: x.importe, hora: x.creado })),
  ];
  return {
    id: 'demo-plan',
    nombre: txt('Cumple de Marcos'),
    icono: '🎂',
    codigo: 'cumple-7KQ4',
    moneda: 'EUR',
    tipo: 'plan',
    creado,
    creador: 'tu',
    yo: 'tu',
    miembros: [
      { id: 'tu', nombre: 'Luis', color: 1 },
      { id: 'ana', nombre: 'Ana', color: 2, avatar: '🦚' },
      { id: 'marcos', nombre: 'Marcos', color: 3, avatar: '🐘' },
      { id: 'lucia', nombre: 'Lucía', color: 4, avatar: '🧘' },
      { id: 'dani', nombre: 'Dani', color: 5, avatar: '🌶️' },
      { id: 'paula', nombre: 'Paula', color: 6, avatar: '🐒' },
      { id: 'jorge', nombre: 'Jorge', color: 7, avatar: '🐻' },
    ],
    gastos,
    pagados: [],
    historial: historial.map((h, n) => ({ id: `demo-plan-h${n + 1}`, ...h })),
  };
}
