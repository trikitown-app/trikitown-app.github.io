// Inicio: lista de grupos o mapa, y sus paneles (nuevo grupo, unirme).
import * as A from '../../lib/almacen.js?v=0.9.8';
import { conSigno } from '../../domain/dinero.js?v=0.9.8';
import { esc, avatar, cls, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.8';
import { selectorAvatar, selectorIcono } from '../../lib/avatares.js?v=0.9.8';
import { selectorLugar, selectorMoneda } from './lugar.js?v=0.9.8';
import { pintaMapa, misPaises } from './mapa.js?v=0.9.8';

/** Atajo de tema (SPEC 3.15): el icono enseña el tema al que se va. */
export function botonTema() {
  const claro = document.documentElement.dataset.tema === 'claro';
  return `<button class="round tema-btn" data-a="tema" aria-label="Cambiar a modo ${claro ? 'oscuro' : 'claro'}">${icono(claro ? I.luna : I.sol)}</button>`;
}

/** Etiqueta pequeña junto al nombre del grupo: "Ejemplo" o "Saldado". */
export const etiquetas = (g) => `${A.esEjemplo(g) ? '<span class="etiqueta">Ejemplo</span>' : ''}${A.esCasa(g) ? '<span class="etiqueta">Casa</span>' : ''}${A.archivado(g) ? '<span class="etiqueta saldado">Saldado</span>' : ''}`;

function tarjeta(g, i) {
  const k = A.cuentas(g);
  const s = g.yo ? k.saldo[g.yo] ?? 0 : 0;
  const archivado = A.archivado(g);
  // El ejemplo se quita desde aquí con la X de la esquina (SPEC 3.1); un botón no puede ir dentro de otro, por eso la caja.
  const quita = A.esEjemplo(g) ? `<button class="quita-ej" data-a="quitar-ejemplo-inicio" data-v="${g.id}" aria-label="Quitar el grupo de ejemplo"><span>${icono(I.quitar)}</span></button>` : '';
  // Deslizar a la izquierda archiva (SPEC 3.1); el texto de debajo se ve al apartar la tarjeta.
  // Una archivada se queda apartada y enseña botones: desarchivar y, con confirmación, salir o eliminar (SPEC 3.19).
  const fuera = A.esEjemplo(g) ? '' : `<button class="acc peligro" data-a="fuera-inicio" data-v="${g.id}">${A.soyCreador(g) ? 'Eliminar' : 'Salir'}</button>`;
  const detras = archivado
    ? `<span class="hint hr botones-tarjeta"><button class="acc" data-a="archivar-inicio" data-v="${g.id}">Desarchivar</button>${fuera}</span>`
    : '<span class="hint hr" aria-hidden="true">Archivar</span>';
  return `<div class="tarjeta desliza">${detras}<button class="card row grupo${archivado ? ' archivado' : ''}" data-a="abrir" data-v="${g.id}">
      ${letraGrupo(g, i)}
      <span class="g"><span class="t">${esc(g.nombre)}</span><span class="mut">${etiquetas(g)}${cuantos(g.miembros.length, 'persona', 'personas')} · ${cuantos(k.vivos.length, 'gasto', 'gastos')}</span></span>
      <span class="r"><span class="t ${archivado ? '' : cls(s)}">${conSigno(s, A.monedaDe(g))}</span><span class="mut">${archivado ? 'archivado' : g.yo ? (s ? 'tu saldo' : 'en paz') : 'sin entrar'}</span></span>
    </button>${quita}</div>`;
}

/** «Lista | Mapa» (SPEC 3.21): la lista de siempre o el mapa del mundo con los países donde hay Trikis. */
const selectorVista = (mapa) => `<div class="seg vista-inicio" data-i="${mapa ? 1 : 0}" role="group" aria-label="Cómo ver tus Trikis"><i></i>
  <button class="${mapa ? '' : 'on'}" data-a="vista-inicio" data-v="lista" aria-pressed="${!mapa}">Lista</button><button class="${mapa ? 'on' : ''}" data-a="vista-inicio" data-v="mapa" aria-pressed="${mapa}">Mapa</button></div>`;

/**
 * Lo que va debajo de la cabecera: la lista de grupos o el mapa. Al cambiar de vista solo se repinta esto,
 * para que el selector se deslice sin volver a nacer (SPEC 3.22).
 * @param {'lista'|'mapa'} vista
 */
export function cuerpoInicio(vista) {
  if (vista === 'mapa') return pintaMapa();
  const gs = A.grupos();
  // El color de cada tarjeta sale de su posición en la lista completa, para que no cambie al archivar.
  const tarjetas = gs.map((g, i) => [g, i]).filter(([g]) => !A.archivado(g)).map(([g, i]) => tarjeta(g, i));
  const archivados = gs.map((g, i) => [g, i]).filter(([g]) => A.archivado(g)).map(([g, i]) => tarjeta(g, i));
  return `${tarjetas.join('') || `<p class="mut peq">${archivados.length ? 'Todos tus grupos están archivados.' : 'Sin grupos todavía. Crea el primero o únete con el enlace que te enviaron.'}</p>`}
    <div class="botones"><button class="btn pri" data-a="nuevo-grupo">Nuevo grupo</button><button class="btn" data-a="unirme">Unirme con enlace</button></div>
    ${gs.length ? '' : '<button class="btn fijo" data-a="demo">Ver un grupo de ejemplo</button>'}
    ${archivados.length ? `<div class="sec">Archivados</div>${archivados.join('')}` : ''}`;
}

/** ¿Hay mapa que enseñar? Hace falta haber entrado en algún grupo. */
export const hayMapa = () => A.grupos().some((g) => g.yo);

/** @param {'lista'|'mapa'} [vista] */
export function pintaInicio(vista = 'lista') {
  const mapa = vista === 'mapa' && hayMapa();
  // Sin burbuja de saldo (SPEC 3.22): el saldo sale en cada tarjeta y dentro del grupo. En su sitio, «Lista | Mapa».
  return `<div class="scroll junto inicio${mapa ? ' en-mapa' : ''}">
    <div class="fila entre"><div class="wm" aria-label="TrikiTown">Triki<span>Town</span></div><div class="fila">${botonTema()}<button class="round" data-a="ajustes" aria-label="Ajustes">${icono(I.ajustes)}</button></div></div>
    <div class="fila entre titular"><h1 class="titulo">Tus Tri<span class="acc">kis</span></h1>${hayMapa() ? selectorVista(mapa) : ''}</div>
    <div class="inicio-cuerpo" id="inicio-cuerpo">${cuerpoInicio(mapa ? 'mapa' : 'lista')}</div>
  </div>`;
}

/** Los dos tipos de Triki: cómo se llaman y qué los distingue, en una línea. */
const TIPOS = [
  ['viaje', 'Viaje o plan', 'Se cierra al acabar', 'M4 9h16v10H4zM9 9V6h6v3M4 13h16'],
  ['casa', 'Casa o recurrente', 'Se repite cada mes', 'M4 11l8-6 8 6M6 10v9h12v-9M10 19v-5h4v5'],
];

/** Paso 1 de «Nuevo grupo»: las dos tarjetas para elegir el tipo de Triki. */
const tarjetasTipo = (tipo) => `<div class="tipos" role="radiogroup" aria-label="Tipo de Triki">${TIPOS.map(([id, n, d, ic]) => `<button class="tipo${tipo === id ? ' on' : ''}" role="radio" aria-checked="${tipo === id}" data-a="ng-tipo" data-v="${id}">
    <span class="tipo-ic">${icono(ic)}</span><span class="t">${n}</span><span class="mut">${d}</span></button>`).join('')}</div>`;

/** Los dos puntos de arriba: en qué paso va. */
const puntos = (paso) => `<span class="pasos" aria-label="Paso ${paso} de 2"><i class="${paso === 1 ? 'on' : ''}"></i><i class="${paso === 2 ? 'on' : ''}"></i></span>`;

/**
 * «Nuevo grupo» en dos pasos. Paso 1: el tipo de Triki, el icono y el nombre, dónde y la moneda. Paso 2: quién está.
 * Crear es igual en los dos tipos: lo que se repite se elige al añadir cada gasto.
 * @param {{ paso: 1|2, tipo: 'viaje'|'casa', nombre: string, yo: string, otros: string[], icono: string|null, iconoAbierto: boolean, iconoCat?: string, pais: string, ciudad: string, donde: boolean, qPais: string }} N lo que lleva escrito y elegido
 * @param {{ avatar: string|null, cat: string, abierto: boolean }} AV el avatar de quien crea el grupo
 */
export function hojaNuevoGrupo(N, AV) {
  const cab = `<div class="grab"></div><div class="fila entre"><h1>Nuevo grupo</h1>${puntos(N.paso)}</div>`;
  if (N.paso !== 2) {
    return `${cab}
    ${tarjetasTipo(N.tipo)}
    <div class="yo"><button class="elige cuadro" data-a="ng-icono-abrir" aria-label="Elegir el icono del grupo" aria-expanded="${N.iconoAbierto}">${letraGrupo({ nombre: N.nombre || '?', icono: N.icono })}</button>
      <input class="inp" id="ng-nombre" aria-label="Nombre del grupo" placeholder="${N.tipo === 'casa' ? 'Nombre del grupo. Por ejemplo, Piso Lavapiés' : 'Nombre del grupo. Por ejemplo, Lisboa'}" maxlength="60" autocomplete="off" value="${esc(N.nombre)}"></div>
    ${N.iconoAbierto ? selectorIcono(N.icono, 'ng-icono', N.iconoCat) : ''}
    ${selectorLugar(N, misPaises())}
    ${selectorMoneda(N)}
    <button class="btn pri alto" data-a="ng-siguiente">Siguiente</button>`;
  }
  return `${cab}
    <button class="enlace" data-a="ng-atras">${icono(I.atras)}${esc(N.nombre.trim() || 'Paso 1')}</button>
    <div class="col"><div class="sec">Tú</div>
      <div class="yo"><button class="elige" data-a="av-abrir" aria-label="Elegir tu avatar" aria-expanded="${AV.abierto}">${avatar({ nombre: N.yo || '?', color: 1, avatar: AV.avatar, foto: AV.foto }, 44)}</button>
        <input class="inp" id="ng-yo" aria-label="Tu nombre" placeholder="Tu nombre" maxlength="30" autocomplete="off" value="${esc(N.yo)}"></div>
      ${AV.abierto ? selectorAvatar(AV) : '<p class="mut">Toca el círculo para elegir tu avatar.</p>'}</div>
    <div class="col"><div class="sec">Quién más está</div>
      ${N.otros.length ? `<div class="wrap">${N.otros.map((n, i) => `<button class="chip" data-a="quitar-persona" data-v="${i}" aria-label="Quitar a ${esc(n)}">${esc(n)}${icono(I.quitar)}</button>`).join('')}</div>` : ''}
      <div class="botones"><input class="inp" id="ng-persona" aria-label="Nombre de otra persona" placeholder="Añadir persona" maxlength="30" autocomplete="off"><button class="btn fijo" data-a="anadir-persona">Añadir</button></div>
    </div>
    <p class="mut">También pueden añadirse ellos después, entrando con el enlace del grupo.</p>
    <button class="btn pri alto" data-a="crear-grupo">Crear grupo</button>`;
}

export function hojaUnirme() {
  return `<div class="grab"></div><h1>Unirme con enlace</h1>
    <p class="mut peq">Pega el enlace que te han enviado.</p>
    <input class="inp" id="un-enlace" aria-label="Enlace del grupo" placeholder="Enlace del grupo" autocapitalize="off" autocomplete="off" spellcheck="false">
    <button class="btn pri alto" data-a="entrar-enlace">Entrar</button>`;
}
