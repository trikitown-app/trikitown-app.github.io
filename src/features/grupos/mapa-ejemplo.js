// Mapa de ejemplo (SPEC 3.38): el mapa de alguien que lleva años viajando con TrikiTown, para que quien llega vea lo que
// puede llegar a ser el suyo. No son grupos: no se guardan, no salen en la lista, no se sincronizan y no cuentan como «tus países».
import { gastosDeCiudad, gastosSueltos } from './gastos-ejemplo.js?v=0.9.44';
import { txt } from '../../lib/idioma.js?v=0.9.44';
import { cifrasParadas, sitiosDelViaje, tramos } from '../../domain/viaje.js?v=0.9.44';

/**
 * Los viajes, del más antiguo al más reciente: [nombre, personas, [[país, ciudad, lo mío en esa ciudad]…], lo mío sin lugar].
 * Los importes van en unidades enteras de «tu moneda» (son de mentira: no se cambian). Lo «sin lugar» son los vuelos y el seguro
 * de un viaje por varios países: va a «Todo el viaje» (SPEC 3.37). Las ciudades, escritas como en la lista del mapa.
 * @returns {[string, number, [string, string, number][], number][]}
 */
export const viajesDeEjemplo = () => [
  [txt('Interrail de los veinte'), 4, [['FR', 'París', 210], ['BE', 'Bruselas', 95], ['BE', 'Brujas', 70], ['NL', 'Ámsterdam', 180], ['DE', 'Berlín', 160], ['DE', 'Múnich', 120], ['CZ', 'Praga', 110], ['AT', 'Viena', 140], ['HU', 'Budapest', 105]], 260],
  [txt('Roma con los del cole'), 6, [['IT', 'Roma', 240], ['IT', 'Florencia', 160], ['IT', 'Venecia', 190], ['IT', 'Nápoles', 110]], 0],
  [txt('Marruecos en furgo'), 5, [['MA', 'Tánger', 60], ['MA', 'Chauen', 75], ['MA', 'Fez', 120], ['MA', 'Marrakech', 210], ['MA', 'Casablanca', 90]], 0],
  [txt('Tailandia de mochileros'), 3, [['TH', 'Bangkok', 260], ['TH', 'Chiang Mai', 190], ['TH', 'Phuket', 310]], 0],
  [txt('Japón con Ana'), 2, [['JP', 'Tokio', 720], ['JP', 'Kioto', 480], ['JP', 'Osaka', 310], ['JP', 'Hiroshima', 190], ['JP', 'Sapporo', 160]], 0],
  [txt('Costa Oeste en coche'), 4, [['US', 'San Francisco', 520], ['US', 'Los Angeles', 610], ['US', 'San Diego', 240], ['US', 'Las Vegas', 430], ['US', 'Seattle', 280]], 0],
  [txt('Cuba con mis padres'), 4, [['CU', 'La Habana', 380], ['CU', 'Santiago de Cuba', 160]], 0],
  [txt('Lisboa y Oporto'), 5, [['PT', 'Lisboa', 230], ['PT', 'Oporto', 170], ['PT', 'Coímbra', 60]], 0],
  [txt('Islandia en caravana'), 4, [['IS', 'Reikiavik', 920]], 0],
  [txt('Perú y Bolivia'), 3, [['PE', 'Lima', 220], ['PE', 'Cuzco', 410], ['PE', 'Arequipa', 150], ['BO', 'La Paz', 180], ['BO', 'Sucre', 90]], 540],
  [txt('Reino Unido en tren'), 2, [['GB', 'Londres', 420], ['GB', 'Edimburgo', 260], ['GB', 'Liverpool', 110], ['GB', 'Manchester', 95]], 0],
  [txt('El norte en verano'), 6, [['ES', 'San Sebastián', 210], ['ES', 'Bilbao', 150], ['ES', 'Santander', 120], ['ES', 'Oviedo', 110], ['ES', 'A Coruña', 95], ['ES', 'Santiago de Compostela', 130]], 0],
  [txt('Finde en Dublín'), 4, [['IE', 'Dublín', 290]], 0],
  [txt('Grecia en ferri'), 4, [['GR', 'Atenas', 310], ['GR', 'Salónica', 140], ['GR', 'Heraclión', 220]], 0],
  [txt('Croacia y Eslovenia'), 4, [['HR', 'Zagreb', 120], ['HR', 'Split', 260], ['HR', 'Dubrovnik', 310], ['SI', 'Liubliana', 150]], 120],
  [txt('México lindo'), 5, [['MX', 'Ciudad de México', 380], ['MX', 'Oaxaca', 210], ['MX', 'Mérida', 160], ['MX', 'Cancún', 340], ['MX', 'Guadalajara', 120]], 0],
  [txt('Esquí en los Alpes'), 6, [['CH', 'Zúrich', 240], ['CH', 'Ginebra', 190], ['CH', 'Berna', 80]], 0],
  [txt('Vietnam y Camboya'), 2, [['VN', 'Hanói', 260], ['VN', 'Da Nang', 180], ['VN', 'Ciudad Ho Chi Minh', 240], ['KH', 'Phnom Penh', 130], ['KH', 'Siem Reap', 210]], 480],
  [txt('Nueva York en Navidad'), 2, [['US', 'Nueva York', 980], ['US', 'Boston', 260], ['US', 'Filadelfia', 210]], 0],
  [txt('Boda en la India'), 8, [['IN', 'Delhi', 240], ['IN', 'Agra', 90], ['IN', 'Jaipur', 180], ['IN', 'Bombay', 210]], 0],
  [txt('Colombia con los primos'), 5, [['CO', 'Bogotá', 190], ['CO', 'Medellín', 230], ['CO', 'Cartagena', 310]], 0],
  [txt('Luna de miel: Kenia y Maldivas'), 2, [['KE', 'Nairobi', 620], ['KE', 'Mombasa', 340], ['MV', 'Malé', 1450]], 1180],
  [txt('Canadá en otoño'), 3, [['CA', 'Toronto', 310], ['CA', 'Montréal', 260], ['CA', 'Québec', 180], ['CA', 'Vancouver', 340]], 0],
  [txt('Australia y Nueva Zelanda'), 2, [['AU', 'Sídney', 780], ['AU', 'Melbourne', 420], ['AU', 'Brisbane', 210], ['AU', 'Cairns', 360], ['NZ', 'Auckland', 310], ['NZ', 'Wellington', 190], ['NZ', 'Christchurch', 240]], 1320],
  [txt('Argentina y Chile'), 4, [['AR', 'Buenos Aires', 410], ['AR', 'Mendoza', 190], ['AR', 'Córdoba', 110], ['AR', 'Bariloche', 280], ['CL', 'Santiago', 220], ['CL', 'Valparaíso', 120]], 690],
  [txt('Egipto y Jordania'), 4, [['EG', 'El Cairo', 290], ['EG', 'Luxor', 210], ['EG', 'Alejandría', 150], ['JO', 'Amán', 340]], 380],
  [txt('Safari en Sudáfrica'), 4, [['ZA', 'Ciudad del Cabo', 520], ['ZA', 'Johannesburgo', 260], ['ZA', 'Durban', 190]], 0],
  [txt('Capitales del norte'), 3, [['DK', 'Copenhague', 310], ['SE', 'Estocolmo', 290], ['SE', 'Malmö', 120], ['NO', 'Oslo', 340], ['NO', 'Bergen', 260], ['FI', 'Helsinki', 210]], 240],
  [txt('Turquía en globo'), 4, [['TR', 'Estambul', 340], ['TR', 'Ankara', 90], ['TR', 'İzmir', 160], ['TR', 'Konya', 210]], 0],
  [txt('Bali, Singapur y Kuala Lumpur'), 2, [['ID', 'Yakarta', 140], ['ID', 'Bali', 690], ['SG', 'Singapur', 420], ['MY', 'Kuala Lumpur', 230], ['MY', 'George Town', 80]], 760],
];

/**
 * El ejemplo, con la misma forma que saca el mapa de mis grupos: un sitio por viaje y país, y el camino de cada viaje.
 * Pasa por las mismas cuentas que un viaje de verdad (`sitiosDelViaje`, `cifrasParadas`, `tramos`), así se ve igual.
 * @returns {{ sitios: object[], caminos: { id: string, paradas: object[] }[], viajes: Map<string, { id: string, nombre: string, personas: number }> }}
 */
export function mapaDeEjemplo() {
  const sitios = [], caminos = [], viajes = new Map();
  viajesDeEjemplo().forEach(([nombre, personas, paradas, resto], i) => {
    const id = `ej-${i}`;
    const orden = paradas.map(([pais, ciudad]) => ({ pais, ciudad }));
    // Un gasto por parada con lo mío allí, en céntimos, y otro sin lugar con el resto.
    const gastos = paradas.map(([pais, ciudad, mio]) => ({ lugar: { pais, ciudad }, importe: mio * 100, fecha: '' }));
    if (resto) gastos.push({ lugar: null, importe: resto * 100, fecha: '' });
    const mio = (x) => x.importe;
    sitios.push(...sitiosDelViaje(id, orden, gastos, mio).map((s) => ({ ...s, suyo: s.mio })));
    const ps = cifrasParadas(orden, gastos, mio).map((p) => ({ ...p, mio: p.total }));
    caminos.push(...tramos(ps).map((trozo) => ({ id, paradas: trozo })));
    viajes.set(id, { id, nombre, personas });
  });
  return { sitios, caminos, viajes };
}

/**
 * Los gastos inventados de un sitio de un viaje del ejemplo; suman justo su cifra.
 * @param {string} id `ej-3`
 * @param {string | null} pais sin país, lo que no es de ninguno: los vuelos y el seguro
 * @param {string | null} ciudad
 * @param {number} total en céntimos
 */
export function gastosDeEjemplo(id, pais, ciudad, total) {
  if (!pais || !ciudad) return gastosSueltos(total);
  const paradas = viajesDeEjemplo()[Number(id.slice(3))][2], i = paradas.findIndex(([p, c]) => p === pais && c === ciudad);
  return gastosDeCiudad(pais, ciudad, total, i > 0 ? { ciudad: paradas[i - 1][1] } : null);
}
