// Paneles de gasto: nuevo y editar, detalle y eliminar.
import * as A from '../../lib/almacen.js?v=0.9.58';
import { CATS, catInfo, categoriaPorReglas } from '../../lib/categorias.js?v=0.9.58';
import { MAX_PROPIAS, LARGO_PROPIA, propiasParaElegir } from '../../domain/propias.js?v=0.9.58';
import { diaLargo } from '../../lib/fechas.js?v=0.9.58';
import { partes, partesDe, cuadre } from '../../domain/saldos.js?v=0.9.58';
import { formato, aCentimos, conMiles, monedaActiva, vacio } from '../../domain/dinero.js?v=0.9.58';
import { importeEscrito } from '../../domain/importe.js?v=0.9.58';
import { simbolo, convierte, textoCambio, buscaMonedas, nombreMoneda, banderaMoneda, monedaDePais, largoMaximo } from '../../domain/monedas.js?v=0.9.58';
import { esc, avatar, icono, I, mide, conMedida } from '../../ui/html.js?v=0.9.58';
import { filasMoneda, selectorMonedas } from '../../ui/monedas.js?v=0.9.58';
import { filaTicket } from './ticket.js?v=0.9.58';
import { hayCamara, hayLector } from '../../lib/plataforma.js?v=0.9.58';
import { bloqueRepite, avisoPendiente } from './fijos.js?v=0.9.58';
import { entreDe } from './lista.js?v=0.9.58';
import { chipFecha, menuFecha } from './fecha.js?v=0.9.58';
import { filaCiudad } from './ciudad.js?v=0.9.58';
import { txt, enIngles } from '../../lib/idioma.js?v=0.9.58';

/**
 * @typedef {{ id: string|null, importe: string, concepto: string, pagador: string, participantes: string[], categoria: string, cat: boolean, aMano: boolean, fijos: Record<string, string>, ticket?: string|null, ticketUrl?: string|null, subiendo?: boolean, nueva?: { id: string, n: string, c: number }|null, escribe?: boolean }} Formulario
 * `importe` es el texto escrito ("12,5"); se pasa a céntimos al guardar.
 * `cat`: las categorías están desplegadas bajo el concepto (SPEC 3.3).
 * `nueva`: la categoría propia escrita en este panel, que se añade al grupo al guardar. `escribe`: el campo para escribirla está abierto.
 * `aMano`: se ven las casillas de importes a mano (SPEC 3.3); `fijos`: lo escrito en ellas, por persona ("25" o "12,50").
 * `ticket`: la foto del ticket (ruta o foto local); `ticketUrl`: cómo se enseña; `subiendo`: aún se está preparando o subiendo.
 * `tk`: la foto leída para repartir por líneas (SPEC 3.30, ver ticket.js); sin ella, nada.
 * Otra moneda (SPEC 3.26): `moneda` (null = la del grupo), `cambio` (unidades de la del grupo por una de la otra),
 * `fechaCambio` (la del BCE, o 'mano' si se escribió), `menuMon` (el menú corto abierto), `monedas` (la lista completa abierta),
 * `qMon` (lo buscado), `editaCambio`, `trayendo`. Mientras se apunta, todo el panel va en la moneda del gasto; al guardar se pasa a la del grupo.
 * El día y la ciudad (SPEC 3.3 y 3.35): `fecha`, `fechaIni`, `menuFecha` y `ciudad`, explicados en fecha.js.
 */

/** La moneda en la que se escribe el gasto: la elegida o la del grupo. */
export const monedaPanel = (F) => F.moneda ?? monedaActiva();
/** Lo escrito, en céntimos de la moneda del gasto. */
const totalPanel = (F) => aCentimos(F.importe);
/** Un importe del panel con el símbolo de la moneda del gasto. */
const fmt = (F, c) => formato(c, monedaPanel(F));

/** El importe del gasto en la moneda del grupo, en céntimos: lo escrito, o lo escrito pasado al cambio. */
export function importeDe(F) {
  const c = aCentimos(F.importe);
  return F.moneda ? convierte(c, F.cambio) : c;
}

const CASILLA = /^\d{1,12}(,\d{0,2})?$/;
/** Lo escrito a mano, en céntimos. Solo cuenta lo que es una cifra válida de alguien del reparto. */
export function fijosDe(F) {
  /** @type {Record<string, number>} */
  const f = {};
  if (!F.aMano || F.participantes.length < 2) return f;
  for (const id of F.participantes) {
    const t = importeEscrito(F.fijos[id]);
    if (CASILLA.test(t)) f[id] = aCentimos(t);
  }
  return f;
}

/** La primera persona con algo escrito en su casilla que no es un importe («12,345»), o null: no se puede guardar como si no pusiera nada. */
export const casillaRara = (F) => (!F.aMano || F.participantes.length < 2 ? null
  : F.participantes.find((id) => String(F.fijos[id] ?? '').trim() && !CASILLA.test(importeEscrito(F.fijos[id]))) ?? null);

/** ¿Hay algún importe escrito a mano? */
const aMedida = (F) => Object.keys(fijosDe(F)).length > 0;

/** Cómo queda el reparto con lo escrito a mano: lo que queda, entre cuántos y si hay error. */
export const cuadreDe = (F) => cuadre(totalPanel(F), F.participantes, fijosDe(F));

/**
 * La línea bajo las casillas: "Quedan 75,00 € entre 3 · 25,00 € cada uno", o el error en rojo.
 * @returns {{ texto: string, mal: boolean }}
 */
export function textoCuadre(g, F) {
  const c = cuadreDe(F);
  if (c.error === 'pasa') return { texto: txt('Te pasas {F} del total', { F: fmt(F, c.diferencia) }), mal: true };
  if (c.error === 'cuadra') return { texto: txt('Faltan {F} por repartir', { F: fmt(F, c.diferencia) }), mal: true };
  if (!Object.keys(c.fijos).length) return { texto: txt('Escribe solo lo de quien no paga a partes iguales. El resto se reparte entre los demás.'), mal: false };
  if (!c.libres.length) return { texto: txt('Cuadra con el total'), mal: false };
  if (c.libres.length === 1) return { texto: txt('Quedan {F} para {g}', { F: fmt(F, c.resto), g: A.quien(g, c.libres[0]) }), mal: false };
  const exacto = c.resto % c.libres.length === 0; // si no, unos llevan un céntimo más: se redondea y se dice "≈"
  return { texto: txt('Quedan {F} entre {length} · {x}{F2} cada uno', { F: fmt(F, c.resto), length: c.libres.length, x: exacto ? '' : '≈ ', F2: fmt(F, Math.round(c.resto / c.libres.length)) }), mal: false };
}

/** La casilla de los importes a mano: con monedas de cifras largas, más ancha (SPEC 3.3). */
const casillaLarga = (F) => largoMaximo(monedaPanel(F)) > 10;
/** Lo que toca ahora a cada persona, para el gris de las casillas ("auto · 12,50 €"). */
export function autoDe(g, F) {
  const importe = totalPanel(F);
  const c = cuadreDe(F);
  const p = partes(importe, F.participantes, g.miembros.map((m) => m.id), c.error ? null : c.fijos);
  return (id) => {
    if (c.error || !importe) return 'auto';
    const cifra = fmt(F, p[id] ?? 0), entero = txt('auto · {F}', { F: cifra });
    return mide(entero) > (casillaLarga(F) ? 9.7 : 8.8) ? cifra : entero; // antes de cortar la cifra, se quita «auto»
  };
}

/** Línea bajo el importe: cuánto toca a cada uno. */
export function repartoTexto(F) {
  const n = F.participantes.length;
  if (!n) return txt('Elige al menos una persona');
  if (aMedida(F)) return txt('Reparto a medida');
  // Si no sale exacto, unos llevan un céntimo más: se redondea y se dice "≈", como en el cuadre.
  const importe = totalPanel(F);
  return txt('{x}{F} por persona', { x: importe % n ? '≈ ' : '', F: fmt(F, Math.round(importe / n)) });
}

/** Lo que toca a cada persona en la lista del reparto: "9,10 €", "—" sin importe o con el cuadre mal, o "no participa". */
export function partesTexto(g, F) {
  const importe = totalPanel(F);
  const c = cuadreDe(F);
  const p = importe && F.participantes.length && !c.error ? partes(importe, F.participantes, g.miembros.map((m) => m.id), c.fijos) : {};
  return (id) => (!F.participantes.includes(id) ? txt('no participa') : id in p ? fmt(F, p[id]) : '—');
}

/** Las categorías propias del grupo para elegir, con la recién escrita en este panel. */
export const propiasDe = (g, F) => propiasParaElegir([...(g.categorias ?? []), ...(F.nueva ? [F.nueva] : [])]);

/** La categoría que se ve en la píldora: la elegida o, en automática, la que sale del concepto. */
export function categoriaVista(g, F) {
  if (F.categoria !== 'ia') return { c: catInfo(g, F.categoria, F.nueva), ia: false };
  return { c: F.concepto.trim() ? CATS[categoriaPorReglas(F.concepto)] : null, ia: true };
}

/** La píldora de categoría bajo el concepto (SPEC 3.3): dice cuál será y si es automática. Al tocarla, despliega las opciones. */
export function botonCategoria(g, F) {
  const { c, ia } = categoriaVista(g, F);
  const texto = ia ? `<b>${txt('Categoría automática')}</b>${c ? ` · ${esc(c.n)}` : ''}` : `${txt('Categoría:')} <b>${esc(c.n)}</b>`;
  const etiqueta = ia ? txt('Categoría automática{x}', { x: c ? `: ${c.n}` : '' }) : txt('Categoría: {n}', { n: c.n });
  return `<button class="cat-pildora${F.cat ? ' on' : ''}${ia ? ' auto' : ''}" id="f-cat" data-a="fcatabre" aria-expanded="${F.cat}" aria-label="${esc(etiqueta)}" data-cat="${c ? esc(c.n) : ''}" style="--c:var(${c ? c.c : '--acc'})">
    <span class="cat-ic">${icono(c ? c.d : I.chispa)}</span><span class="g">${texto}</span><span class="flecha">${icono(I.abajo)}</span></button>`;
}

/** Las opciones desplegadas: automática, las de siempre, las propias y "Escribir otra…" (o su campo). */
function opcionesCategoria(g, F, chip) {
  const propias = propiasDe(g, F);
  const lleno = propias.length >= MAX_PROPIAS;
  const fijas = Object.entries(CATS).map(([id, c]) => chip('fcat', id, F.categoria === id, esc(c.n))).join('');
  const suyas = propias.map((p) => chip('fcat', p.id, F.categoria === p.id, `${icono(I.etiqueta)}${esc(p.n)}`, 'propia')).join('');
  const escribir = F.escribe
    ? `<div class="cat-nueva"><input class="inp" id="f-cat-nueva" aria-label="${txt('Categoría nueva')}" placeholder="${txt('Por ejemplo, gasolina')}" maxlength="${LARGO_PROPIA}" enterkeyhint="done" autocomplete="off"><button class="btn pri" data-a="fcat-anade">${txt('Añadir')}</button></div>`
    : `<button class="chip borde" data-a="fcat-escribe"${lleno ? ' disabled' : ''}>${icono(I.editar)}${txt('Escribir otra…')}</button>`;
  return `<div class="wrap cat-opciones">${chip('fcat', 'ia', F.categoria === 'ia', txt('{chispa}Automática', { chispa: icono(I.chispa) }), 'acento')}${fijas}${suyas}${F.escribe ? '' : escribir}</div>
    ${F.escribe ? escribir : ''}${lleno && !F.escribe ? `<p class="mut peq">${txt('El grupo ya tiene {MAX_PROPIAS} categorías propias: elige una de ellas.', { MAX_PROPIAS })}</p>` : ''}`;
}

/**
 * El botón de la foto del ticket, a la derecha del de categoría (SPEC 3.3). Sin foto, una cámara que abre
 * el selector del móvil (cámara o fototeca); con ella, la miniatura, que se abre en grande, y una X para quitarla.
 * En la app de iPhone, que lee el ticket, la cámara va en morado, algo más ancha y con la chispa de «lo hace la app»
 * (opción «Chispa» de prototype/boton-ticket/, 17/12/2026), y abre nuestra cámara, con las marcas (camara.js).
 */
export function botonFoto(F) {
  if (F.ticket || F.subiendo) {
    const img = F.ticketUrl ? `<img src="${esc(F.ticketUrl)}" alt="">` : '';
    return `<div class="foto-btn con${F.subiendo ? ' subiendo' : ''}" id="f-ticket">
      <button class="foto-ver" data-a="fticket-ver" aria-label="${F.subiendo ? txt('Subiendo la foto del ticket') : txt('Ver la foto del ticket')}">${img}</button>
      ${F.subiendo ? '' : `<button class="foto-x" data-a="fticket-quita" aria-label="${txt('Quitar la foto del ticket')}">${icono(I.quitar)}</button>`}</div>`;
  }
  const lee = hayLector();
  if (hayCamara()) {
    return `<button type="button" class="foto-btn foto-pon" id="f-ticket" data-a="fticket-camara" style="--c:var(--acc)" aria-label="${txt('Hacer foto al ticket para repartirlo por líneas')}"><span>${icono(I.camara)}${txt('Ticket')}</span></button>`;
  }
  return `<label class="foto-btn foto-pon" id="f-ticket" style="--c:var(${lee ? '--acc' : '--mut'})" aria-label="${lee ? txt('Hacer foto al ticket para repartirlo por líneas') : txt('Añadir la foto del ticket')}"><span>${icono(I.camara)}${txt('Ticket')}</span>
    <input type="file" accept="image/*" id="f-ticket-in" class="oculto"></label>`;
}

/** Título del reparto: "entre todos", "entre 5 de 6" o, sin nadie marcado, que se elija (SPEC 3.3). */
export const tituloReparto = (g, F) => (F.participantes.length ? (entreTodos(g, F) ? txt('Se reparte entre todos') : txt('Se reparte entre {n} de {total}', { n: F.participantes.length, total: g.miembros.length })) : txt('Elige entre quién se reparte'));

/** El importe como un campo: "0,00 €" en gris mientras está vacío; al teclear, el número lo sustituye. El cursor solo se ve escribiendo. */
export function importeHtml(s, moneda = monedaActiva()) {
  const sim = esc(simbolo(moneda));
  if (enIngles()) return s ? `${sim}${esc(conMiles(s))}<span class="cursor" aria-hidden="true"></span>` : `<span class="cursor" aria-hidden="true"></span><span class="vacio">${vacio(sim)}</span>`;
  return s ? `${esc(conMiles(s))}<span class="cursor" aria-hidden="true"></span> ${sim}` : `<span class="cursor" aria-hidden="true"></span><span class="vacio">${vacio(sim)}</span>`;
}

/** Lo que ocupa el importe escrito, para que baje de tamaño si no cabe. */
export const mideImporte = (s, moneda) => mide(importeHtml(s, moneda).replace(/<[^>]*>/g, ''));

/** El botón de la moneda, bajo el importe: bandera y código (SPEC 3.26). */
export function chipMoneda(F) {
  const m = monedaPanel(F);
  return `<button type="button" class="chip-mon${F.moneda ? ' on' : ''}" data-a="fmoneda" aria-haspopup="menu" aria-expanded="${!!F.menuMon}" aria-label="${txt('Moneda del gasto: {nombre}', { nombre: esc(nombreMoneda(m)) })}"><span class="bandera" aria-hidden="true">${banderaMoneda(m)}</span>${m}${icono(I.abajo)}</button>`;
}

/** Las monedas que se ven en un toque: la del grupo, las de los destinos del viaje y las últimas usadas en él; la elegida, siempre (SPEC 3.26 y 3.37). */
export function monedasCortas(g, usadas, actual) {
  const l = [...new Set([monedaActiva(), ...A.destinosDe(g).map(monedaDePais), ...(usadas ?? [])].filter(Boolean))].slice(0, 4);
  if (actual && !l.includes(actual)) l.splice(Math.min(l.length, 3), 1, actual);
  return l;
}

/** El menú corto que se despliega desde el botón de la moneda, con «Todas las monedas…» al final. */
export function menuMoneda(g, F, usadas) {
  if (!F.menuMon) return '';
  const actual = monedaPanel(F);
  const filas = monedasCortas(g, usadas, actual).map((m) => `<button type="button" class="mm-fila" role="menuitemradio" aria-checked="${m === actual}" data-a="fmoneda-es" data-v="${m}">
    <span class="mm-marca" aria-hidden="true">${m === actual ? icono(I.hecho) : ''}</span><span class="bandera" aria-hidden="true">${banderaMoneda(m)}</span><span class="g">${esc(nombreMoneda(m))}</span><span class="mut peq">${m}</span></button>`).join('');
  return `<div class="menu-mon" id="f-menu-mon" role="menu" aria-label="${txt('Moneda del gasto')}">${filas}
    <button type="button" class="mm-fila mm-todas" role="menuitem" data-a="fmoneda-todas"><span class="mm-marca" aria-hidden="true">${icono(I.buscar)}</span><span class="g">${txt('Todas las monedas…')}</span></button></div>`;
}

/** Lo que sale con el cambio que se está escribiendo, para ver al momento si es el que se quería. */
export const daCambio = (F) => (F.cambio > 0 && totalPanel(F) ? `= ${formato(importeDe(F))}` : '');

/** Bajo el importe, con otra moneda: lo que es en la del grupo y el cambio, o el campo para escribirlo. */
export function lineaCambio(F) {
  if (!F.moneda) return '';
  const de = esc(simbolo(F.moneda));
  const a = esc(simbolo(monedaActiva()));
  if (F.trayendo) return `<p class="peq mut cambio-linea" id="f-cambio">${txt('Trayendo el cambio del BCE…')}</p>`;
  if (F.editaCambio || !(F.cambio > 0)) {
    return `<div class="cambio-linea fila" id="f-cambio"><span class="peq mut">1 ${de} =</span>
      <input class="inp cambio-in" id="f-cambio-in" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="${txt('Cambio: cuántos {a} vale 1', { a })} ${de}" placeholder="${txt('Escribe el cambio')}" value="${F.cambio > 0 ? esc(textoCambio(F.cambio)) : ''}"><span class="peq mut">${a}</span><span class="peq mut cambio-da" id="f-cambio-da" aria-live="polite">${daCambio(F)}</span></div>`;
  }
  const fuente = F.fechaCambio === 'mano' ? txt('escrito a mano') : `BCE ${F.fechaCambio ? F.fechaCambio.slice(8, 10) + '/' + F.fechaCambio.slice(5, 7) : ''}`;
  return `<button class="enlace peq cambio-linea" id="f-cambio" data-a="fcambio">= ${formato(importeDe(F))} · 1 ${de} = ${esc(textoCambio(F.cambio))} ${a} · ${fuente}</button>`;
}

/** Las monedas de la lista completa: la del grupo y las ya usadas en el grupo primero, luego el resto; filtradas por lo buscado (SPEC 3.26). */
export function filasMonedas(g, F) {
  const delGrupo = monedaActiva();
  const usadas = [...new Set((g.gastos ?? []).map((x) => x.original?.moneda).filter(Boolean))];
  const encontradas = buscaMonedas(F.buscaMon ? F.qMon : '');
  const orden = [...new Set([delGrupo, ...usadas, ...encontradas])].filter((m) => encontradas.includes(m));
  return filasMoneda(orden, monedaPanel(F), 'fmoneda-es');
}

/** La lista completa, abierta desde «Todas las monedas…». */
export const listaMonedas = (g, F) => (F.monedas ? selectorMonedas({ id: 'f-monedas', prefijo: 'f', filas: filasMonedas(g, F), busca: !!F.buscaMon, q: F.qMon ?? '' }) : '');

/** ¿Se reparte entre todos? Entonces el chip "Todos" va marcado y ninguna persona (SPEC 3.3). */
export const entreTodos = (g, F) => F.participantes.length === g.miembros.length;

/** El botón de importes a mano y, con ellos abiertos, la línea de lo que queda (SPEC 3.3). */
function botonAMano(g, F) {
  if (F.participantes.length < 2) return '';
  const boton = `<button class="enlace" data-a="fmano" aria-pressed="${F.aMano}">${icono(F.aMano ? I.quitar : I.editar)}${F.aMano ? txt('Quitar importes a mano') : txt('Poner importes a mano')}</button>`;
  if (!F.aMano) return boton;
  const c = textoCuadre(g, F);
  return `<p class="peq ${c.mal ? 'neg' : 'mut'}" id="f-cuadre" aria-live="polite">${esc(c.texto)}</p>${boton}`;
}

/** Una persona de la lista del reparto: casilla y lo que le toca; con importes a mano, su casilla para escribirlo. */
function filaReparto(g, F, m, parte, auto) {
  const dentro = F.participantes.includes(m.id);
  const nombre = esc(A.quien(g, m.id));
  const marca = `<span class="chk${dentro ? ' on' : ''}" aria-hidden="true">${dentro ? icono(I.hecho) : ''}</span>`;
  if (F.aMano && dentro && F.participantes.length > 1) {
    return `<div class="row">${avatar(m, 28)}<span class="g t">${nombre}</span>
      <input class="inp" data-fijo="${m.id}" inputmode="decimal" autocomplete="off" maxlength="${largoMaximo(monedaPanel(F))}" enterkeyhint="done" aria-label="${txt('Importe de {nombre} en {nombre2}', { nombre, nombre2: esc(nombreMoneda(monedaPanel(F))) })}" placeholder="${auto(m.id)}" value="${esc(F.fijos[m.id] ?? '')}">
      <button class="chk-btn" data-a="fparte" data-v="${m.id}" aria-pressed="true" aria-label="${txt('{nombre} participa', { nombre })}">${marca}</button></div>`;
  }
  return `<button class="row" data-a="fparte" data-v="${m.id}" aria-pressed="${dentro}">${avatar(m, 28)}<span class="g t">${nombre}</span>
    <span class="imp${dentro ? '' : ' fuera'}" data-parte="${m.id}">${parte(m.id)}</span>${marca}</button>`;
}

/** La cifra del importe baja de tamaño por escalones para que uno largo quepa entero: 0, 1 o 2 (`data-largo`, app.css). */
export const largoImporte = (s) => (s.length > 8 ? 2 : s.length > 6 ? 1 : 0);

/** Quién paga, con caras: de seis en seis, y la elegida con su marca. */
const caraPaga = (g, F, m) => {
  const on = F.pagador === m.id;
  return `<button class="cara${on ? ' on' : ''}" data-a="fpaga" data-v="${m.id}" aria-pressed="${on}"><span class="cara-av">${avatar(m, 46)}${on ? `<i>${icono(I.hecho)}</i>` : ''}</span><span class="cara-n">${esc(A.quien(g, m.id))}</span></button>`;
};

/**
 * Nuevo gasto y Editar gasto: casi a pantalla completa, con Cancelar y Guardar fijos arriba (SPEC 3.3, 22/12/2026).
 * @param {Formulario} F @param {string[]} [usadas] las monedas usadas hace poco en el grupo, en este dispositivo
 */
export function hojaGasto(g, F, usadas = []) {
  const chip = (accion, v, on, texto, extra = '') => `<button class="chip ${extra} ${on ? 'on' : ''}" data-a="${accion}" data-v="${v}" aria-pressed="${on}">${texto}</button>`;
  const parte = partesTexto(g, F);
  const auto = autoDe(g, F);
  const reparto = g.miembros.map((m) => filaReparto(g, F, m, parte, auto)).join('');
  const pendiente = F.pendiente ? g.repetidos?.find((r) => r.id === F.pendiente.regla) : null;
  // El importe se escribe en un campo invisible encima de la cifra: así sale el teclado numérico del móvil y se ve con el punto de los miles.
  return `<div class="grab"></div><div class="gasto">
    <div class="gasto-barra"><button data-a="cerrar">${txt('Cancelar')}</button><h1>${F.id ? txt('Editar gasto') : txt('Nuevo gasto')}</h1><button class="si" data-a="guardar">${txt('Guardar')}</button></div>
    ${pendiente ? avisoPendiente(pendiente, F.pendiente.fecha) : ''}
    <div class="importe-caja"><label class="importe">
      <span class="big cabe" id="f-importe" data-largo="${largoImporte(F.importe)}" style="${conMedida(mideImporte(F.importe, monedaPanel(F)))}" aria-hidden="true">${importeHtml(F.importe, monedaPanel(F))}</span><span class="mut" id="f-reparto">${repartoTexto(F)}</span><span class="mut toca" aria-hidden="true">${txt('Toca para poner el importe')}</span>
      <input id="f-importe-in" inputmode="decimal" autocomplete="off" enterkeyhint="next" aria-label="${txt('Importe en {nombre}', { nombre: esc(nombreMoneda(monedaPanel(F))) })}" value="${esc(F.importe)}"></label><div class="chips-importe">${chipMoneda(F)}${chipFecha(F)}</div>${menuMoneda(g, F, usadas)}${menuFecha(g, F)}</div>
    ${lineaCambio(F)}${listaMonedas(g, F)}
    <div class="col"><div class="concepto"><input class="inp" id="f-concepto" aria-label="${txt('Concepto')}" placeholder="${txt('¿En qué? Ej.: cena')}" maxlength="80" enterkeyhint="done" value="${esc(F.concepto)}">${botonFoto(F)}</div><div id="f-lineas" aria-live="polite">${filaTicket(F)}</div>${botonCategoria(g, F)}${F.cat ? opcionesCategoria(g, F, chip) : ''}</div>
    ${A.esCasa(g) && !F.id && !F.pendiente ? bloqueRepite(F.rep ?? null) : ''}
    <div class="col"><div class="sec">${txt('Pagado por')}</div><div class="caras">${g.miembros.map((m) => caraPaga(g, F, m)).join('')}</div></div>
    <div class="col"><div class="cab-reparto"><div class="sec">${tituloReparto(g, F)}</div><button class="enlace" data-a="fparte" data-v="todos">${entreTodos(g, F) ? txt('Quitar todos') : txt('Marcar todos')}</button></div>
      <div class="reparto${F.aMano ? ` a-mano${casillaLarga(F) ? ' larga' : ''}` : ''}">${reparto}</div>${botonAMano(g, F)}</div>
    ${F.id && g.miembros.length > 1 ? `<p class="mut peq centro">${txt('Al guardar, el gasto queda en revisión hasta que otra persona lo apruebe en Actividad.')}</p>` : ''}</div>`;
}

/** La línea de un gasto en revisión: quién lo editó (SPEC 3.6) o, en las peticiones antiguas, el motivo. */
function enRevision(g, x) {
  const r = x.revision;
  if (r.tipo === 'edicion') return r.autor === g.yo ? txt('En revisión: lo editaste.') : txt('En revisión: lo editó {nombre}.', { nombre: esc(A.miembro(g, r.autor).nombre) });
  return txt('En revisión{x}', { x: r.mensaje ? `: «${esc(r.mensaje)}»` : '.' });
}

export function hojaDetalle(g, k, x) {
  const c = catInfo(g, A.catDe(x));
  const p = partesDe(x, k.orden);
  return `<div class="grab"></div>
    <div class="fila"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span><div class="g"><h1>${esc(x.concepto)}</h1><div class="mut">${diaLargo(x.fecha)} · ${esc(c.n)}${x.categoria === 'ia' ? ` ${txt('· automática')}` : ` ${txt('· elegida a mano')}`}</div></div></div>
    <div class="big centro cabe" style="${conMedida(mide(formato(x.importe)))}">${formato(x.importe)}</div>
    ${x.original ? `<p class="mut peq centro">${txt('Pagado en otra moneda: {importe} · cambio {nombre}', { importe: formato(x.original.importe, x.original.moneda), nombre: esc(textoCambio(x.original.cambio)) })}${x.original.fecha ? txt(' (BCE {join})', { join: x.original.fecha.split('-').reverse().join('/') }) : txt(' (escrito a mano)')}</p>` : ''}
    ${x.ticket ? `<button class="ticket-mini" data-a="ver-ticket" data-v="${x.id}" aria-label="${txt('Ver la foto del ticket')}"><span class="mut peq">${txt('Cargando la foto…')}</span></button>` : ''}
    <div class="card"><div class="row entre"><span class="mut peq">${txt('Pagó')}</span><b>${esc(A.quien(g, x.pagador))}</b></div>
      ${filaCiudad(g, k, x)}
      ${x.fijos ? `<div class="row entre"><span class="mut peq">${txt('Reparto')}</span><span class="peq">${txt('a medida · el resto, a partes iguales')}</span></div>` : ''}
      ${Object.entries(p).map(([id, c2]) => `<div class="row">${avatar(A.miembro(g, id), 28)}<span class="g">${esc(A.quien(g, id))}${x.fijos && id in x.fijos ? ` <span class="mut peq">${txt('· a mano')}</span>` : ''}</span><b>${formato(c2)}</b></div>`).join('')}</div>
    ${x.revision ? `<p class="mut peq">${txt('{g} Se revisa en Actividad.', { g: enRevision(g, x) })}</p>` : ''}
    <div class="botones"><button class="btn pri peq" data-a="editar" data-v="${x.id}">${txt('Editar')}</button>
      <button class="btn peq aviso" data-a="eliminar" data-v="${x.id}">${txt('Eliminar')}</button></div>`;
}

/** El gasto en una fila, para los paneles que preguntan por él. */
const tarjetaGasto = (g, x) => {
  const c = catInfo(g, A.catDe(x));
  return `<div class="card"><div class="row"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span>
    <span class="g"><span class="t">${esc(x.concepto)}</span><span class="mut">${x.pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, x.pagador).nombre) })} · ${entreDe(x)}</span></span>
    <b>${formato(x.importe)}</b></div></div>`;
};

/** Segunda comprobación antes de eliminar un gasto. */
export function hojaEliminar(g, x) {
  return `<div class="grab"></div><h1>${txt('¿Eliminar este gasto?')}</h1>
    ${tarjetaGasto(g, x)}
    <p class="mut peq">${txt('Los saldos se recalculan. Queda anotado en Actividad y se puede restaurar.')}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn peligro" data-a="eliminar-si" data-v="${x.id}">${txt('Eliminar')}</button></div>`;
}
