// Las escenas de «Novedades y dudas» (SPEC 3.48): dibujos de 290 × 140 que se mueven una vez y se quedan en el final. Al tocarlos se repiten.
// Aquí va lo que se ve; cómo se mueve está en styles/novedades.css. --x y --y son el sitio dentro del dibujo; --d, lo que espera.
// Nombres, gastos e importes son inventados.
import { formato } from '../../domain/dinero.js?v=0.9.50';
import { icono, I, cuantos } from '../../ui/html.js?v=0.9.50';
import { mesCorto } from '../../lib/fechas.js?v=0.9.50';
import { txt } from '../../lib/idioma.js?v=0.9.50';

/** India a trazo grueso, en un lienzo de 92 × 92. Sale de vendor/mundo.js aligerado: ese fichero solo se descarga con el mapa. */
const INDIA = 'M6.4 41.7L7.9 41.4L8.1 40.3L10.9 40.8L12.8 40L13.4 40.6L14.3 40.1L13.3 36.2L12.2 36.1L11.7 35.4L11.8 33.6L10 32.8L10.2 31.5L12.6 28.8L13.7 29.8L16.6 29L17.9 26.5L19.5 25.7L20.8 22.8L22 22.3L22.3 21.2L24.3 19.2L24.1 16.7L26.2 15.4L24.5 14.5L24.4 13.6L23.5 13.6L22.6 12.2L23 11.1L22.5 10.4L23.2 9.6L22.3 9.2L22 8.2L22.4 7.3L23.4 6.9L27.3 7.8L29.8 7L33.1 4.4L33.8 4.5L34.6 7.4L36.4 8.4L35.7 9.4L35.9 11.1L36.8 12.2L37 14.4L36.2 14.9L35.6 14.1L34.7 14.3L35.7 16.2L35.7 18.3L36.7 18L37.8 19.4L39.6 20L39.7 20.7L42 22L40.3 23.4L39.4 26.3L44.4 29.3L46.7 29.9L46.8 30.4L48.4 30.9L50.6 30.5L52 31.1L52.2 31.9L53.8 32.8L54.9 32.6L55.3 33.3L61.4 34L61.9 32.9L61.4 31.6L61.7 29.2L63.1 28.6L63.8 29.3L63.9 31.1L63.5 31.5L64.6 32.6L71.6 32.7L72.8 32.3L72.8 31.1L71.4 30.3L71.5 29.7L74.1 29.3L76 26.9L77.5 26.6L79.8 24.8L82 25.6L83.8 24.3L84.7 25L84.1 26L84.9 25.6L85.3 26.5L84.5 27.6L87.3 28.2L87.4 29.1L86.1 30.2L86.7 31.7L85.7 31L84.2 31.2L81.3 33.3L81.3 35L79.7 37.3L80.1 38.1L78.5 41.7L76.2 41.1L76.4 43.9L75.8 44.3L75.5 46.8L75.1 47.4L74.6 46.9L74.2 47.4L73.2 42.2L72.4 42.2L71.5 44.4L71 43.7L70.7 44L70.2 42.6L70.8 41L72.2 40.7L73.2 38.6L73.9 38.4L72.7 37.7L66.5 37.3L66.1 34.5L65.3 35.1L64.3 33.9L63.7 34.4L62.5 33.4L62.7 34L61.7 35.5L64.1 37.4L62.7 37.7L61.5 39.4L63.5 40.5L63 42.3L64 43.8L64.4 48.4L63.4 48.5L63.2 47L63.1 48.3L61.8 48.4L62 46.9L61.3 46.2L61.9 47L61.3 47.8L58.3 49.6L58.6 51.2L58 52.3L56.6 53.1L56.7 53.5L53.8 54L53.6 54.5L54.3 54.4L50.6 58.3L45.8 61.8L45.5 63.3L42.8 64L41.9 65.7L41 65.3L40 65.8L39.4 67.6L40.1 72.2L39.7 71.5L39.4 71.8L40.2 72.5L38.4 78.4L38.8 78.7L38.8 81.2L37.3 81.4L36.3 83.3L36.5 84L37.6 84.4L34.8 84.6L33.8 86.6L32.3 87.5L29.7 85.2L29.1 82.3L25.2 74.8L23.6 69.3L20.7 63.6L19.4 57.3L19.8 56.2L19.2 56L19.3 55.3L19.7 55.4L19.2 55.2L18.9 53.8L19.5 51.3L18.7 48.9L20.1 48.1L18.5 48.2L18.9 47.4L18.5 47.4L18.5 46.8L19.3 46.6L17.5 46.5L17.8 47.1L17.1 47.9L17.7 48.7L17 49.8L13.4 51.1L11.8 50L8.6 46.5L8.8 46L9.4 46.5L11.9 45.6L12.8 44L10.5 45L9.3 44.8L7.7 43.7L7.1 42.6L8.1 41.7L6.8 42.5L6.4 42.1z';
/** Delhi, Jodhpur, Jaipur, Agra, Benarés y Bombay, en el mismo lienzo. */
const PARADAS = [[31.4, 27], [19.8, 34.2], [27.6, 32.4], [33.7, 31.4], [47.6, 37.3], [19.5, 55.9]];

const eur = (c) => formato(c, 'EUR');
const en = (x, y, d) => `--x:${x}px;--y:${y}px${d === undefined ? '' : `;--d:${d}ms`}`;
const cara = (letra, color, x, y, d, clase = 'pop') => `<b class="nv-av ${clase}" style="--c:var(--av-${color});${en(x, y, d)}">${letra}</b>`;
const fila = (x, y, emoji, texto, valor, clase = '') => `<span class="nv-fila ${clase}" style="${en(x, y)}"><i>${emoji}</i><span>${texto}</span><em>${valor}</em></span>`;
const hecho = (d) => `<em class="pop" style="--d:${d}ms">${icono(I.hecho)}</em>`;

/** @type {Record<string, () => string>} */
export const ESCENAS = {
  mapa: () => `<svg class="nv-india" viewBox="0 0 92 92" aria-hidden="true"><path class="base" d="${INDIA}"/><path class="mia" d="${INDIA}"/>
      ${PARADAS.slice(1).map((p, i) => `<line class="pop" style="--d:${500 + i * 190}ms" x1="${PARADAS[i][0]}" y1="${PARADAS[i][1]}" x2="${p[0]}" y2="${p[1]}"/>`).join('')}
      ${PARADAS.map((p, i) => `<circle class="pop" style="--d:${400 + i * 190}ms" cx="${p[0]}" cy="${p[1]}" r="2"/>`).join('')}</svg>
    <span class="nv-pin cae" style="${en(46, 17, 1650)}">${icono(I.lugar)}</span>
    <span class="nv-txt sube" style="${en(172, 44, 1900)}"><b>India</b><span>${cuantos(6, 'ciudad', 'ciudades')}</span><span>${txt('{importe} tuyos', { importe: eur(42720) })}</span></span>`,
  ruleta: () => `<span class="nv-rueda" style="${en(28, 16)}"><i></i><b>TK</b></span><span class="nv-chin" style="${en(74, 3)}"></span>
    ${cara('A', 2, 172, 36, 2150, 'grande pop')}<span class="nv-txt sube" style="${en(172, 80, 2250)}"><b>${txt('Paga Ana')}</b></span>`,
  moneda: () => `<span class="nv-pastilla sube" style="${en(14, 46, 100)}"><small>${txt('Pagas')}</small><b>${formato(5000, 'USD')}</b></span>
    <span class="nv-moneda" style="${en(129, 54)}">€</span>
    <span class="nv-pastilla on sube" style="${en(172, 46, 1150)}"><small>${txt('Se apunta')}</small><b>${eur(4659)}</b></span>`,
  informe: () => `<span class="nv-ranura" style="${en(62, 14)}"></span><span class="nv-sale" style="${en(75, 18)}"><span class="nv-papel"><b>${txt('India · 3 semanas')}</b><strong>${eur(256340)}</strong><span>${cuantos(36, 'gasto', 'gastos')}</span><u></u><u></u></span></span>`,
  ticket: () => `<span class="nv-papel fijo" style="${en(34, 14)}">${[[txt('Tortilla'), 950], [txt('Croquetas'), 800], [txt('Café'), 160], [txt('Total'), 1910]].map(([n, c]) => `<span class="nv-linea">${n}<em>${eur(c)}</em></span>`).join('')}</span>
    ${cara('A', 2, 210, 16, 500, 'vuela')}${cara('M', 3, 210, 43, 900, 'vuela')}${cara('L', 4, 240, 43, 1050, 'vuela')}${cara('D', 5, 210, 70, 1450, 'vuela')}`,
  recordar: () => `${cara('L', 1, 22, 82, 0)}<span class="nv-globo sube" style="${en(60, 18, 350)}"><b>${eur(1850)}</b><span>${txt('Ana, lo de la cena. Con cariño.')}</span>${hecho(1250)}</span>`,
  repite: () => `<span class="nv-sino" style="${en(98, 8)}"><i></i><span>${txt('No')}</span><span>${txt('Sí')}</span></span>
    ${['01', '02', '03'].map((m, i) => `<span class="nv-hojita sube" style="${en(29 + i * 82, 50, 850 + i * 260)}"><small>${mesCorto(`2026-${m}`, '2026')}</small><b>1</b>${hecho(1150 + i * 260)}</span>`).join('')}`,
  factura: () => `${fila(20, 14, '📺', 'Netflix', eur(1299))}<span class="nv-fila alta" style="${en(20, 58)}"><i>💡</i><span>${txt('Luz')}</span><em class="nv-pide">${txt('¿Cuánto?')}</em><em class="nv-pone">${eur(4820)}</em></span>`,
  fijo: () => `${fila(20, 10, '🏠', txt('Alquiler'), eur(65000))}${fila(20, 50, '📺', 'Netflix', eur(1299), 'deja')}${fila(20, 90, '🌐', txt('Internet'), eur(3000))}<span class="nv-dedo" style="${en(176, 52)}"></span>`,
  invitar: () => `<span class="nv-enlace sube" style="${en(45, 16, 80)}">${icono(I.enlace)}<span>${txt('Únete a Lisboa')}</span></span>
    ${[['A', 2], ['M', 3], ['P', 6], ['D', 5]].map(([l, c], i) => cara(l, c, 73 + i * 38, 82, 700 + i * 160, 'media pop')).join('')}`,
  archivar: () => `<span class="nv-detras" style="${en(20, 12)}">${txt('Archivar')}</span>${fila(20, 12, '🚋', 'Lisboa', txt('en paz'), 'desliza-izq')}${fila(20, 54, '🏠', txt('Piso'), `−${eur(4200)}`, 'ocupa')}
    <span class="nv-pil" style="${en(0, 100)}"><span>${icono(I.archivar)}${txt('Archivados')}<b class="pop" style="--d:1500ms">1</b></span></span>`,
  cuenta: () => `${[48, 176].map((x, k) => `<span class="nv-movil" style="${en(x, 12)}">${[0, 1, 2].map((i) => `<i${k ? ' class="sube"' : ''} style="--c:var(--av-${i + 1});--d:${1000 + i * 160}ms"></i>`).join('')}</span>`).join('')}<span class="nv-punto" style="${en(122, 66)}"></span>`,
};

/** Una escena, que es un botón: al tocarla se repite. `espera`: quieta en su primer fotograma hasta que asoma. */
export const escena = (id, espera = false) => `<button type="button" class="nv-esc${espera ? ' espera' : ''}" data-a="nv-escena" data-v="${id}" aria-label="${txt('Repetir la animación')}"><span class="nv-caja" aria-hidden="true">${ESCENAS[id]()}</span></button>`;
