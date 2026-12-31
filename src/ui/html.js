// Piezas base de la interfaz: texto seguro, iconos, avatares y las palabras del saldo.
import { enIngles, txt } from '../lib/idioma.js?v=0.9.58';

/** Escapa texto escrito por personas antes de meterlo en HTML. */
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Icono de trazo (grosor 2, esquinas redondeadas) a partir de un camino SVG en rejilla de 24. */
export const icono = (d) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;

export const I = {
  atras: 'M15 5l-7 7 7 7',
  sig: 'M9 5l7 7-7 7',
  mas: 'M12 5v14M5 12h14',
  abajo: 'M6 9l6 6 6-6',
  gastos: 'M4 6h16M4 12h16M4 18h16',
  saldos: 'M4 8h14l-3-3M20 16H6l3 3',
  graficas: 'M5 20V10M12 20V4M19 20v-7',
  actividad: 'M12 4a8 8 0 100 16 8 8 0 000-16M12 8v4l3 2',
  invitar: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  whatsapp: 'M12 3.5a8.5 8.5 0 00-7.3 12.8L3.5 20.5l4.3-1.1A8.5 8.5 0 1012 3.5zM9.2 8.2c-.4 2.9 2.9 6.6 6.4 6.6l.9-1.5-1.9-1-1 .8a4.6 4.6 0 01-2.4-2.4l.8-1-.9-1.9z',
  excel: 'M4 4h16v16H4zM4 9.5h16M4 14.5h16M10 4v16',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M18 18v2h2v-2zM7 7h.01M17 7h.01M7 17h.01',
  enlace: 'M10 14a4 4 0 0 0 5.66 0l3-3a4 4 0 0 0-5.66-5.66l-1 1M14 10a4 4 0 0 0-5.66 0l-3 3a4 4 0 0 0 5.66 5.66l1-1',
  persona: 'M12 12a4 4 0 100-8 4 4 0 000 8M5 20c1-4 13-4 14 0',
  buscar: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-3.8-3.8',
  borrar: 'M21 6H9l-6 6 6 6h12zM12 9.5l5 5M17 9.5l-5 5',
  quitar: 'M7 7l10 10M17 7L7 17',
  asa: 'M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01',
  editar: 'M4 20h4L19 9l-4-4L4 16zM14 6l4 4',
  hecho: 'M5 12.5l4.5 4.5L19 7.5',
  regalo: 'M4 12h16v8H4zM3 8h18v4H3zM12 8v12M12 8C8 8 7 6.5 7 5.3 7 3 11 3 12 8c1-5 5-5 5-2.7C17 6.5 16 8 12 8',
  pagado: 'M4 12h16M14 6l6 6-6 6',
  incluir: 'M9 14l-4-4 4-4M5 10h9a5 5 0 010 10h-2',
  mensaje: 'M4 5h16v11H10l-5 4v-4H4z',
  sol: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41',
  luna: 'M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z',
  opciones: 'M6.5 12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM13.5 12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0zM20.5 12a1.5 1.5 0 11-3 0 1.5 1.5 0 013 0z',
  rejilla: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z',
  archivar: 'M4 5h16v4H4zM6 9v10h12V9M10 13h4',
  camara: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7',
  rayo: 'M13 3L5 13.5h6L10 21l9-11h-6.5z',
  ticket: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  gente: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7M3 20c.5-5 11.5-5 12 0M16 4.5a3.5 3.5 0 010 6.5M18 14.5c2 .8 3 2.5 3 5.5',
  clip: 'M20.5 11.5l-8.2 8.2a5 5 0 01-7.1-7.1l8.6-8.6a3.3 3.3 0 014.7 4.7l-8.6 8.6a1.7 1.7 0 01-2.4-2.4l7.9-7.9',
  chispa: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z',
  etiqueta: 'M3 12V4h8l10 10-8 8zM7.5 7.5h.01',
  cajon: 'M4 13l2.5-8h11L20 13v6H4zM4 13h5l1.5 2.5h3L15 13h5',
  campana: 'M18 16v-5a6 6 0 10-12 0v5l-2 2h16zM10 21h4',
  calendario: 'M5 6h14v14H5zM5 10.5h14M9 3.5v4M15 3.5v4',
  lugar: 'M12 21s7-6.2 7-11a7 7 0 10-14 0c0 4.8 7 11 7 11zM12 12.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5',
  moneda: 'M12 4a8 8 0 100 16 8 8 0 000-16M15 9.3a4 4 0 100 5.4M7.5 11h5M7.5 13h5',
  pregunta: 'M12 3.5a8.5 8.5 0 100 17 8.5 8.5 0 000-17M9.6 9.6a2.4 2.4 0 114 1.8c-.8.6-1.6 1-1.6 2.1M12 16.6h.01',
  ajustes: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.65 1.65 0 00.33 1.82l.06.06a2 2 0 11-2.83 2.83l-.06-.06a1.65 1.65 0 00-1.82-.33 1.65 1.65 0 00-1 1.51V21a2 2 0 11-4 0v-.09A1.65 1.65 0 009 19.4a1.65 1.65 0 00-1.82.33l-.06.06a2 2 0 11-2.83-2.83l.06-.06a1.65 1.65 0 00.33-1.82 1.65 1.65 0 00-1.51-1H3a2 2 0 110-4h.09A1.65 1.65 0 004.6 9a1.65 1.65 0 00-.33-1.82l-.06-.06a2 2 0 112.83-2.83l.06.06a1.65 1.65 0 001.82.33H9a1.65 1.65 0 001-1.51V3a2 2 0 114 0v.09a1.65 1.65 0 001 1.51 1.65 1.65 0 001.82-.33l.06-.06a2 2 0 112.83 2.83l-.06.06a1.65 1.65 0 00-.33 1.82V9a1.65 1.65 0 001.51 1H21a2 2 0 110 4h-.09a1.65 1.65 0 00-1.51 1z',
};

/**
 * De dónde sale la foto de perfil ya descargada (SPEC 3.24). La pone lib/perfil.js: devuelve la dirección
 * para <img> o null, y entonces la pide y cambia el círculo cuando llega.
 * @type {(foto: string) => string|null}
 */
let urlFoto = () => null;
export const ponUrlFoto = (f) => {
  urlFoto = f;
};

/**
 * Avatar: círculo con la foto de perfil, el avatar elegido o, si no hay, la inicial, sobre el color fijo del miembro.
 * Mientras la foto no llega (o si no se puede ver) sale el emoji o la inicial. Tamaños 28, 32, 36 (por defecto), 40, 44 y 64.
 */
export function avatar(m, tam = 36) {
  const u = m.foto ? urlFoto(m.foto) : null;
  if (u) return `<span class="av av-${tam} foto" style="--c:var(--av-${m.color})" aria-hidden="true"><img src="${esc(u)}" alt=""></span>`;
  const espera = m.foto ? ` data-foto="${esc(m.foto)}"` : '';
  return `<span class="av av-${tam}${m.avatar ? ' em' : ''}"${espera} style="--c:var(--av-${m.color})" aria-hidden="true">${esc(m.avatar || (m.nombre[0] ?? '?').toUpperCase())}</span>`;
}

/** Recuadro de un grupo: su icono (un emoji, SPEC 3.19) o la inicial de su nombre. `i`: su puesto en la lista, que da el color. */
export const letraGrupo = (g, i = 0) =>
  `<span class="letra${g.icono ? ' em' : ''}" style="--c:var(--av-${(i % 7) + 1})" aria-hidden="true">${esc(g.icono || (g.nombre.trim()[0] ?? '?').toUpperCase())}</span>`;

/** Clase de color según el signo. El signo (+ o −) va siempre escrito además del color. */
export const cls = (c) => (c > 0 ? 'pos' : c < 0 ? 'neg' : '');

/** "1 gasto", "3 gastos" (en inglés, "1 expense", "3 expenses": las dos palabras pasan por txt). */
export const cuantos = (n, uno, varios) => `${n} ${txt(n === 1 ? uno : varios)}`;

/**
 * Un importe ya formateado ("+1.234,56 €") con los céntimos y el € más pequeños.
 * En inglés el símbolo va delante ("+€1,234.56"): también pequeño, dentro de la parte grande, para que se vea como en español.
 */
export const partido = (texto) => {
  if (!enIngles()) {
    const i = texto.indexOf(',');
    return i < 0 ? esc(texto) : `<span>${esc(texto.slice(0, i))}</span><small>${esc(texto.slice(i))}<i></i></small>`;
  }
  const m = /^([+−-]?)([^\d]*)(\d[\d,]*)(\.\d+)(.*)$/.exec(texto);
  if (!m) return esc(texto);
  const [, signo, simbolo, entero, decimales, resto] = m;
  // Cuatro piezas para que la cifra pueda subir a la cabecera (ui/saldo-arriba.js): signo, símbolo, euros y céntimos.
  return `${signo ? `<span class="pre">${esc(signo)}</span>` : ''}${simbolo ? `<small class="mon">${esc(simbolo)}<i></i></small>` : ''}<span>${esc(entero)}</span><small>${esc(decimales + resto)}<i></i></small>`;
};

/** Lo que ocupa un importe, en veces el tamaño de su letra (la del sistema, en negrita). */
const ANCHOS = [[/[\d€$£¥+−]/, .65], [/[.,'·]/, .24], [/\s/, .2], [/I/, .27], [/[MW]/, .96], [/[a-z]/, .55]];
export const mide = (texto) => [...String(texto)].reduce((a, c) => a + (ANCHOS.find(([es]) => es.test(c))?.[1] ?? .7), 0);
/** Lo mismo con los céntimos y la moneda en pequeño, como los pinta `partido` (--fs-centimos). */
export const midePartido = (texto) => {
  const grande = /[+−-]|\d[\d.,]*(?=[.,]\d+)/g, n = (texto.match(grande) ?? []).join('');
  return mide(n) + (mide(texto) - mide(n)) * .52;
};
/** Para la clase `cabe` (app.css): la cifra baja de tamaño solo si no cabe en su línea. Nunca se corta ni se parte. */
export const conMedida = (n) => `--mide:${n.toFixed(2)}`;

/** Tres cifras en cajitas, una al lado de otra. Si alguna no cabe en la suya («33.423.333,33 IDR»), en filas. `cifras`: [rótulo, valor, clase]. */
export const cajitas = (cifras) => `<div class="kpis${cifras.some(([, v]) => mide(v) > 6.7) ? ' largas' : ''}">${cifras.map(([t, v, c = '']) => `<div class="card kpi"><div class="mut">${t}</div><b class="${c}">${v}</b></div>`).join('')}</div>`;
