// Categorías de gasto y reglas de palabras clave.
// Es el respaldo de docs/SPEC.md sección 4, regla 6: lo que se usa sin conexión o si la IA falla.
// Mientras no exista la función de servidor (fase 5), toda la categoría "IA automática" sale de aquí.
import { txt, enIngles } from './idioma.js?v=0.9.42';

/** id → nombre, variable de color e icono de trazo (camino SVG en rejilla de 24). */
export const CATS = {
  aloj: { n: txt('Alojamiento'), c: '--acc', d: 'M4 11l8-7 8 7v9H4z' },
  rest: { n: txt('Restaurantes'), c: '--av-2', d: 'M7 3v18M5 3v5a2 2 0 004 0V3M17 3c-2 2-2 6 0 8v10' },
  sup: { n: txt('Súper y desayunos'), c: '--av-7', d: 'M6 8h12l-1 12H7zM9 8a3 3 0 016 0' },
  taxi: { n: txt('Taxis y traslados'), c: '--av-3', d: 'M5 15l1.5-5h11L19 15M4 15h16v4H4zM7 19v2M17 19v2' },
  visit: { n: txt('Visitas'), c: '--av-4', d: 'M12 4l2.5 5 5.5.8-4 3.9.9 5.5-4.9-2.6-4.9 2.6.9-5.5-4-3.9 5.5-.8z' },
  noche: { n: txt('Salir de noche'), c: '--av-6', d: 'M6 4h12l-6 8zM12 12v8M8 20h8' },
  otros: { n: txt('Otros'), c: '--mut', d: 'M5 12h.01M12 12h.01M19 12h.01' },
};

/** Icono de las categorías escritas a mano en el grupo: una etiqueta. */
const ETIQUETA = 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01';

/**
 * Nombre, color e icono de una categoría, de las de siempre o de las propias del grupo (SPEC 3.3). Si no existe, "Otros".
 * @param {{ categorias?: { id: string, n: string, c: number }[] } | null} g el grupo
 * @param {string} id
 * @param {{ id: string, n: string, c: number } | null} [extra] una propia que aún no está en el grupo (la recién escrita)
 */
export function catInfo(g, id, extra = null) {
  if (CATS[id]) return CATS[id];
  const p = extra?.id === id ? extra : g?.categorias?.find((x) => x.id === id);
  return p ? { n: p.n, c: `--av-${p.c}`, d: ETIQUETA } : CATS.otros;
}

// Reglas por orden: gana la primera que encaja. Cada una tiene trozos que valen en cualquier parte de una palabra
// ("super" encaja en "supermercado") y palabras que solo valen al empezar ("carne" encaja en "carnes", no en "encarne").
// Todo sin tildes y en minúsculas. Ampliadas el 14/12/2026 con los conceptos del primer grupo real (SPEC 4, regla 6).
const regla = (id, trozos, palabras) => [id, new RegExp(`${trozos}|\\b(?:${palabras.trim().split(/\s*,\s*/).join('|')})`)];
const REGLAS = [
  // Alquilar un vehículo es transporte, no alojamiento; pedir comida por una app es restaurante, no taxi.
  ['taxi', /alquiler (de )?(coche|furgo|moto|bici|patin)|rent ?a ?car/],
  ['rest', /uber ?eats|just ?eat|glovo|deliveroo|a domicilio/],
  regla('aloj', 'apart|hotel|airbnb|hostal|casa rural|alojamiento|alquiler|albergue|camping',
    'hostel, booking, habitacion, piso\\b, resort, cabana, bungalow, villa\\b, fianza, estancia, tasa turistica, pension\\b, parador'),
  regla('rest', 'cena|comida|restaurante|pizza|almuerzo|tapas|burger|hamburg|sushi|kebab|menu|marisq|bocadillo',
    'chino, japones, italiano, mexicano, indio\\b, hindu, tailandes, thai, coreano, vietnamita, peruano, argentino, turco, griego, libanes, ramen, poke\\b, wok, taco, burrito, nachos, paella, arroceria, asador, brasa, bodegon, meson, taberna, tasca, sidreria, parrilla, brunch, merienda, churro, mcdonald, kfc\\b, telepizza, domino, comer\\b, comimos, racion, pincho, pintxo, montadito, chiringuito, cafeteria, helad, postre, buffet, bufe\\b, cocido, chuleton, tortilla, croqueta, bravas, bocata, sandwich, perrito, hot ?dog, vips\\b, foster, goiko, tgb\\b, five guys, taco bell, popeyes'),
  regla('sup', 'super|mercado|desayuno|compra|cafe|panader|fruter|mercadona|carrefour|lidl|dia\\b',
    'merca, hiper, alcampo, aldi\\b, eroski, consum\\b, ahorramas, bonpreu, caprabo, gadis, froiz, condis, coviran, spar\\b, makro, costco, charcuter, carnicer, pescader, verduler, pasteler, bazar, ultramarinos, colmado, tienda, carnes?\\b, pollo, pavo\\b, pescado, pulpo, calamar, gamba, langostino, mejillon, cordero, ternera, cerdo, costilla, chuleta, solomillo, lomo\\b, bacon, embutido, jamon, chorizo, salchich, fuet, queso, pate\\b, fruta, verdura, limas?\\b, limon, naranja, tomate, patata, cebolla, ajos?\\b, pimiento, lechuga, ensalada, aguacate, pina\\b, melon, sandia, fresa, uvas?\\b, platano, manzana, pan\\b, panes\\b, bolleria, croissant, tarta, pastel, bizcocho, dulces, chuches, gominola, chocolate, turron, polvoron, roscon, snack, picoteo, aperitivo, aceituna, frutos secos, pipas\\b, hielo, aguas?\\b, refresco, coca ?cola, fanta, tonica, zumo, leche, huevo, arroz, pasta\\b, aceite, azucar, harina, galleta, cereal, yogur, bebida, barbacoa, bbq, carbon\\b, ingrediente, comestible, viveres, provisiones, servilleta, vasos\\b, platos\\b, cubiertos, papel higienico, bolsas de basura, limpieza, detergente, lavavajillas, fregona'),
  regla('taxi', 'taxi|uber|cabify|bolt|metro|tren|tranv|bus|vuelo|avion|parking|gasolina|peaje|ferry|billete|traslado',
    'voltio, zity, free2move, share ?now, wible, getaround, blablacar, free ?now, didi\\b, renfe, ave\\b, cercanias, ouigo, iryo, alsa\\b, ryanair, vueling, iberia, easyjet, air europa, aeropuerto, coche, furgo, moto\\b, patinete, lime\\b, bici, diesel, gasoil, combustible, repost, autopista, aparcamiento, garaje, zona azul, barco, transfer, lanzadera, transporte, trayecto, vtc\\b'),
  regla('visit', 'entrada|museo|tour|visita|excursi|guia|palacio|catedral|monumento',
    'cine\\b, teatro, espectaculo, musical\\b, parque, zoo\\b, acuario, escape, bolera, bolos, karting, paintball, laser ?tag, padel, forfait, esqui, ski\\b, spa\\b, balneario, termas, kayak, surf, buceo, snorkel, ruta\\b, senderismo, mirador, castillo, iglesia, alcazar, teleferico, crucero, actividad, estadio, exposicion, planetario, masaje'),
  regla('noche', 'copa|fiesta|bar\\b|discoteca|concierto|cerveza|\\bcanas?\\b|vino|coctel|pub\\b',
    'cubata, chupito, gin\\b, gin ?tonic, ginebra, ron\\b, whisky, vodka, tequila, licor, alcohol, botellon, botella, cava\\b, champan, sidra, vermu, mojito, birra, tercio, disco\\b, club\\b, reservado, karaoke, after\\b, garito, festival, cotillon, nochevieja, tardeo, afterwork'),
];

// En inglés, además, sus palabras (después de las españolas, que siguen valiendo para conceptos en español).
// Solo con la app en inglés: «gas» en español es la bombona de casa, no gasolina.
const REGLAS_EN = [
  // Las facturas de casa, antes que nada: «gas bill» no es gasolina ni «water bill» una botella de agua.
  ['otros', /\b(gas|water|electric(ity)?|energy|power|heating|phone|internet|utility) bills?\b|\bgas (and|&|\+) (electric|power|water)|\butilities\b/],
  ['taxi', /car rental|rent(al)? ?a ?car/],
  ['rest', /door ?dash|grub ?hub|uber ?eats|take ?(out|away)|delivery/],
  regla('aloj', 'hotel|hostel|motel|airbnb|booking|lodg|cabin|guesthouse|rent\\b|deposit', 'inn, resort, b ?& ?b, room'),
  regla('rest', 'dinner|lunch|brunch|restaurant|diner|steak|noodle|curry|dumpling|taco|burrito|pizza|burger|sushi|ramen|bistro|grill',
    'meal, food, eat, ate, chinese, thai, indian, mexican, italian, wings, bbq, fish and chips, mcdonald, kfc, chipotle, subway, five guys'),
  regla('sup', 'grocer|supermarket|market|breakfast|coffee|bakery|snack|walmart|target|tesco|sainsbury|aldi|lidl|costco|trader joe|whole foods|starbucks',
    'shop, shopping, water, ice, milk, bread, fruit, veg, toiletries, toilet paper, supplies'),
  regla('taxi', 'uber|lyft|cab\\b|taxi|train|subway|metro|tube\\b|bus\\b|flight|airport|parking|toll|fuel|petrol|gas station|ferry|transfer|shuttle',
    'gas, car, rental car, plane, ticket to, ride, scooter, bike'),
  regla('visit', 'museum|tour|admission|entrance|tickets?\\b|sightseeing|excursion|guide|palace|cathedral|monument|castle',
    'show, cinema, movie, theater, theatre, park, zoo, aquarium, spa, massage, ski, surf, kayak, hike, boat trip, cruise'),
  regla('noche', 'drinks?|beers?|pub\\b|bar\\b|club|cocktail|wine|shots?\\b|party|nightlife|karaoke',
    'pints?, round, gin, rum, vodka, whisky, tequila, champagne, prosecco, concert, festival'),
];

const sinTildes = (s) => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Categoría según palabras clave del concepto; si nada encaja, "otros". */
export function categoriaPorReglas(concepto) {
  const t = sinTildes(concepto);
  return (REGLAS.find(([, re]) => re.test(t)) ?? (enIngles() ? REGLAS_EN.find(([, re]) => re.test(t)) : null))?.[0] ?? 'otros';
}
