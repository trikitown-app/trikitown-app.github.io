// Repartir el ticket por líneas (SPEC 3.30): la fila de «Nuevo gasto» que lo abre y su panel.
// Qué pasa al tocar está en ticket-acciones.js; las cuentas, en domain/ticket-reparto.js.
import * as A from '../../lib/almacen.js?v=0.9.58';
import * as R from '../../domain/ticket-reparto.js?v=0.9.58';
import { formato, aTeclado, conMiles, vacio } from '../../domain/dinero.js?v=0.9.58';
import { largoMaximo } from '../../domain/monedas.js?v=0.9.58';
import { esc, avatar, icono, cuantos, I } from '../../ui/html.js?v=0.9.58';
import { txt, enIngles } from '../../lib/idioma.js?v=0.9.58';

/**
 * @typedef {object} TicketAbierto lo que guarda el formulario de gasto en `F.tk` mientras tiene una foto leída
 * @property {'leyendo'|'nada'|'listo'} estado
 * @property {import('../../domain/ticket-lector.js').Trozo[]} trozos lo que dio el lector, por si cambia la moneda
 * @property {0|2} dec decimales con los que se leyó
 * @property {import('../../domain/ticket-reparto.js').Reparto|null} reparto
 * @property {boolean} abierto el panel está a la vista, en lugar del formulario
 * @property {number} abre línea elegida, con sus caras en la bandeja, o 0
 * @property {number|'total'} edita línea (o el total) con el editor abierto, o 0
 * @property {{ huella: string, texto: string }|null} puesto lo que dejó «Listo» en el gasto
 * @property {boolean} [guardado] recuperado del gasto al editarlo, sin lo que dio el lector
 */

/** Como mucho, caras que se ven juntas en una línea; el resto, «+3». */
const CARAS_JUNTAS = 4;
/** Una línea con más unidades no se ofrece separarla: llenaría el panel. */
const MAX_SEPARAR = 20;

const lineas = (n) => cuantos(n, 'línea', 'líneas');

/** Lo que el reparto por líneas toca del gasto: si cambia, el gasto ya no es lo que se puso. */
export const huella = (F) => JSON.stringify([F.importe, F.aMano, F.fijos, F.participantes, F.moneda]);

/** Cómo queda dicho en el gasto: «3 líneas entre todos, 42,00 €». */
export function resumenComun(r, moneda) {
  const c = R.aIguales(r);
  const pagado = R.pagadoAparte(r);
  const base = !c.length ? txt('Cada línea, de alguien') : R.todoComun(r) ? txt('Todo entre todos') : txt('{length} entre todos, {importe}', { length: lineas(c.length), importe: formato(R.sumaDe(c), moneda) });
  return pagado ? txt('{base} · {importe} ya pagado aparte', { base, importe: formato(pagado, moneda) }) : base;
}

/** La fila bajo el concepto de «Nuevo gasto»: leyendo, sin líneas, o el botón que abre el panel. */
export function filaTicket(F) {
  const t = F.tk;
  if (!t) return '';
  if (t.estado === 'leyendo') return `<p class="cat-pildora auto tk-fila"><span class="tk-gira" aria-hidden="true"></span><span class="g">${txt('Leyendo el ticket…')}</span></p>`;
  if (t.estado === 'nada') return `<p class="mut peq tk-nada">${txt('No se han podido leer las líneas. Apunta el gasto como siempre.')}</p>`;
  const puesto = t.puesto?.huella === huella(F) ? t.puesto.texto : '';
  return `<button class="cat-pildora auto tk-fila" data-a="tk-abre"><span class="cat-ic">${icono(I.ticket)}</span>
    <span class="g">${puesto ? `<b>${txt('Repartido por líneas')}</b><span>${esc(puesto)}</span>` : `<b>${txt('Repartir por líneas')}</b> · ${lineas(t.reparto.lineas.length)}`}</span>
    ${puesto ? `<span class="tk-cambia">${txt('Cambiar')}</span>` : `<span class="flecha">${icono(I.sig)}</span>`}</button>`;
}

/** El panel entero, en lugar del formulario. */
export function hojaTicket(g, t, moneda, foto) {
  const r = t.reparto;
  const fmt = (c) => `${c < 0 ? '−' : ''}${formato(c, moneda)}`;
  /** Para los campos y las caras: la cifra sin el símbolo. */
  const cifra = (c) => fmt(c).split(/\s/)[0];
  const nombre = (id) => esc(A.quien(g, id));
  const cara = (id, tam) => avatar(A.miembro(g, id), tam);
  const chip = (accion, texto, v = '', clase = '') => `<button class="chip t44 ${clase}" data-a="${accion}" data-v="${v}">${texto}</button>`;
  const verFoto = foto ? chip('tk-ver', txt('Ver la foto')) : '';
  const todoBien = R.estadoDe(r) === 'bien';

  /** Por qué hay que mirar una línea, el arreglo a un toque si se sabe y la foto, para comprobarlo antes. */
  const motivo = (l) => {
    const p = t.edita === l.id ? null : l.pegas[0];
    if (!p) return '';
    const bien = chip('tk-bien', txt('Está bien'), l.id);
    const [texto, arreglo] = {
      cuenta: [txt('{uds} × {uni} son {fmt}, no {cent}.', { uds: l.uds, uni: fmt(l.uni), fmt: fmt(R.cuentaDe(l)), cent: fmt(l.cent) }), chip('tk-pon', txt('Poner {fmt}', { fmt: fmt(R.cuentaDe(l)) }), l.id, 'acento on') + verFoto],
      pareja: [txt('Este precio puede ser de otra línea.'), verFoto],
      'sin-nombre': [txt('No se lee el nombre.'), chip('tk-nombre', txt('Escribirlo'), l.id, 'acento on') + verFoto],
      cantidad: [txt('No está claro cuántas unidades son.'), chip('tk-edita', txt('Corregir'), l.id, 'acento on') + verFoto],
    }[p];
    return `<div class="tk-rev"><span>${texto}</span><div class="tk-ac">${arreglo}${bien}</div></div>`;
  };

  const quien = (l) => {
    if (l.fuera) return `<span class="mut-t">${txt('Ya pagado · fuera de las cuentas')}</span>`;
    const n = l.de.length;
    if (!n && l.iva) return `<span class="mut-t">${txt('Según lo de cada uno')}</span>`;
    if (!n) return `<span class="mut-t">${txt('Entre todos, a {fmt}', { fmt: fmt(Math.round(l.cent / r.gente.length)) })}</span>`;
    const caras = l.de.slice(0, n > CARAS_JUNTAS ? CARAS_JUNTAS - 1 : n).map((id) => cara(id, 28)).join('');
    const sobran = n > CARAS_JUNTAS ? `<span class="av tk-sobran">+${n - CARAS_JUNTAS + 1}</span>` : '';
    const solo = l.de[0] === g.yo ? txt('Solo tú') : txt('Solo {nombre}', { nombre: nombre(l.de[0]) });
    return `<span class="tk-caras">${caras}${sobran}</span><span class="corta">${n > 1 ? txt('A {fmt}', { fmt: cadaUno(l.cent / n) }) : solo}</span>`;
  };

  // Con cifras largas («A 87.500,00 IDR») no cabe junto a las caras: sin céntimos ni moneda, que ya va en el precio de al lado.
  const cadaUno = (c) => (largoMaximo(moneda) > 10 ? `${c < 0 ? '−' : ''}${conMiles(String(Math.round(Math.abs(c) / 100)))}` : fmt(Math.round(c)));

  const precio = (l) => {
    const mal = l.pegas.length > 0;
    const bien = R.lineaProbada(r, l);
    const marca = mal ? '' : l.tuya ? `<i class="tk-tic tuyo">${icono(I.editar)}</i>` : bien ? `<i class="tk-tic">${icono(I.hecho)}</i>` : '';
    return `<button class="tk-precio${mal ? ' mal' : ''}" data-a="tk-edita" data-v="${l.id}" aria-expanded="${t.edita === l.id}" aria-label="${txt('Corregir {nombre}, {cent}', { nombre: esc(l.n), cent: fmt(l.cent) })}${mal ? txt(', por revisar') : l.tuya ? txt(', corregido a mano') : bien ? txt(', comprobado') : ''}">${marca}<span>${fmt(l.cent)}</span></button>`;
  };

  // El signo de un descuento no se escribe: el teclado numérico del móvil no tiene el menos.
  const campo = (id, extra, valor, clase = '') => `<input class="inp ${clase}" id="${id}" autocomplete="off" enterkeyhint="done" ${extra} value="${esc(valor)}">`;
  const importe = (c, etiqueta) => campo('tk-c', `inputmode="decimal" maxlength="${Math.max(12, largoMaximo(moneda))}" aria-label="${etiqueta}" placeholder="${vacio('').trim()}"`, c ? conMiles(aTeclado(c)) : '', 'num');
  const larga = largoMaximo(moneda) > 10 ? ' larga' : ''; // monedas de cifras largas: la casilla del importe, más ancha
  const editor = (l) => (t.edita !== l.id ? '' : `<div class="tk-ed${larga}">
    ${campo('tk-u', `inputmode="numeric" maxlength="2" aria-label="${txt('Unidades')}"`, l.uds, 'num')}${campo('tk-n', `maxlength="${R.MAX_NOMBRE}" aria-label="${txt('Nombre de la línea')}"`, l.n)}${importe(l.cent, l.cent < 0 ? txt('Descuento') : txt('Importe'))}
    <div class="tk-ac">${chip('tk-vale', txt('Hecho'), '', 'acento on')}${chip('tk-quita', txt('Quitar línea'), l.id, 'tk-fuera')}</div></div>`);

  const separa = (l) => (l.uds > 1 && l.uds <= MAX_SEPARAR && !l.pegas.length && !l.fuera && t.edita !== l.id ? `<button class="tk-separa" data-a="tk-separa" data-v="${l.id}" aria-label="${txt('Separar {nombre} en {uds} líneas', { nombre: esc(l.n), uds: l.uds })}"><span>${txt('Separar')}</span></button>` : '');
  // Deslizar a la derecha tacha lo ya pagado aparte; en una tachada, la vuelve a meter (18/12/2026).
  const detras = (l) => (l.fuera ? `${icono(I.incluir)}${txt('Incluir otra vez')}` : `${icono(I.pagado)}${txt('Ya pagado')}`);
  const incluir = (l) => (l.fuera ? `<button class="tk-incluir" data-a="tk-fuera" data-v="${l.id}" aria-label="${txt('Incluir otra vez {nombre}', { nombre: esc(l.n) })}">${txt('Incluir')}</button>` : '');
  const linea = (l) => `<div class="tk-ln${t.abre === l.id ? ' abre' : ''}${l.pegas.length ? ' dud' : ''}${l.fuera ? ' fuera' : ''}" data-l="${l.id}">
    <div class="tk-sw"><span class="hint" aria-hidden="true">${detras(l)}</span><div class="tk-fi" data-v="${l.id}"><button class="tk-toca" data-a="tk-toca" data-v="${l.id}" aria-pressed="${t.abre === l.id}"${l.fuera ? ' aria-disabled="true"' : ''}><span class="tk-n corta">${l.uds > 1 ? `<em>${l.uds} ×</em> ` : ''}${esc(l.n)}</span><span class="tk-quien">${quien(l)}</span></button>${separa(l)}${incluir(l)}${precio(l)}</div></div>
    ${editor(l)}${motivo(l)}</div>`;

  // Con líneas ya pagadas aparte, bajo el total: lo ya pagado y lo que queda por repartir.
  const fuera = r.lineas.filter((l) => l.fuera);
  const aparte = !fuera.length ? '' : `<div class="tk-cuenta mut-t"><span>${txt('Ya pagado aparte · {lineas}', { lineas: lineas(fuera.length) })}</span><span>${fmt(-R.sumaDe(fuera))}</span></div>
    <div class="tk-cuenta tk-queda"><span>${txt('A repartir')}</span><span>${r.total === null ? '—' : fmt(R.aRepartir(r))}</span></div>`;
  const total = `<div class="tk-total${fuera.length ? ' con-aparte' : ''}"><span>${txt('Total del ticket')}</span><button class="tk-precio${R.cuadra(r) ? '' : ' mal'}" data-a="tk-edita" data-v="total" aria-expanded="${t.edita === 'total'}" aria-label="${txt('Corregir el total')}">${todoBien ? `<i class="tk-tic">${icono(I.hecho)}</i>` : ''}<span>${r.total === null ? txt('Escribir') : fmt(r.total)}</span></button></div>
    ${t.edita === 'total' ? `<div class="tk-ed tk-ed-total${larga}">${chip('tk-vale', txt('Hecho'), '', 'acento on')}${importe(r.total ?? 0, txt('Total del ticket'))}</div>` : ''}${aparte}`;

  // Dos bloques (SPEC 3.30, 18/12/2026, opción D de prototype/ticket-pantalla/): el ticket se desplaza por dentro
  // y la bandeja de abajo no lo tapa nunca. El ticket va a toda la pantalla y la foto, en el botón redondo de arriba.
  return `<div class="grab"></div><div class="tk${t.edita ? ' edita' : ''}">
    <div class="tk-cab"><button class="tk-bot" data-a="tk-atras" aria-label="${txt('Volver al gasto')}">${icono(I.atras)}</button>
      <div class="g"><h1>${txt('Repartir por líneas')}</h1>${sello(r, fmt)}</div>${foto ? `<button class="tk-bot" data-a="tk-ver" aria-label="${txt('Ver la foto del ticket')}">${icono(I.ticket)}</button>` : '<span class="tk-bot"></span>'}</div>
    <section class="tk-bloque tk-ticket" aria-label="${txt('Ticket')}">
      <div class="tk-scroll">${todoBien ? '' : estado(r, { fmt, chip, verFoto })}
        <div class="tk-lineas">${r.lineas.map(linea).join('')}</div>
        <button class="tk-mas" data-a="tk-anade">${icono(I.mas)}${txt('Añadir línea')}</button>
        ${total}</div></section>
    ${bandeja(r, t, { fmt, cifra, nombre, cara })}</div>`;
}

/** Bajo el título, en pequeño, cómo está el ticket. El detalle y los arreglos, en el aviso del bloque. */
function sello(r, fmt) {
  const d = R.diferencia(r);
  const n = r.lineas.filter((l) => l.pegas.length).length;
  const [color, marca, texto] = {
    'sin-total': ['neg', '!', txt('Falta el total')],
    falta: ['neg', '!', txt('Faltan {d}', { d: fmt(d) })],
    sobra: ['neg', '!', txt('Sobran {fmt}', { fmt: fmt(-d) })],
    iva: ['neg', '!', txt('¿Y el IVA?')],
    marcadas: ['neg', '!', txt('{n} por revisar', { n: cuantos(n, 'línea', 'líneas') })],
    articulos: ['neg', '!', txt('¿Está todo?')],
    suelto: ['neg', '!', txt('Revisa el ticket')],
    tuyo: ['mut', icono(I.editar), txt('Total puesto por ti')],
    bien: ['pos', icono(I.hecho), txt('Ticket comprobado')],
  }[R.estadoDe(r)];
  return `<p class="tk-sello" style="--c:var(--${color})"><span aria-hidden="true">${marca}</span>${texto}</p>`;
}

/** Arriba: el tic, o qué no cuadra y cómo seguir. */
function estado(r, { fmt, chip, verFoto }) {
  const d = R.diferencia(r);
  const marcadas = r.lineas.some((l) => l.pegas.length);
  const ir = chip('tk-ir', txt('Ir a la marcada'), '', 'acento on');
  const suma = fmt(R.sumaDe(r.lineas));
  const unidades = r.lineas.reduce((a, l) => a + (l.cent > 0 ? l.uds : 0), 0);
  // Los arreglos del IVA de un toque (28/12/2026): si con uno sale la cuenta justa, va por delante de lo demás.
  const deMas = R.laQueSobra(r);
  const iva = R.ivaQueFalta(r);
  const aviso = (titulo, texto, botones) => ['neg', '!', titulo, texto, botones];
  const [color, marca, titulo, texto, botones = ''] = {
    'sin-total': () => aviso(txt('No se ve el total'), txt('Si la foto está cortada, pueden faltar líneas.'), chip('tk-edita', txt('Escribir el total'), 'total', 'acento on') + chip('tk-suma', txt('Usar la suma'))),
    falta: () => iva ? aviso(txt('Faltan {d} para el total', { d: fmt(d) }), txt('Es justo el {iva} % de lo leído: puede ser el IVA.', { iva }), chip('tk-iva', txt('Añadir el IVA'), '', 'acento on') + chip('tk-anade', txt('Es otra cosa'), d) + verFoto)
      : aviso(txt('Faltan {d} para el total', { d: fmt(d) }), marcadas ? txt('Empieza por la línea marcada.') : txt('Falta una línea o hay un precio mal leído.'), marcadas ? ir + verFoto : verFoto + chip('tk-anade', txt('Añadir {d}', { d: fmt(d) }), d, 'acento on') + chip('tk-suma', txt('Usar {suma} como total', { suma }))),
    sobra: () => deMas ? aviso(txt('Sobran {fmt}', { fmt: fmt(-d) }), txt('Es justo lo de «{nombre}». Si no es un producto, quítala.', { nombre: esc(deMas.n) }), chip('tk-quita', txt('Quitarla'), deMas.id, 'acento on') + verFoto)
      : aviso(txt('Sobran {fmt}', { fmt: fmt(-d) }), marcadas ? txt('Empieza por la línea marcada.') : txt('Hay un precio mal leído o una línea de más.'), marcadas ? ir + verFoto : verFoto + chip('tk-suma', txt('Usar {suma} como total', { suma }))),
    iva: () => aviso(txt('¿El IVA ya va incluido?'), txt('El total es {total} y el ticket pone {iva} de IVA.', { total: fmt(r.total), iva: fmt(r.dudaIva) }), chip('tk-iva-suma', txt('Sumar {iva}', { iva: fmt(r.dudaIva) }), '', 'acento on') + chip('tk-iva-dentro', txt('Ya va incluido')) + verFoto),
    marcadas: () => aviso(txt('Suma bien, pero mira lo marcado'), txt('Hay algo en esas líneas que no está claro.'), ir + verFoto),
    articulos: () => aviso(txt('¿Está todo?'), txt('El ticket cuenta {articulos} y aquí hay {unidades}.', { articulos: cuantos(r.articulos, 'artículo', 'artículos'), unidades }), verFoto + chip('tk-bien-todo', txt('Está bien'))),
    suelto: () => aviso(txt('Hay algo que no es de ninguna línea'), txt('En la foto se lee «{nombre}».', { nombre: esc(r.suelto) }), verFoto + chip('tk-bien-todo', txt('Está bien'))),
    tuyo: () => ['mut', icono(I.editar), txt('Total puesto por ti'), txt('Es la suma de las líneas, {total}. No se ha comparado con el ticket.', { total: fmt(r.total) })],
    bien: () => ['pos', icono(I.hecho), txt('Ticket comprobado'), txt('{x}{x2} {total}, igual que el total.', { x: r.tocado ? 'Con tus cambios, ' : '', x2: r.lineas.length === 1 ? `${r.tocado ? 'la' : 'La'} línea suma` : `${r.tocado ? 'las' : 'Las'} ${r.lineas.length} líneas suman`, total: fmt(r.total) })],
  }[R.estadoDe(r)]();
  return `<div class="tk-estado" style="--c:var(--${color})" role="status"><span class="tk-s">${marca}</span><div><b>${titulo}</b><span class="peq">${texto}</span></div>${botones ? `<div class="tk-ac">${botones}</div>` : ''}</div>`;
}

/**
 * La bandeja, abajo y siempre a la vista. Sin línea elegida: lo de cada persona, lo que sigue entre todos y «Listo».
 * Con una elegida: de quién es, con lo que lleva cada uno bajo su cara, y «Hecho» para soltarla. Sin «Anterior» ni
 * «Siguiente» (18/12/2026): se toca la línea que se quiera.
 */
function bandeja(r, t, { fmt, cifra, nombre, cara }) {
  const l = t.abre ? R.lineaDe(r, t.abre) : null;
  const suyo = R.cadaUno(r);
  if (l) {
    const c = R.aIguales(r);
    // En inglés, «All»: «Everyone» no cabe bajo el círculo y saldría cortado.
    const elige = (v, dibujo, texto, on, cuanto, neg = false) => `<button class="tk-cara${on ? ' on' : ''}" data-a="tk-cara" data-v="${l.id}:${v}" aria-pressed="${on}">${dibujo}<span class="corta">${texto}</span><span class="tk-lleva corta${neg ? ' neg' : ''}">${cuanto}</span></button>`;
    return `<section class="tk-bloque tk-bandeja eligiendo" aria-label="${txt('De quién es {nombre}', { nombre: esc(l.n) })}">
      <div class="tk-btit"><div class="g"><b class="corta">${txt('¿De quién es {x}{nombre}?', { x: l.uds > 1 ? `${l.uds} × ` : '', nombre: esc(l.n) })}</b><span>${txt('Elige a varios, o toca otra línea')}</span></div><span class="tk-cuanto">${fmt(l.cent)}</span><button class="tk-hecho" data-a="tk-paso" data-v="0">${txt('Hecho')}</button></div>
      <div class="tk-elige" role="group" aria-label="${txt('De quién es {nombre}', { nombre: esc(l.n) })}">${elige('todos', `<span class="av tk-todos">${icono(I.gente)}</span>`, enIngles() ? 'All' : txt('Todos'), !l.de.length, cifra(R.sumaDe(c)))}${r.gente.map((id) => elige(id, cara(id, 36), nombre(id), l.de.includes(id), cifra(suyo[id]), suyo[id] < 0)).join('')}</div></section>`;
  }
  return pie(r, { fmt, nombre, cara, suyo });
}

/** La bandeja sin línea elegida: lo que sigue entre todos, lo de cada persona y «Listo». */
function pie(r, { fmt, nombre, cara, suyo }) {
  const c = R.aIguales(r);
  const menos = R.enNegativo(r);
  const d = R.diferencia(r);
  const pagado = R.pagadoAparte(r);
  // El aviso de arriba puede no estar a la vista: lo que falla se dice también aquí.
  const falla = R.cuadra(r) ? '' : `<span class="neg">${r.total === null ? txt('Falta el total') : d > 0 ? txt('Faltan {d}', { d: fmt(d) }) : txt('Sobran {fmt}', { fmt: fmt(-d) })}</span>`;
  const marcador = menos ? `<span class="neg">${txt('El descuento deja a {menos} en negativo', { menos: nombre(menos) })}</span>`
    : `<span>${c.length ? `${txt('Entre todos')} <b>${fmt(R.sumaDe(c))}</b>` : txt('Nada entre todos')}</span>${falla || `<span class="mut-t">${pagado ? txt('{importe} ya pagado', { importe: fmt(pagado) }) : R.comunes(r).length === r.lineas.length ? txt('Toca lo que no sea de todos') : lineas(c.length)}</span>`}`;
  // El total va en gris dentro de «Listo» (18/12/2026, opción 4 de prototype/ticket-total/): lo que queda por repartir,
  // que es el del ticket si no hay nada ya pagado aparte.
  const queda = R.aRepartir(r);
  const boton = !R.cuadra(r) ? [txt('Revisa antes los importes'), ' aria-disabled="true"'] : menos ? [txt('Revisa antes el descuento'), ' aria-disabled="true"']
    : [`${txt('Listo')}<span class="tk-tot"> · ${txt('total {importe}', { importe: fmt(queda) })}</span>`, ` aria-label="${txt('Listo, total {importe}', { importe: fmt(queda) })}"`];
  // Lo de cada uno, en una sola fila de pastillas pequeñas que se desliza de lado.
  return `<section class="tk-bloque tk-bandeja" aria-label="${txt('Lo que paga cada uno')}">
    <div class="tk-marcador">${marcador}</div>
    <div class="tk-gente">${r.gente.map((id) => `<div class="tk-per">${cara(id, 24)}<span class="corta">${nombre(id)}</span><b${suyo[id] < 0 ? ' class="neg"' : ''}>${fmt(suyo[id])}</b></div>`).join('')}</div>
    <button class="btn pri alto" data-a="tk-listo"${boton[1]}>${boton[0]}</button></section>`;
}
