// Inicio: lista de grupos o mapa, y sus paneles (nuevo grupo, unirme).
import { rotuloValido } from '../../domain/rotulo.js?v=0.9.59';
import * as A from '../../lib/almacen.js?v=0.9.59';
import { conSigno } from '../../domain/dinero.js?v=0.9.59';
import { esc, avatar, cls, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.59';
import { selectorAvatar, selectorIcono } from '../../lib/avatares.js?v=0.9.59';
import { chipsDestinosMoneda } from './lugar.js?v=0.9.59';
import { pintaMapa, misPaises } from './mapa.js?v=0.9.59';
import { botonNovedades } from '../novedades/boton.js?v=0.9.59';
import { txt, enIngles } from '../../lib/idioma.js?v=0.9.59';

const DE_EJEMPLO = { viaje: txt('Ejemplo de viaje'), casa: txt('Ejemplo de casa'), plan: txt('Ejemplo de plan') };
/** Etiqueta pequeña junto al nombre del grupo: "Casa", "Saldado" o, en un ejemplo, solo de qué es (SPEC 3.41). */
export const etiquetas = (g) => A.esEjemplo(g) ? `<span class="etiqueta">${DE_EJEMPLO[A.modoDe(g)]}</span>` : `${A.esCasa(g) ? `<span class="etiqueta">${txt('Casa')}</span>` : ''}${A.archivado(g) ? `<span class="etiqueta saldado">${txt('Saldado')}</span>` : ''}`;

function tarjeta(g, i) {
  const k = A.cuentas(g);
  const s = g.yo ? k.saldo[g.yo] ?? 0 : 0;
  const archivado = A.archivado(g);
  // El ejemplo se quita desde aquí con la X de la esquina (SPEC 3.1); un botón no puede ir dentro de otro, por eso la caja.
  const quita = A.esEjemplo(g) ? `<button class="quita-ej" data-a="quitar-ejemplo-inicio" data-v="${g.id}" aria-label="${txt('Quitar el ejemplo {nombre}', { nombre: esc(g.nombre) })}"><span>${icono(I.quitar)}</span></button>` : '';
  // Deslizar a la izquierda archiva (SPEC 3.1); el texto de debajo se ve al apartar la tarjeta.
  // Una archivada se queda apartada y enseña botones: desarchivar y, con confirmación, salir o eliminar (SPEC 3.19).
  const fuera = A.esEjemplo(g) ? '' : `<button class="acc peligro" data-a="fuera-inicio" data-v="${g.id}">${A.soyCreador(g) ? txt('Eliminar') : txt('Salir')}</button>`;
  const detras = archivado
    ? `<span class="hint hr botones-tarjeta"><button class="acc" data-a="archivar-inicio" data-v="${g.id}">${txt('Desarchivar')}</button>${fuera}</span>`
    : `<span class="hint hr" aria-hidden="true">${txt('Archivar')}</span>`;
  return `<div class="tarjeta desliza">${detras}<button class="card row grupo${archivado ? ' archivado' : ''}" data-a="abrir" data-v="${g.id}">
      ${letraGrupo(g, i)}
      <span class="g"><span class="t">${esc(g.nombre)}</span><span class="mut">${etiquetas(g)}${A.esEjemplo(g) ? '' : `${cuantos(g.miembros.length, 'persona', 'personas')} · ${cuantos(k.vivos.length, 'gasto', 'gastos')}`}</span></span>
      <span class="r"><span class="t ${archivado ? '' : cls(s)}">${conSigno(s, A.monedaDe(g))}</span><span class="mut">${archivado ? txt('archivado') : g.yo ? (s ? txt('tu saldo') : txt('en paz')) : txt('sin entrar')}</span></span>
    </button>${quita}</div>`;
}

/** «Lista | Mapa» (SPEC 3.21): la lista de siempre o el mapa del mundo con los países donde hay Trikis. Sale siempre, también sin Trikis (SPEC 3.1). */
const LISTA = 'M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01';
const selectorVista = (mapa) => `<div class="seg vista-inicio" data-i="${mapa ? 1 : 0}" role="group" aria-label="${txt('Cómo ver tus Trikis')}"><i></i>
  <button class="${mapa ? '' : 'on'}" data-a="vista-inicio" data-v="lista" aria-pressed="${!mapa}" aria-label="${txt('Lista')}">${icono(LISTA)}<span class="pal">${txt('Lista')}</span></button><button class="${mapa ? 'on' : ''}" data-a="vista-inicio" data-v="mapa" aria-pressed="${mapa}" aria-label="${txt('Mapa')}">${icono(I.lugar)}<span class="pal">${txt('Mapa')}</span></button></div>`;

// ---------- La lista: título, filtro y píldora de Archivados (SPEC 3.45) ----------

/** Qué se ve de la lista. No se guarda: al abrir la app salen todos y Archivados cerrado. */
export const LI = { filtro: 'todos', archivados: false };
const CUADROS = 'M5 5h5v5H5zM14 5h5v5h-5zM5 14h5v5H5zM14 14h5v5h-5z';
const pasa = (g) => LI.filtro === 'todos' || A.modoDe(g) === LI.filtro;

/** Las opciones del filtro con cuántos Trikis activos tiene cada una. Con un solo tipo no hay nada que filtrar: lista vacía. */
function tiposDeLista(activos) {
  const hay = MODOS.map(([id, n, , ic]) => [id, n, ic, activos.filter((g) => A.modoDe(g) === id).length]).filter(([, , , cuantosHay]) => cuantosHay);
  // «Todos» ya es «Everyone» en inglés (las personas de un gasto): aquí son los Trikis.
  return hay.length > 1 ? [['todos', enIngles() ? 'All' : 'Todos', CUADROS, activos.length], ...hay] : [];
}

/** «Tus Trikis» y, a la derecha del todo, el desplegable. El título de verdad está en la cabecera (h1): este es solo dibujo. */
function cabeceraLista(tipos) {
  const elegido = tipos.find(([id]) => id === LI.filtro);
  const filtro = elegido ? `<span class="ini-menu"><button class="ini-pil${LI.filtro === 'todos' ? '' : ' on'}" data-a="ini-menu" aria-haspopup="menu" aria-expanded="false" aria-label="${txt('Filtrar por tipo')}: ${elegido[1]}"><span>${elegido[1]}</span>${icono(I.abajo)}</button></span>` : '';
  return `<div class="ini-cab"><p class="ini-tit" aria-hidden="true">${txt('Tus Trikis').replace('Trikis', '<b>Tri<span>kis</span></b>')}</p>${filtro}</div>`;
}

/** El menú del filtro: crece desde su botón. */
export const menuFiltro = () => `<div class="menu-mon menu-filtro" id="menu-filtro" role="menu" aria-label="${txt('Filtrar por tipo')}">${tiposDeLista(A.grupos().filter((g) => !A.archivado(g))).map(([id, n, ic, cuantosHay]) => `<button type="button" class="mm-fila" role="menuitemradio" aria-checked="${id === LI.filtro}" data-a="ini-filtro" data-v="${id}"><span class="mm-marca" aria-hidden="true">${icono(ic)}</span><span class="g">${n}</span><span class="mut-t">${cuantosHay}</span></button>`).join('')}</div>`;

/** Archivados: una píldora con su número y, si está abierta, las tarjetas debajo. `--i` las hace entrar una detrás de otra. */
function cajonArchivados(tarjetas) {
  if (!tarjetas.length) return '';
  const si = LI.archivados;
  return `<button class="ini-arch${si ? ' on' : ''}" data-a="ini-archivados" aria-expanded="${si}">${icono(I.archivar)}<span>${txt('Archivados')}</span><i>${tarjetas.length}</i>${icono(I.abajo)}</button>
    ${si ? `<div class="ini-cajon">${tarjetas.map((t, i) => t.replace('class="tarjeta', `style="--i:${Math.min(i, 6)}" class="tarjeta`)).join('')}</div>` : ''}`;
}

/**
 * Lo que va debajo de la cabecera: la lista de grupos o el mapa. Al cambiar de vista solo se repinta esto,
 * para que el selector se deslice sin volver a nacer (SPEC 3.22).
 * @param {'lista'|'mapa'} vista
 */
export function cuerpoInicio(vista) {
  if (vista === 'mapa') return pintaMapa();
  const gs = A.grupos();
  // El color de cada tarjeta sale de su posición en la lista completa, para que no cambie al archivar.
  const enLista = gs.map((g, i) => [g, i]);
  const activos = enLista.filter(([g]) => !A.archivado(g));
  // Los ejemplos archivados van detrás de los Trikis de verdad (SPEC 3.41).
  const archivados = enLista.filter(([g]) => A.archivado(g)).sort(([a], [b]) => A.esEjemplo(a) - A.esEjemplo(b));
  const pinta = (lista) => lista.map(([g, i]) => tarjeta(g, i));
  const hueco = '<div class="mas-hueco" aria-hidden="true"></div>'; // al final de todo, también de los archivados: el + no tapa sus botones
  if (gs.some((g) => !A.esEjemplo(g))) {
    const tipos = tiposDeLista(activos.map(([g]) => g));
    if (!tipos.some(([id]) => id === LI.filtro)) LI.filtro = 'todos'; // ya no queda ninguno del tipo elegido
    const deTipo = (lista) => pinta(lista.filter(([g]) => pasa(g)));
    return `${cabeceraLista(tipos)}<div class="ini-lista" id="ini-lista">${deTipo(activos).join('') || `<p class="mut peq">${txt('Todos tus grupos están archivados.')}</p>`}${cajonArchivados(deTipo(archivados))}</div>${hueco}`;
  }
  // Sin Trikis propios, todo a la vista: los ejemplos son lo primero que se prueba (SPEC 3.41).
  return `${pinta(activos).join('') || `<p class="mut peq">${txt('Sin grupos todavía. Toca + para crear el primero o unirte con el enlace que te enviaron.')}</p>`}
    ${gs.length ? '' : `<button class="btn fijo" data-a="demo">${txt('Ver los ejemplos')}</button>`}
    ${activos.length === 1 ? soloEjemplo() : ''}
    ${archivados.length ? `<div class="sec">${txt('Archivados')}</div>${pinta(archivados).join('')}` : ''}
    ${hueco}`;
}

/** Con un Triki de ejemplo activo y nada más (SPEC 3.1): para qué sirve y cómo empezar el propio. */
const soloEjemplo = () => `<div class="solo-ej"><h2>${txt('Este Triki es de ejemplo')}</h2>
    <p class="mut">${txt('Tócalo, cambia lo que quieras y, cuando te apetezca, crea el tuyo.')}</p>
    <button class="btn pri" data-a="nuevo-grupo">${txt('Nuevo Triki')}</button></div>`;

/** El + de Inicio, en la lista y en el mapa (SPEC 3.1): abre un menú corto con «Nuevo Triki» y «Unirme con enlace». */
export const botonMas = () => `<div class="mas-inicio" id="mas"><button class="fab" data-a="mas" aria-label="${txt('Nuevo Triki, traer de otra app o unirme con enlace')}" aria-haspopup="menu" aria-expanded="false">${icono(I.mas)}</button></div>`;

/** El menú del +: crece desde el botón hacia arriba. */
export const menuMas = () => `<div class="menu-mon menu-mas" id="menu-mas" role="menu" aria-label="${txt('Añadir un Triki')}">
  <button type="button" class="mm-fila" role="menuitem" data-a="nuevo-grupo"><span class="mm-marca" aria-hidden="true">${icono(I.mas)}</span><span class="g">${txt('Nuevo Triki')}</span></button>
  <button type="button" class="mm-fila" role="menuitem" data-a="importar"><span class="mm-marca" aria-hidden="true">${icono(I.abajo)}</span><span class="g">${txt('Traer de otra app')}</span></button>
  <button type="button" class="mm-fila" role="menuitem" data-a="unirme"><span class="mm-marca" aria-hidden="true">${icono(I.enlace)}</span><span class="g">${txt('Unirme con enlace')}</span></button></div>`;

/** ¿He entrado ya en algún Triki de verdad? Los ejemplos no cuentan. */
export const tengoTrikis = () => A.grupos().some((g) => g.yo && !A.esEjemplo(g));

/** @param {'lista'|'mapa'} [vista] */
export function pintaInicio(vista = 'lista') {
  const mapa = vista === 'mapa';
  const rotulo = rotuloValido(A.ajuste('rotulo')) ?? txt('Triki'); // alguna cuenta lleva su propia palabra
  // El + (SPEC 3.1), en la lista y en el mapa, con grupos o sin ellos, va fuera de lo que se desplaza: el cuerpo se anima al entrar
  // y al cambiar de vista, y mientras se anima el + se colocaba respecto a él y no respecto a la pantalla (quedaba bajo la última tarjeta).
  // Sin burbuja de saldo (SPEC 3.22): el saldo sale en cada tarjeta y dentro del grupo. En su sitio, «Lista | Mapa».
  return `<div class="scroll junto inicio${mapa ? ' en-mapa' : ''}${A.ajuste('muneco') ? ' con-muneco' : ''}">
    <h1 class="oculto">${txt('Tus Trikis')}</h1>
    <div class="fila cabecera"><div class="wm" aria-label="${rotulo}Town">${rotulo}<span>${txt('Town')}</span></div>${selectorVista(mapa)}<div class="cab-der">${botonNovedades()}<button class="round" data-a="ajustes" aria-label="${txt('Ajustes')}">${icono(I.ajustes)}</button></div></div>
    <div class="inicio-cuerpo" id="inicio-cuerpo">${cuerpoInicio(mapa ? 'mapa' : 'lista')}</div>
  </div>${botonMas()}`;
}

/** Los tres modos de Triki (SPEC 3.37): cómo se llama cada uno, para qué sirve y su dibujo. */
const MODOS = [
  ['viaje', txt('Viaje'), txt('Con destinos, camino y mapa del viaje.'), 'M4 9h16v10H4zM9 9V6h6v3M4 13h16'],
  ['plan', txt('Plan'), txt('Una cena, un regalo o un finde. Solo cuentas.'), 'M5 6h14v14H5zM5 10h14M9 4v4M15 4v4'],
  ['casa', txt('Casa'), txt('Alquiler, facturas y gastos que se repiten.'), 'M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5'],
];
const elModo = (tipo) => MODOS.find(([id]) => id === tipo) ?? MODOS[0];
/** Para qué sirve un modo, en una frase. */
export const fraseModo = (tipo) => elModo(tipo)[2];

/** Solo la barra Viaje | Plan | Casa: también elige las dudas de «Novedades y dudas» (SPEC 3.48). */
export const segModos = (tipo, accion) => `<div class="seg modos" role="group" aria-label="${txt('Tipo de Triki')}" data-n="3" data-i="${MODOS.indexOf(elModo(tipo))}"><i></i>${MODOS.map(([id, n, , ic]) => `<button class="${elModo(tipo)[0] === id ? 'on' : ''}" data-a="${accion}" data-v="${id}" aria-pressed="${elModo(tipo)[0] === id}">${icono(ic)}${n}</button>`).join('')}</div>`;

/**
 * El selector de tres para elegir el modo y, debajo, para qué sirve el elegido.
 * `accion`: la que se lanza al tocar uno (nuevo grupo o traer de otra app). El relleno se mueve con `mueveSelector`, sin repintar.
 */
export const selectorModo = (tipo, accion = 'ng-tipo') => `<div class="col modo">${segModos(tipo, accion)}
    <p class="mut peq modo-frase" id="modo-frase">${fraseModo(tipo)}</p></div>`;

/** Las dos rayitas de arriba: en qué paso va. */
const pasos = (paso) => `<div class="pasos" role="img" aria-label="${txt('Paso {paso} de 2', { paso })}"><i class="on"></i><i class="${paso === 2 ? 'on' : ''}"></i></div>`;

const error = (texto) => `<p class="ng-error" role="alert">${texto}</p>`;

/** Lo que se ve en el recuadro del grupo: su icono, la inicial de su nombre o, sin nada escrito, el dibujo del tipo. */
export const caraGrupo = (N) => (N.icono || N.nombre.trim()
  ? letraGrupo(N)
  : `<span class="letra" style="--c:var(--av-1)" aria-hidden="true">${icono(elModo(N.tipo)[3])}</span>`);

/** El avatar de quien crea el grupo; sin nombre todavía, una silueta. */
export const caraTuya = (N, AV) => (AV.avatar || AV.foto || N.yo.trim()
  ? avatar({ nombre: N.yo.trim(), color: 1, avatar: AV.avatar, foto: AV.foto }, 28)
  : `<span class="av av-28" style="--c:var(--av-1)" aria-hidden="true">${icono(I.persona)}</span>`);

/**
 * Las personas que se van a añadir, cada una con su X, y «Añadir persona», que abre el hueco para escribir.
 * Lo usan «Nuevo grupo» (SPEC 3.16) y «Editar Triki» (SPEC 3.19).
 * @param {{ otros: string[], anade?: boolean }} N
 * @param {number} desde cuántas personas van antes: da su color a cada una
 */
export const filasPersonas = (N, desde) => `${N.otros.map((n, i) => `<div class="ng-fila">${avatar({ nombre: n, color: ((i + desde) % 7) + 1 }, 28)}<span class="ng-nombre">${esc(n)}</span><button class="ng-quita" data-a="quitar-persona" data-v="${i}" aria-label="${txt('Quitar a {nombre}', { nombre: esc(n) })}">${icono(I.quitar)}</button></div>`).join('')}
        ${N.anade
          ? `<div class="ng-fila"><span class="av av-28 ng-mas" aria-hidden="true">${icono(I.mas)}</span><input id="ng-persona" autocorrect="off" spellcheck="false" aria-label="${txt('Nombre de la persona')}" placeholder="${txt('Nombre')}" maxlength="30" autocomplete="off" enterkeyhint="done"><button class="enlace" id="ng-anade" data-a="anadir-persona" hidden>${txt('Añadir')}</button><button class="ng-quita" id="ng-cierra" data-a="cerrar-persona" aria-label="${txt('No añadir a nadie más')}">${icono(I.quitar)}</button></div>`
          : `<button class="ng-fila ng-otra" id="ng-otra" data-a="otra-persona"><span class="av av-28 ng-mas" aria-hidden="true">${icono(I.mas)}</span><span class="ng-nombre">${txt('Añadir persona')}</span></button>`}`;

/**
 * «Nuevo grupo» en dos pasos (SPEC 3.16). Paso 1, qué es: modo, icono y nombre, destinos y moneda. Paso 2, quién está.
 * Crear es igual en los tres modos, salvo que solo el viaje tiene destinos (SPEC 3.37).
 * @param {{ paso: 1|2, tipo: 'viaje'|'plan'|'casa', nombre: string, yo: string, otros: string[], icono: string|null, iconoAbierto: boolean, iconoCat?: string, destinos: string[], delNombre: boolean, aMano: boolean, donde: boolean, qPais: string, anade?: boolean, falta?: ''|'nombre'|'destinos'|'yo' }} N lo que lleva escrito y elegido
 * @param {{ avatar: string|null, cat: string, abierto: boolean }} AV el avatar de quien crea el grupo
 */
export function hojaNuevoGrupo(N, AV) {
  if (N.paso !== 2) {
    return `<div class="grab"></div><div class="ng-cab"><h1>${txt('Nuevo grupo')}</h1>${pasos(1)}</div>
    ${selectorModo(N.tipo)}
    <div class="col"><div class="yo"><button class="elige cuadro" id="ng-cara" data-a="ng-icono-abrir" aria-label="${txt('Elegir el icono del grupo')}" aria-expanded="${N.iconoAbierto}">${caraGrupo(N)}</button>
      <input class="inp${N.falta === 'nombre' ? ' falta' : ''}" id="ng-nombre" aria-label="${txt('Nombre del grupo')}" placeholder="${txt('Nombre del grupo')}" maxlength="60" autocomplete="off" value="${esc(N.nombre)}"></div>
      ${N.falta === 'nombre' ? error(txt('Ponle un nombre al grupo')) : ''}
      ${N.iconoAbierto ? selectorIcono(N.icono, 'ng-icono', N.iconoCat) : ''}</div>
    ${chipsDestinosMoneda(N, misPaises())}
    <div class="ng-pie"><button class="btn pri alto" data-a="ng-siguiente">${txt('Siguiente')}</button></div>`;
  }
  return `<div class="grab"></div><div class="ng-cab"><button class="ng-atras" data-a="ng-atras" aria-label="${txt('Volver al paso 1')}">${icono(I.atras)}</button><h1>${esc(N.nombre.trim())}</h1>${pasos(2)}</div>
    <div class="col"><div class="sec ng-quien">${txt('Quién está')}</div>
      <div class="ng-gente">
        <div class="ng-fila"><button class="elige ng-av" id="ng-cara-yo" data-a="av-abrir" aria-label="${txt('Elegir tu avatar')}" aria-expanded="${AV.abierto}">${caraTuya(N, AV)}</button><input id="ng-yo" autocorrect="off" spellcheck="false" aria-label="${txt('Tu nombre')}" placeholder="${txt('Tu nombre')}" maxlength="30" autocomplete="off" value="${esc(N.yo)}"><span class="ng-tu">${txt('Tú')}</span></div>
        ${AV.abierto ? `<div class="ng-avatares">${selectorAvatar(AV)}</div>` : ''}
        ${filasPersonas(N, 1)}
      </div>
      ${N.falta === 'yo' ? error(txt('Pon tu nombre')) : ''}
      <p class="mut peq ng-nota">${txt('O que entren ellos después con el enlace.')}</p></div>
    <div class="ng-pie"><button class="btn pri alto" data-a="crear-grupo">${txt('Crear grupo')}</button></div>`;
}

export function hojaUnirme() {
  return `<div class="grab"></div><h1>${txt('Unirme con enlace')}</h1>
    <p class="mut peq">${txt('Pega el enlace que te han enviado.')}</p>
    <input class="inp" id="un-enlace" autocorrect="off" aria-label="${txt('Enlace del grupo')}" placeholder="${txt('Enlace del grupo')}" autocapitalize="off" autocomplete="off" spellcheck="false">
    <button class="btn pri alto" data-a="entrar-enlace">${txt('Entrar')}</button>`;
}
