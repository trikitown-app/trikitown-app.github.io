// Los gastos inventados del mapa de ejemplo (SPEC 3.38): en cada ciudad, dónde se durmió, dónde se comió, cómo se movieron y qué visitaron.
// Hoteles y restaurantes no existen; las visitas llevan su nombre de allí, que no se traduce. Lo demás son frases con su texto en inglés.
import { txt } from '../../lib/idioma.js?v=0.9.44';

/** Por país y ciudad, tres grupos separados por «|»: hotel, sitios donde comer y visitas. */
const SITIOS = {
  FR: { París: 'Hôtel des Lilas|Chez Margot,Le Petit Canard,Bistrot du Marché,Crêperie Lulu,La Table Verte,Café Minuit|Louvre,Tour Eiffel,Sainte-Chapelle' },
  BE: { Bruselas: 'Hostel Zinneke|Friterie Josette,Chez Anouk,La Moule Bleue,Gaufres Lili|Atomium,Musée Magritte', Brujas: 'Pension De Zwaan|De Gouden Pan,Brasserie ’t Hof,Chocoladehuis Mia|Belfort,Minnewater' },
  NL: { Ámsterdam: 'Hostel Vondel 9|Pannenkoek Jan,Café De Fiets,Indisch Huis Sari,De Kaaskelder,Noodle Gracht|Rijksmuseum,Van Gogh Museum,Anne Frank Huis' },
  DE: { Berlín: 'Hostel Kiez 12|Currywurst Otto,Imbiss Yasemin,Café Morgenrot,Brauhaus Ecke,Pasta Kreuz|Pergamonmuseum,Reichstag,East Side Gallery', Múnich: 'Pension Isar|Wirtshaus Zum Bären,Biergarten Linde,Brezn Resi,Café Edel|Deutsches Museum,Schloss Nymphenburg' },
  CZ: { Praga: 'Hostel U Mostu|Hospoda U Jelena,Kavárna Nona,Bistro Vltava,Knedlík & Syn|Pražský hrad,Staronová synagoga' },
  AT: { Viena: 'Pension Mozartgasse|Gasthaus Poldi,Café Sperlhof,Würstelstand Leo,Beisl Zur Eule|Schönbrunn,Belvedere,Prater' },
  HU: { Budapest: 'Hostel Duna|Étterem Paprika,Lángos Béla,Ruin Kert,Kávéház Ilona|Széchenyi fürdő,Parlament' },
  IT: { Roma: 'Albergo Trastevere 8|Trattoria da Enzina,Pizzeria Il Forno Storto,Osteria Nonna Pia,Gelateria Fior di Neve,Carbonara Club|Colosseo,Musei Vaticani,Galleria Borghese', Florencia: 'Locanda del Giglio|Trattoria Ponte Rosso,Panini Beppe,Osteria del Grillo,Gelateria Alba|Uffizi,Cupola del Duomo', Venecia: 'Casa Laguna|Bacaro Do Gatti,Osteria Acqua Alta,Cicchetti Marina,Pasticceria Rialtina|Palazzo Ducale,Murano e Burano', Nápoles: 'B&B Vesuvio|Pizzeria Zia Carmela,Friggitoria Totò,Sfogliatella Mary|Pompei,Napoli Sotterranea' },
  MA: { Tánger: 'Riad Bab Kasbah|Café Al Bahr,Snack Medina,Restaurant Zitouna|Grottes d’Hercule,Kasbah', Chauen: 'Dar Zerka|Chez Hicham,Café Plaza Azul,Tajine Lalla Fatna|Ras El Maa,Kasbah', Fez: 'Riad Jnane|Café des Tanneurs,Dar Saffar,Couscous Oum Ali,Thé Rachid|Medersa Bouanania,Tanneries Chouara', Marrakech: 'Riad Al Warda|Table de Samira,Grillades Jemaa,Café Safran,Dar Mimouna,Jus Brahim|Jardin Majorelle,Palais Bahia,Medersa Ben Youssef', Casablanca: 'Hôtel Corniche Bleue|Poissonnerie du Port,Café Rosé,Snack Anfa|Mosquée Hassan II,Quartier Habous' },
  TH: { Bangkok: 'Baan Sukhum Hostel|Pad Thai Auntie Noi,Som Tam Corner,Rooftop Mali,Boat Noodles Lek,Khao Gaeng Daeng|Wat Pho,Grand Palace,Chatuchak', 'Chiang Mai': 'Lanna Garden House|Khao Soi Mae Pin,Nimman Grill,Night Bazaar Satay,Café Doi|Doi Suthep,Elephant Sanctuary', Phuket: 'Andaman Breeze Resort|Seafood Captain Chai,Kata Kitchen,Mango & Sticky,Sunset Bar Lom|Phi Phi,Big Buddha,Phang Nga' },
  JP: { Tokio: 'Hotel Sakura Ueno|Ramen Taiyo,Sushi Kobune,Izakaya Nonki,Tempura Hana,Curry Mikan,Café Neko|Senso-ji,teamLab,Shibuya Sky', Kioto: 'Ryokan Momiji|Soba Kawa,Obanzai Yuki,Udon Gion,Yakitori Take,Café Matcha Shiro|Kinkaku-ji,Fushimi Inari,Nijo-jo', Osaka: 'Hotel Dotonbori Kita|Takoyaki Taro,Okonomiyaki Fuji,Kushikatsu Ebisu,Ramen Kamui|Osaka-jo,Umeda Sky', Hiroshima: 'Guesthouse Momiji-an|Okonomi Chie,Kaki Oyster Bar,Udon Miya|Itsukushima,Genbaku Dome', Sapporo: 'Hotel Yuki|Miso Ramen Kita,Jingisukan Shiro,Kani Honten|Moerenuma,Mt. Moiwa' },
  US: { 'San Francisco': 'Bay Lantern Inn|Mission Taquería Lola,Clam Chowder Pete,Dumpling Alley,Golden Gate Diner,Burger Haight,Pancakes Sally|Alcatraz,California Academy of Sciences,Cable Car', 'Los Angeles': 'Sunset Palm Motel|Taco Truck El Güero,Venice Poke,Diner 66,Koreatown BBQ House,Silver Lake Tacos,Pancake Palace|Griffith Observatory,Getty Center,Universal Studios', 'San Diego': 'Pacific Surf Lodge|Fish Tacos Rubén,Harbor Grill,Old Town Cantina,Brunch Ocean|San Diego Zoo,USS Midway', 'Las Vegas': 'Neon Desert Hotel|Buffet Royale,Steak & Dice,Lucky Noodle,Diner Route 95,Pizza Flamingo|Grand Canyon,High Roller,Neon Museum', Seattle: 'Rainy Day Inn|Chowder Dock,Teriyaki Joe,Salmon Shack,Bagels Pike|Space Needle,Chihuly Garden', 'Nueva York': 'Hotel Gramercy Lane|Joe & Rosie’s Diner,Ramen Avenue B,Pizza Slice Tony,Pastrami Delancey,Steakhouse Old Homer,Brunch Williamsburg|Empire State,MoMA,Broadway', Boston: 'Beacon Street Inn|Lobster Roll Wally,Clam Shack Eddy,Cannoli North End,Irish Pub O’Dowd|Freedom Trail,Museum of Fine Arts', Filadelfia: 'Liberty Loft|Cheesesteak Frankie,Reading Market Stall 9,Soft Pretzel Lou|Independence Hall,Rocky Steps' },
  CU: { 'La Habana': 'Casa Particular Mirta|Paladar Doña Chela,La Guarapera,Rincón Habano,Ranchón Yamilé,Café Malecón|Castillo del Morro,Museo de la Revolución,Fábrica de Arte', 'Santiago de Cuba': 'Casa Yolanda|Paladar El Tivolí,Ranchón Caribe,Dulcería Nena|Castillo San Pedro,Casa de la Trova' },
  PT: { Lisboa: 'Pensão Alfama|Tasca do Zé,Marisqueira Tejo,Cantinho da Graça,Bifanas Rosa,Pastelaria Aurora|Torre de Belém,Mosteiro dos Jerónimos,Oceanário', Oporto: 'Casa Ribeira 21|Francesinha da Lurdes,Taberna Douro,Tasquinha Rita,Café Azulejo|Livraria Lello,Caves do Vinho', Coímbra: 'Residencial Mondego|Zé dos Grelhados,Tasca Estudante,Café Sé Velha|Universidade,Jardim Botânico' },
  IS: { Reikiavik: 'Camping Norðurljós|Fiskur & Franskar,Lamb Soup House,Grill Höfn,Pylsur Siggi,Brauð Anna,Kaffi Björk|Blue Lagoon,Golden Circle,Hvalaskoðun' },
  PE: { Lima: 'Hostal Miraflores 12|Cebichería Don Lucho,Chifa Wong Lee,Anticuchos Tía Rosa,Sanguchería El Faro|Museo Larco,Huaca Pucllana', Cuzco: 'Posada San Blas|Picantería La Ñusta,Quinta Doña Zoila,Trucha del Valle,Pollería Inti,Café Qantu|Machu Picchu,Sacsayhuamán,Valle Sagrado', Arequipa: 'Casona del Misti|Picantería La Chomba,Rocoto Relleno Ada,Café Sillar|Santa Catalina,Cañón del Colca' },
  BO: { 'La Paz': 'Hostal Illimani|Salteñas Doña Pacha,Mercado Lanza 14,Café Teleférico|Mi Teleférico,Valle de la Luna', Sucre: 'Casa Blanca Hostal|Chorizos Doña Nati,Salteñería Flor,Café Mirador|Casa de la Libertad,Cal Orck’o' },
  GB: { Londres: 'The Foxglove Hotel|Pie & Mash Eddie,Curry Brick Lane 9,The Red Badger,Dim Sum Soho,Sunday Roast Nell,Bagels Shoreditch|Tower of London,Westminster Abbey,Kew Gardens', Edimburgo: 'Thistle Guesthouse|The Haggis Hut,The Drowned Piper,Cullen Skink Isla,Scones Morag|Edinburgh Castle,Holyrood Palace', Liverpool: 'Albert Dock Rooms|Scouse Kitchen,Mersey Fish Bar,The Yellow Deli|The Beatles Story,Tate Liverpool', Manchester: 'Northern Quarter Loft|Curry Mile Zara,The Busy Bee,Pizza Cotton|Old Trafford,Science and Industry Museum' },
  ES: { 'San Sebastián': 'Pensión La Concha 5|Pintxos Amaia,Bar Txalupa,Sidrería Otzeta,Asador Igeldo,Tartas Miren|Monte Igueldo,Aquarium', Bilbao: 'Hostal Casco Viejo|Bar Nervión,Taberna Iker,Txoko Ane,Café Arenal|Guggenheim,Funicular de Artxanda', Santander: 'Pensión Sardinero|Rabas El Muelle,Bodega Cantabria,Heladería Norte|Centro Botín,Palacio de la Magdalena', Oviedo: 'Hotel Carbayón|Sidrería El Culete,Cachopo Casa Mino,Café Regenta|Catedral,Santa María del Naranco', 'A Coruña': 'Hostal Riazor|Pulpería Maruxa,Taberna do Mar,Tortilla Casa Berta|Torre de Hércules,Aquarium Finisterrae', 'Santiago de Compostela': 'Pensión Obradoiro|Pulpería Carme,Mesón do Camiño,Empanadas Sabela,Tartas de Fina|Pórtico de la Gloria,Cidade da Cultura' },
  IE: { Dublín: 'The Liffey Rooms|The Laughing Harp,Boxty Kitchen,Fish & Chips Molly,Irish Stew Nora,Brunch Temple|Trinity College,Kilmainham Gaol,Cliffs of Moher' },
  GR: { Atenas: 'Athena Rooms|Taverna Kostas,Souvlaki Dimitra,Ouzeri Plaka,Bougatsa Nikos,Café Olympia|Acropolis,Acropolis Museum', Salónica: 'Hotel Egnatia|Taverna Ladadika,Mezedes Yiorgos,Bougatsa Eleni|White Tower,Rotunda', Heraclión: 'Hotel Minos|Taverna Psaras,Dakos Maria,Kafeneio Kriti,Raki Stavros|Knossos,Elafonisi' },
  HR: { Zagreb: 'Hostel Tkalča|Štrukli Baka Ana,Konoba Dolac,Kavana Zrno|Museum of Broken Relationships,Mirogoj', Split: 'Apartman Riva|Konoba Stari Ribar,Pizzeria Dalmata,Buffet Marjan,Peka Luka|Dioklecijanova palača,Hvar', Dubrovnik: 'Villa Lapad|Konoba Kameni Most,Oyster Bar Ston,Taverna Stradun,Gelato Zora|Gradske zidine,Lokrum' },
  SI: { Liubliana: 'Hostel Zmaj|Gostilna Pri Lipi,Burek Nina,Kavarna Trnovo|Ljubljanski grad,Blejsko jezero' },
  MX: { 'Ciudad de México': 'Casa Condesa 40|Tacos Don Chema,Fonda Lupita,Pozolería Tía Meche,Mezcalería Xoco,Cantina El Gallo,Churros La Esquina|Teotihuacán,Museo de Antropología,Casa Azul', Oaxaca: 'Posada Jacarandas|Mole Doña Coty,Tlayudas Güera,Mercado 20 puesto 7,Café Copal|Monte Albán,Hierve el Agua', Mérida: 'Hacienda Ceiba|Cochinita El Primo,Panuchos Nachi,Marquesitas Paty|Chichén Itzá,Cenotes de Cuzamá', Cancún: 'Hotel Playa Nácar|Mariscos El Pelícano,Tacos La Palapa,Ceviche Karen,Beach Club Sol,Aguachile Beto|Isla Mujeres,Tulum,Xcaret', Guadalajara: 'Hotel Chapala|Tortas Ahogadas Memo,Birria Las Comadres,Cantina Jalisco|Hospicio Cabañas,Tequila' },
  CH: { Zúrich: 'Chalet Uetli|Fondue Stübli,Rösti Haus Vreni,Raclette Toni,Café Limmat|Titlis,Kunsthaus', Ginebra: 'Auberge du Lac|Fondue Chez Yvette,Bistrot Carouge,Boulangerie Odile|Jet d’Eau,Mont Salève', Berna: 'Gasthof Aare|Käse Alp,Bratwurst Urs,Café Zytglogge|Zentrum Paul Klee,Rosengarten' },
  VN: { Hanói: 'Hanoi Lotus Hotel|Phở Bà Lan,Bún Chả Minh,Bánh Mì Số 8,Nem Phố Cổ,Cà Phê Trứng Hoa|Hạ Long Bay,Water Puppet Theatre,Văn Miếu', 'Da Nang': 'My Khe Beach House|Mì Quảng Cô Ba,Hải Sản Bé Tư,Bánh Xèo Út|Golden Bridge,Hội An', 'Ciudad Ho Chi Minh': 'Saigon Corner Hotel|Cơm Tấm Sáu,Hủ Tiếu Nam,Rooftop Rạng Đông,Ốc Đêm,Cà Phê Sữa Đá Vy|Củ Chi,War Remnants Museum' },
  KH: { 'Phnom Penh': 'Mekong Breeze Inn|Amok Srey Mom,Num Banh Chok Dara,Riverside Grill Sok|Royal Palace,Tuol Sleng', 'Siem Reap': 'Lotus Angkor Villa|Khmer BBQ Vanna,Lok Lak House,Pub Street Noodles,Café Apsara|Angkor Wat,Ta Prohm,Tonlé Sap' },
  IN: { Delhi: 'Hotel Chandni Star|Chole Bhature Gopal,Butter Chicken Bagh,Thali Annapurna,Kebab Nizam Gali,Chai Corner|Red Fort,Humayun’s Tomb,Qutub Minar', Agra: 'Taj View Guesthouse|Rooftop Yamuna,Tandoor Shyam,Petha Sweets|Taj Mahal,Agra Fort', Jaipur: 'Haveli Pink Rose|Dal Baati Rani,Rooftop Hawa,Masala Dosa Devi,Lassi Wala Om|Amber Fort,Hawa Mahal', Bombay: 'Colaba Sea Lodge|Vada Pav Ashok,Thali Juhu,Fish Koliwada,Irani Farhad|Elephanta Caves,Gateway of India' },
  CO: { Bogotá: 'Hostal La Candelaria|Ajiaco Doña Elvia,Arepas La 70,Asadero El Llano,Café Páramo|Museo del Oro,Monserrate', Medellín: 'Casa Laureles|Bandeja Paisa Rosalba,Empanadas El Paisita,Parrilla Poblado,Café Comuna|Comuna 13,Guatapé', Cartagena: 'Casa Getsemaní|Cevichería La Boquilla,Cocina de Petrona,Terraza Bolívar,Arepa de Huevo Magola,Coco Loco Yira|Islas del Rosario,Castillo San Felipe' },
  KE: { Nairobi: 'Acacia Garden Lodge|Nyama Choma Kamau,Swahili Plate Amina,Grill Savannah,Ugali House,Kahawa Corner|Masai Mara,Giraffe Centre,Nairobi National Park', Mombasa: 'Diani Palm Resort|Seafood Hassan,Biryani Old Town,Coconut Grill,Beach Shack Juma|Fort Jesus,Wasini Island' },
  MV: { Malé: 'Thari Lagoon Villas|Reef Grill,Sunset Deck,Curry Dhoni,Lobster Night,Sandbank Picnic,Mas Huni Café|Manta Point,Whale Shark Tour,Sunset Cruise' },
  CA: { Toronto: 'Maple Street Hotel|Peameal Sandwich Stall,Dim Sum Spadina,Diner Ossington,Taproom Queen West,Pancakes Moose|Niagara Falls,CN Tower,Royal Ontario Museum', Montréal: 'Auberge du Plateau|Poutine Chez Gaston,Smoked Meat Lou,Café Saint-Denis,Bagels Mile End|Basilique Notre-Dame,Mont Royal', Québec: 'Auberge Petit-Champlain|Cabane à Sucre Lise,Bistro Rempart,Crêpes Dufferin|Citadelle,Chute Montmorency', Vancouver: 'Harbour View Inn|Salmon House Kai,Sushi Robson,Food Truck Granville,Ramen Denman,Brunch Kitsilano|Capilano Bridge,Whale Watching,Grouse Mountain' },
  AU: { Sídney: 'Harbour Bridge Hotel|Fish Market Stall 9,Thai Newtown,The Rocks Tavern,Meat Pie Harry,Oyster Quay,Brunch Bondi|Opera House,Taronga Zoo,Blue Mountains', Melbourne: 'Laneway Lodge|Dumplings Swanston,Souvlaki Lonsdale,Parma & Pint,Café Hosier,Brunch Fitzroy|Great Ocean Road,Penguin Parade', Brisbane: 'River City Rooms|Prawn Shack Moreton,Burger West End,Café Kookaburra|Lone Pine Koala Sanctuary,GOMA', Cairns: 'Reef Backpackers|Barramundi Grill,Esplanade Kebab,Croc Burger,Mango Smoothie Bar|Great Barrier Reef,Daintree' },
  NZ: { Auckland: 'Sky Harbour Hotel|Hāngī House,Green Mussel Bar,Pie Shop Ponsonby,Café Flat White Lane|Hobbiton,Sky Tower', Wellington: 'Cuba Street Rooms|Seafood Chowder Kate,Burger Te Aro,Café Tui|Te Papa,Wētā Workshop', Christchurch: 'Avon River Lodge|The Tramline Diner,Lamb & Co,Fish & Chips Lyttelton,Bakery Sumner|Kaikōura,Antarctic Centre' },
  AR: { 'Buenos Aires': 'Hotel Palermo Viejo|Parrilla Don Anselmo,Pizzería La Angelita,Bodegón El Obrerito,Empanadas Doña Tota,Heladería Palmira,Café Tortuga|Teatro Colón,MALBA,Delta del Tigre', Mendoza: 'Posada del Malbec|Parrilla Los Álamos,Bodega Tres Acequias,Empanadas Cuyanas|Ruta del Vino,Aconcagua', Córdoba: 'Hostel Nueva Córdoba|Choripán Güemes,Locro Doña Elba,Café Cañada|Manzana Jesuítica,Villa Carlos Paz', Bariloche: 'Cabañas del Nahuel|Cordero Patagónico Lito,Cervecería Ñire,Fondue Cerro,Chocolates Nieve|Cerro Catedral,Circuito Chico' },
  CL: { Santiago: 'Hotel Lastarria Sur|Marisquería Central,Picada Ña Juana,Completos Don Tito,Café Bellavista|Cerro San Cristóbal,Valle Nevado', Valparaíso: 'Casa Cerro Alegre|Chorrillana El Puerto,Caleta Portales 3,Café Ascensor|La Sebastiana,Ascensor El Peral' },
  EG: { 'El Cairo': 'Nile Crown Hotel|Koshary Abu Samir,Falafel Om Nagi,Kebab El Hussein,Mulukhiya Zamalek,Café Naguib|Pyramids of Giza,Egyptian Museum,Khan el-Khalili', Luxor: 'Pharaoh’s Garden Hotel|Nile Terrace,Tagine Hatshepsut,Sofra Karim,Juice Habibi|Valley of the Kings,Karnak,Hot Air Balloon', Alejandría: 'Corniche Hotel|Fish Abu Nader,Foul Sidi Gaber,Café Blu|Bibliotheca Alexandrina,Qaitbay Citadel' },
  JO: { Amán: 'Rose City Hotel|Mansaf Abu Zaid,Hummus Rainbow,Falafel Jabal,Shawarma Lina,Café Wadi|Petra,Wadi Rum,Dead Sea' },
  ZA: { 'Ciudad del Cabo': 'Table Bay Guesthouse|Braai House Thabo,Bo-Kaap Curry Fatima,Seafood Kalk Bay,Wine & Biltong,Gatsby Corner,Brunch Camps Bay|Table Mountain,Robben Island,Boulders Beach', Johannesburgo: 'Maboneng Lofts|Shisanyama Sipho,Bunny Chow Priya,The Rusty Rhino,Pap & Wors Lindiwe,Café Melville|Apartheid Museum,Soweto,Kruger', Durban: 'Golden Mile Hotel|Prawns Umhlanga,Bunny Chow Naidoo,Beachfront Grill,Curry Market|uShaka Marine World,Moses Mabhida' },
  DK: { Copenhague: 'Nyhavn Hostel|Smørrebrød Inge,Fiskebar Nord,Pølse Jens,Café Hygge,Kanelsnegl Bageri|Tivoli,Louisiana,Rosenborg Slot' },
  SE: { Estocolmo: 'Gamla Stan Hotell|Köttbullar Britta,Sill & Dill,Korv Sven,Pizzeria Slussen,Fika Södermalm|Vasamuseet,Skansen,ABBA Museum', Malmö: 'Hotell Möllan|Falafel Möllan,Smörgås Elsa,Café Öresund|Turning Torso,Malmöhus Slott' },
  NO: { Oslo: 'Fjordgata Hotell|Fiskesuppe Kari,Grønland Curry,Pølse Karl,Brunost Vaffel,Café Løkka|Munch,Vigelandsparken,Holmenkollen', Bergen: 'Bryggen Rooms|Fisketorget 5,Reinsdyr Pub,Suppe Bar,Kanelbolle Liv|Fløibanen,Hardangerfjord' },
  FI: { Helsinki: 'Hotelli Meri|Lohikeitto Aino,Poro Grilli,Karjalanpiirakka Kauppa,Kahvila Lumi|Suomenlinna,Temppeliaukio' },
  TR: { Estambul: 'Hotel Galata Rüya|Kebap Usta Mehmet,Meyhane Deniz,Balık Ekmek Eminönü,Pide Karaköy,Baklava Hacı Nuri,Kahvaltı Cihangir|Ayasofya,Topkapı,Bosphorus Cruise', Ankara: 'Otel Anıt|Döner Ali Usta,Mantı Ayşe,Çay Bahçesi|Anıtkabir,Anadolu Medeniyetleri', İzmir: 'Kordon Otel|Meze Alsancak,Balıkçı Yakup,Kumru Kemal,Boyoz Fırını|Ephesus,Pamukkale', Konya: 'Selçuk Konağı|Etli Ekmek Hasan,Fırın Kebabı Şems,Lokanta Gül,Tirit Nene|Kapadokya,Mevlâna' },
  ID: { Yakarta: 'Hotel Batavia Kota|Nasi Goreng Pak Budi,Sate Bu Rini,Bakso Mas Joko,Kopi Tua|Kota Tua,Monas', Bali: 'Villa Ubud Hijau|Warung Ibu Made,Babi Guling Ketut,Beach Club Ombak,Nasi Campur Wayan,Seafood Jimbaran,Kopi Canggu|Tanah Lot,Tegallalang,Uluwatu' },
  SG: { Singapur: 'Hotel Orchid Quay|Chicken Rice Ah Seng,Laksa Auntie Mei,Satay Stall 12,Chilli Crab Harbour,Roti Prata Raju,Kaya Toast Lim|Gardens by the Bay,Night Safari,Marina Bay' },
  MY: { 'Kuala Lumpur': 'Bintang Suites|Nasi Lemak Kak Yah,Jalan Alor Grill,Banana Leaf Devi,Dim Sum Petaling,Teh Tarik Pak Din|Petronas Towers,Batu Caves', 'George Town': 'Lebuh Heritage Inn|Char Kway Teow Uncle Tan,Assam Laksa Siew,Cendol Ah Hock|Kek Lok Si,Penang Hill' },
};

const DESAYUNO = /^(Caf|Kaff|Kav|Kahv|Kah|Cà Phê|Kopi|Kaya|Teh|Chai|Bagel|Brunch|Pancake|Boulang|Pastel|Fika|Kanel|Scones|Bakery)/;
const MERIENDA = /^(Gelat|Helad|Gaufres|Chocol|Dulcer|Sfogl|Pasticc|Petha|Cendol|Marques|Tartas|Crêp|Cannoli|Baklava|Mango|Jus |Juice|Coco Loco|Lassi|Churros|Thé|Bougatsa|Cabane)/;
// Cómo se llega de una ciudad a la siguiente: en tren si no dice otra cosa.
const LLEGA = { MA: 'coche', IS: 'coche', TH: 'vuelo', CU: 'autobus', PE: 'autobus', BO: 'autobus', GR: 'ferri', HR: 'autobus', SI: 'autobus', MX: 'vuelo', VN: 'vuelo', KH: 'autobus', CO: 'vuelo', MV: 'vuelo', AU: 'vuelo', NZ: 'vuelo', AR: 'vuelo', CL: 'vuelo', JO: 'vuelo', ZA: 'vuelo', FI: 'vuelo', TR: 'autobus', ID: 'vuelo', SG: 'vuelo', MY: 'autobus',
  'San Diego': 'coche', 'Los Angeles': 'coche', 'Las Vegas': 'coche', Seattle: 'coche', Valparaíso: 'autobus' };
const VIAJE = {
  tren: (a, b) => txt('Tren {a} → {b}', { a, b }), autobus: (a, b) => txt('Autobús {a} → {b}', { a, b }), vuelo: (a, b) => txt('Vuelo {a} → {b}', { a, b }),
  ferri: (a, b) => txt('Ferri {a} → {b}', { a, b }), coche: (a, b) => txt('Gasolina {a} → {b}', { a, b }),
};
const METRO = new Set('París,Bruselas,Ámsterdam,Berlín,Múnich,Praga,Viena,Budapest,Roma,Nápoles,Bangkok,Tokio,Kioto,Osaka,Sapporo,San Francisco,Los Angeles,Nueva York,Boston,Filadelfia,Lisboa,Oporto,Lima,Londres,Bilbao,Atenas,Ciudad de México,Guadalajara,Delhi,Jaipur,Bombay,Medellín,Toronto,Montréal,Vancouver,Sídney,Buenos Aires,Santiago,El Cairo,Copenhague,Estocolmo,Oslo,Helsinki,Estambul,Ankara,İzmir,Yakarta,Singapur,Kuala Lumpur,Hanói,Ciudad Ho Chi Minh'.split(','));

/** Parte un total en trozos redondos (múltiplos de `paso`) que suman justo el total. */
function parte(total, pesos, paso) {
  const suma = pesos.reduce((a, b) => a + b, 0);
  let queda = total;
  return pesos.map((p, i) => {
    const x = i === pesos.length - 1 ? queda : Math.round((total * p) / suma / paso) * paso;
    queda -= x;
    return x;
  });
}
const PESOS = [23, 17, 29, 14, 19, 11]; // para que no salgan todos iguales

/**
 * Lo que se gastó en una ciudad del ejemplo, gasto a gasto. Suma justo `total`.
 * @param {string} pais @param {string} ciudad
 * @param {number} total en céntimos, múltiplo de 100
 * @param {{ ciudad: string } | null} antes la parada anterior del viaje
 * @param {number} [paso] a qué se redondea cada gasto, en céntimos (100 en monedas sin decimales)
 * @returns {{ cat: string, concepto: string, importe: number, dia: number }[]} `dia`: cuántos días después de llegar
 */
export function gastosDeCiudad(pais, ciudad, total, antes = null, paso = 10) {
  const [hotel, comer, ver] = SITIOS[pais][ciudad].split('|').map((x) => x.split(','));
  const [aloj, rest, taxi, visit] = parte(total, [46, 27, 12, 15], 100);
  const llega = LLEGA[ciudad] ?? LLEGA[pais] ?? 'tren';
  const moverse = [
    antes ? VIAJE[llega](antes.ciudad, ciudad) : llega === 'coche' ? txt('Alquiler del coche') : txt('Taxi del aeropuerto al hotel'),
    METRO.has(ciudad) ? txt('Metro, abono de varios días') : txt('Autobuses por la ciudad'),
    txt('Taxi de vuelta al hotel'),
  ];
  const comida = (sitio, i) => (DESAYUNO.test(sitio) ? txt('Desayuno en {sitio}', { sitio }) : MERIENDA.test(sitio) ? txt('Merienda en {sitio}', { sitio }) : i % 2 ? txt('Comida en {sitio}', { sitio }) : txt('Cena en {sitio}', { sitio }));
  const grupo = (cat, nombres, importe, pesos, dia) => parte(importe, pesos.slice(0, nombres.length), paso).map((x, i) => ({ cat, concepto: nombres[i], importe: x, dia: dia(i) }));
  return [
    ...grupo('aloj', hotel, aloj, [1], () => 0),
    ...grupo('rest', comer.map(comida), rest, PESOS, (i) => i >> 1),
    ...grupo('taxi', moverse, taxi, [5, 3, 2], (i) => i),
    ...grupo('visit', ver, visit, [5, 4, 3], (i) => i),
  ].filter((x) => x.importe > 0);
}
/** Lo que no es de ninguna ciudad: los vuelos y el seguro. */
export function gastosSueltos(total, paso = 10) {
  const [ida, vuelta, seguro] = parte(total, [46, 40, 14], paso);
  return [{ cat: 'taxi', concepto: txt('Vuelo de ida'), importe: ida, dia: -40 }, { cat: 'taxi', concepto: txt('Vuelo de vuelta'), importe: vuelta, dia: -40 }, { cat: 'otros', concepto: txt('Seguro de viaje'), importe: seguro, dia: -38 }].filter((x) => x.importe > 0);
}
