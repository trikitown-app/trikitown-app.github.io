// Repartir el ticket por líneas (SPEC 3.30): la fila de «Nuevo gasto» que lo abre y su panel.
// Qué pasa al tocar está en ticket-acciones.js; las cuentas, en domain/ticket-reparto.js.
import * as A from '../../lib/almacen.js?v=0.9.14';
import * as R from '../../domain/ticket-reparto.js?v=0.9.14';
import { formato, aTeclado, conMiles } from '../../domain/dinero.js?v=0.9.14';
import { esc, avatar, icono, cuantos, I } from '../../ui/html.js?v=0.9.14';

/**
 * @typedef {object} TicketAbierto lo que guarda el formulario de gasto en `F.tk` mientras tiene una foto leída
 * @property {'leyendo'|'nada'|'listo'} estado
 * @property {import('../../domain/ticket-lector.js').Trozo[]} trozos lo que dio el lector, por si cambia la moneda
 * @property {0|2} dec decimales con los que se leyó
 * @property {import('../../domain/ticket-reparto.js').Reparto|null} reparto
 * @property {boolean} abierto el panel está a la vista, en lugar del formulario
 * @property {number} abre línea con las caras abiertas, o 0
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
  const c = R.comunes(r);
  if (!c.length) return 'Cada línea, de alguien';
  return c.length === r.lineas.length ? 'Todo entre todos' : `${lineas(c.length)} entre todos, ${formato(R.sumaDe(c), moneda)}`;
}

/** La fila bajo el concepto de «Nuevo gasto»: leyendo, sin líneas, o el botón que abre el panel. */
export function filaTicket(F) {
  const t = F.tk;
  if (!t) return '';
  if (t.estado === 'leyendo') return '<p class="cat-pildora auto tk-fila"><span class="tk-gira" aria-hidden="true"></span><span class="g">Leyendo el ticket…</span></p>';
  if (t.estado === 'nada') return '<p class="mut peq tk-nada">No se han podido leer las líneas. Apunta el gasto como siempre.</p>';
  const puesto = t.puesto?.huella === huella(F) ? t.puesto.texto : '';
  return `<button class="cat-pildora auto tk-fila" data-a="tk-abre"><span class="cat-ic">${icono(I.ticket)}</span>
    <span class="g">${puesto ? `<b>Repartido por líneas</b><span>${esc(puesto)}</span>` : `<b>Repartir por líneas</b> · ${lineas(t.reparto.lineas.length)}`}</span>
    ${puesto ? '<span class="tk-cambia">Cambiar</span>' : `<span class="flecha">${icono(I.sig)}</span>`}</button>`;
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
  const verFoto = foto ? chip('tk-ver', 'Ver la foto') : '';
  const todoBien = R.estadoDe(r) === 'bien';

  /** Por qué hay que mirar una línea, el arreglo a un toque si se sabe y la foto, para comprobarlo antes. */
  const motivo = (l) => {
    const p = t.edita === l.id ? null : l.pegas[0];
    if (!p) return '';
    const bien = chip('tk-bien', 'Está bien', l.id);
    const [texto, arreglo] = {
      cuenta: [`${l.uds} × ${fmt(l.uni)} son ${fmt(R.cuentaDe(l))}, no ${fmt(l.cent)}.`, chip('tk-pon', `Poner ${fmt(R.cuentaDe(l))}`, l.id, 'acento on') + verFoto],
      pareja: ['Este precio puede ser de otra línea.', verFoto],
      'sin-nombre': ['No se lee el nombre.', chip('tk-nombre', 'Escribirlo', l.id, 'acento on') + verFoto],
      cantidad: ['No está claro cuántas unidades son.', chip('tk-edita', 'Corregir', l.id, 'acento on') + verFoto],
    }[p];
    return `<div class="tk-rev"><span>${texto}</span><div class="tk-ac">${arreglo}${bien}</div></div>`;
  };

  const quien = (l) => {
    const n = l.de.length;
    if (!n) return `<span class="mut-t">Entre todos, a ${fmt(Math.round(l.cent / r.gente.length))}</span>`;
    const caras = l.de.slice(0, n > CARAS_JUNTAS ? CARAS_JUNTAS - 1 : n).map((id) => cara(id, 28)).join('');
    const sobran = n > CARAS_JUNTAS ? `<span class="av tk-sobran">+${n - CARAS_JUNTAS + 1}</span>` : '';
    const solo = l.de[0] === g.yo ? 'Solo tú' : `Solo ${nombre(l.de[0])}`;
    return `<span class="tk-caras">${caras}${sobran}</span><span class="corta">${n > 1 ? `A ${fmt(Math.round(l.cent / n))}` : solo}</span>`;
  };

  const precio = (l) => {
    const mal = l.pegas.length > 0;
    const bien = R.lineaProbada(r, l);
    const marca = mal ? '' : l.tuya ? `<i class="tk-tic tuyo">${icono(I.editar)}</i>` : bien ? `<i class="tk-tic">${icono(I.hecho)}</i>` : '';
    return `<button class="tk-precio${mal ? ' mal' : ''}" data-a="tk-edita" data-v="${l.id}" aria-expanded="${t.edita === l.id}" aria-label="Corregir ${esc(l.n)}, ${fmt(l.cent)}${mal ? ', por revisar' : l.tuya ? ', corregido a mano' : bien ? ', comprobado' : ''}">${marca}<span>${fmt(l.cent)}</span></button>`;
  };

  const elige = (l, v, dibujo, texto, on) => `<button class="tk-cara${on ? ' on' : ''}" data-a="tk-cara" data-v="${l.id}:${v}" aria-pressed="${on}">${dibujo}<span class="corta">${texto}</span></button>`;
  const caras = (l) => (t.abre !== l.id ? '' : `<div class="tk-elige" role="group" aria-label="De quién es ${esc(l.n)}">
    ${elige(l, 'todos', `<span class="av tk-todos">${icono(I.gente)}</span>`, 'Todos', !l.de.length)}${r.gente.map((id) => elige(l, id, cara(id, 36), nombre(id), l.de.includes(id))).join('')}</div>`);

  // El signo de un descuento no se escribe: el teclado numérico del móvil no tiene el menos.
  const campo = (id, extra, valor, clase = '') => `<input class="inp ${clase}" id="${id}" autocomplete="off" enterkeyhint="done" ${extra} value="${esc(valor)}">`;
  const importe = (c, etiqueta) => campo('tk-c', `inputmode="decimal" maxlength="12" aria-label="${etiqueta}" placeholder="0,00"`, c ? conMiles(aTeclado(c)) : '', 'num');
  const editor = (l) => (t.edita !== l.id ? '' : `<div class="tk-ed">
    ${campo('tk-u', 'inputmode="numeric" maxlength="2" aria-label="Unidades"', l.uds, 'num')}${campo('tk-n', `maxlength="${R.MAX_NOMBRE}" aria-label="Nombre de la línea"`, l.n)}${importe(l.cent, l.cent < 0 ? 'Descuento' : 'Importe')}
    <div class="tk-ac">${chip('tk-vale', 'Hecho', '', 'acento on')}${chip('tk-quita', 'Quitar línea', l.id, 'tk-fuera')}</div></div>`);

  const separa = (l) => (l.uds > 1 && l.uds <= MAX_SEPARAR && !l.pegas.length && t.edita !== l.id ? `<button class="tk-separa" data-a="tk-separa" data-v="${l.id}" aria-label="Separar ${esc(l.n)} en ${l.uds} líneas"><span>Separar</span></button>` : '');
  const linea = (l) => `<div class="tk-ln${t.abre === l.id ? ' abre' : ''}${l.pegas.length ? ' dud' : ''}" data-l="${l.id}">
    <div class="tk-sw"><span class="hint" aria-hidden="true">Quitar</span><div class="tk-fi" data-v="${l.id}"><button class="tk-toca" data-a="tk-toca" data-v="${l.id}" aria-expanded="${t.abre === l.id}"><span class="tk-n corta">${l.uds > 1 ? `<em>${l.uds} ×</em> ` : ''}${esc(l.n)}</span><span class="tk-quien">${quien(l)}</span></button>${separa(l)}${precio(l)}</div></div>
    ${caras(l)}${editor(l)}${motivo(l)}</div>`;

  const total = `<div class="tk-lista"><div class="tk-total"><span>Total del ticket</span><button class="tk-precio${R.cuadra(r) ? '' : ' mal'}" data-a="tk-edita" data-v="total" aria-expanded="${t.edita === 'total'}" aria-label="Corregir el total">${todoBien ? `<i class="tk-tic">${icono(I.hecho)}</i>` : ''}<span>${r.total === null ? 'Escribir' : fmt(r.total)}</span></button></div>
    ${t.edita === 'total' ? `<div class="tk-ed tk-ed-total">${chip('tk-vale', 'Hecho', '', 'acento on')}${importe(r.total ?? 0, 'Total del ticket')}</div>` : ''}</div>`;

  return `<div class="grab"></div><div class="tk${t.edita ? ' edita' : ''}">
    <div class="tk-cab"><button class="tk-bot" data-a="tk-atras" aria-label="Volver al gasto">${icono(I.atras)}</button>
      <div class="g"><h1>Repartir por líneas</h1><p class="mut peq">${r.total === null ? '' : `${fmt(r.total)} · `}${lineas(r.lineas.length)}</p></div>
      ${foto ? `<button class="tk-bot" data-a="tk-ver" aria-label="Ver la foto del ticket">${icono(I.ticket)}</button>` : '<span class="tk-bot"></span>'}</div>
    ${estado(r, { fmt, chip, verFoto })}
    <div class="tk-lista">${r.lineas.map(linea).join('')}</div>
    <button class="tk-mas" data-a="tk-anade">${icono(I.mas)}Añadir línea</button>
    ${total}
    ${pie(r, { fmt, cifra, nombre, cara })}</div>`;
}

/** Arriba: el tic, o qué no cuadra y cómo seguir. */
function estado(r, { fmt, chip, verFoto }) {
  const d = R.diferencia(r);
  const marcadas = r.lineas.some((l) => l.pegas.length);
  const ir = chip('tk-ir', 'Ir a la marcada', '', 'acento on');
  const suma = fmt(R.sumaDe(r.lineas));
  const unidades = r.lineas.reduce((a, l) => a + (l.cent > 0 ? l.uds : 0), 0);
  const aviso = (titulo, texto, botones) => ['neg', '!', titulo, texto, botones];
  const [color, marca, titulo, texto, botones = ''] = {
    'sin-total': () => aviso('No se ve el total', 'Si la foto está cortada, pueden faltar líneas.', chip('tk-edita', 'Escribir el total', 'total', 'acento on') + chip('tk-suma', 'Usar la suma')),
    falta: () => aviso(`Faltan ${fmt(d)} para el total`, marcadas ? 'Empieza por la línea marcada.' : 'Falta una línea o hay un precio mal leído.', marcadas ? ir + verFoto : verFoto + chip('tk-anade', `Añadir ${fmt(d)}`, d, 'acento on') + chip('tk-suma', `Usar ${suma} como total`)),
    sobra: () => aviso(`Sobran ${fmt(-d)}`, marcadas ? 'Empieza por la línea marcada.' : 'Hay un precio mal leído o una línea de más.', marcadas ? ir + verFoto : verFoto + chip('tk-suma', `Usar ${suma} como total`)),
    marcadas: () => aviso('Suma bien, pero mira lo marcado', 'Hay algo en esas líneas que no está claro.', ir + verFoto),
    articulos: () => aviso('¿Está todo?', `El ticket cuenta ${cuantos(r.articulos, 'artículo', 'artículos')} y aquí hay ${unidades}.`, verFoto + chip('tk-bien-todo', 'Está bien')),
    suelto: () => aviso('Hay algo que no es de ninguna línea', `En la foto se lee «${esc(r.suelto)}».`, verFoto + chip('tk-bien-todo', 'Está bien')),
    tuyo: () => ['mut', icono(I.editar), 'Total puesto por ti', `Es la suma de las líneas, ${fmt(r.total)}. No se ha comparado con el ticket.`],
    bien: () => ['pos', icono(I.hecho), 'Ticket comprobado', `${r.tocado ? 'Con tus cambios, ' : ''}${r.lineas.length === 1 ? `${r.tocado ? 'la' : 'La'} línea suma` : `${r.tocado ? 'las' : 'Las'} ${r.lineas.length} líneas suman`} ${fmt(r.total)}, igual que el total.`],
  }[R.estadoDe(r)]();
  return `<div class="tk-estado" style="--c:var(--${color})" role="status"><span class="tk-s">${marca}</span><div><b>${titulo}</b><span class="peq">${texto}</span></div>${botones ? `<div class="tk-ac">${botones}</div>` : ''}</div>`;
}

/** Abajo, siempre a la vista: lo que sigue entre todos, lo de cada persona y «Listo». */
function pie(r, { fmt, cifra, nombre, cara }) {
  const c = R.comunes(r);
  const suyo = R.cadaUno(r);
  const menos = R.enNegativo(r);
  const d = R.diferencia(r);
  // El aviso de arriba puede no estar a la vista: lo que falla se dice también aquí.
  const falla = R.cuadra(r) ? '' : `<span class="neg">${r.total === null ? 'Falta el total' : d > 0 ? `Faltan ${fmt(d)}` : `Sobran ${fmt(-d)}`}</span>`;
  const marcador = menos ? `<span class="neg">El descuento deja a ${nombre(menos)} en negativo</span>`
    : `<span>${c.length ? `Entre todos <b>${fmt(R.sumaDe(c))}</b>` : 'Nada entre todos'}</span>${falla || `<span class="mut-t">${c.length === r.lineas.length ? 'Toca lo que no sea de todos' : lineas(c.length)}</span>`}`;
  const boton = !R.cuadra(r) ? ['Revisa antes los importes', ' aria-disabled="true"'] : menos ? ['Revisa antes el descuento', ' aria-disabled="true"'] : ['Listo', ''];
  return `<div class="tk-pie"><div class="tk-marcador">${marcador}</div>
    <div class="carril tk-dock">${r.gente.map((id) => `<div class="tk-per">${cara(id, 32)}<span class="corta">${nombre(id)}</span><b${suyo[id] < 0 ? ' class="neg"' : ''}>${cifra(suyo[id])}</b></div>`).join('')}</div>
    <button class="btn pri alto" data-a="tk-listo"${boton[1]}>${boton[0]}</button></div>`;
}
