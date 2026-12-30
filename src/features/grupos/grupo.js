// Pantalla de grupo: cabecera con el saldo propio, las cuatro pestañas, botón flotante y barra inferior.
import { rango } from '../../lib/fechas.js?v=0.9.55';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.55';
import { esc, avatar, icono, I, cls, cuantos, partido, midePartido, conMedida, letraGrupo } from '../../ui/html.js?v=0.9.55';
import { selectorIcono } from '../../lib/avatares.js?v=0.9.55';
import { tabGastos } from '../gastos/lista.js?v=0.9.55';
import { tabSaldos } from '../saldos/saldos.js?v=0.9.55';
import { tabGraficas } from '../graficas/graficas.js?v=0.9.55';
import { tabActividad } from '../actividad/actividad.js?v=0.9.55';
import * as A from '../../lib/almacen.js?v=0.9.55';
import { selectorDestinos, selectorMoneda } from './lugar.js?v=0.9.55';
import { misPaises } from './mapa.js?v=0.9.55';
import { etiquetas, filasPersonas } from './inicio.js?v=0.9.55';
import { txt } from '../../lib/idioma.js?v=0.9.55';

const PESTANAS = [
  ['gastos', txt('Gastos'), I.gastos, tabGastos],
  ['saldos', txt('Saldos'), I.saldos, tabSaldos],
  ['graficas', txt('Gráficas'), I.graficas, tabGraficas],
  ['actividad', txt('Actividad'), I.actividad, tabActividad],
];

export function pintaGrupo(g, k, V) {
  const [, titulo, , pinta] = PESTANAS.find((p) => p[0] === V.pestana) ?? PESTANAS[0];
  const gastos = V.pestana === 'gastos';
  const mio = k.saldo[g.yo] ?? 0;
  const fechas = k.vivos.map((x) => x.fecha).sort();
  // En Gastos el nombre va centrado entre los botones: con etiqueta (Ejemplo, Casa…) solo caben las fechas.
  const sub = [fechas.length ? rango(fechas[0], fechas.at(-1)) : null, gastos && etiquetas(g) ? null : cuantos(g.miembros.length, 'persona', 'personas')].filter(Boolean).map((t, i) => `<span>${i ? '&nbsp;· ' : ''}${t}</span>`).join('');
  const pendientes = k.vivos.some((x) => x.revision);
  const cabecera = gastos
    ? `<div class="centro heroe"><div class="peq t mut">${mio ? txt('Tu saldo') : txt('Estás en paz')}</div>
        <div class="big saldo halo cabe ${cls(mio)}${conSigno(mio).length > 13 ? ' largo' : ''}" data-a="saldo-arriba" style="--c:var(${mio > 0 ? '--pos' : mio < 0 ? '--neg' : '--acc'});${conMedida(midePartido(conSigno(mio)))}" data-count="${Math.abs(mio)}" data-signo="${mio > 0 ? '+' : mio < 0 ? '−' : ''}" data-partido>${partido(conSigno(mio))}</div>
        <div class="mut linea-yo"><span>${txt('Total')} <b>${formato(k.total)}</b></span>
          <button data-a="persona" data-v="${g.yo}">${avatar(A.miembro(g, g.yo), 28)}${txt('Mi ficha')}${icono(I.sig)}</button></div></div>`
    : `<h1 class="titulo">${titulo}</h1>`;
  const boton = (accion, nombre, dibujo) => `<button class="round" data-a="${accion}" aria-label="${nombre}">${icono(dibujo)}</button>`;
  const opciones = boton('opciones', txt('Opciones del grupo'), I.opciones);
  // En Gastos, al bajar, la cifra del saldo sube y se posa en la cabecera (SPEC 3.2, ui/saldo-arriba.js).
  return `<div class="scroll con-nav${gastos ? ' con-cielo con-viaja' : ''}">
      ${gastos ? '<canvas class="cielo" aria-hidden="true"></canvas><div class="velo" aria-hidden="true"><i></i></div>' : ''}
      <div class="fila cab"><button class="round" data-a="atras" aria-label="${txt('Volver a inicio')}">${icono(I.atras)}</button><div class="g"><h1 class="dos-lineas">${esc(g.nombre)}</h1><div class="mut sub-cab">${etiquetas(g)}${sub}</div></div>${gastos ? `<button class="saldo-mini ${cls(mio)}" data-a="saldo-arriba" style="--c:var(${mio > 0 ? '--pos' : mio < 0 ? '--neg' : '--acc'})" aria-label="${txt('Volver arriba')}" tabindex="-1">${esc(conSigno(mio))}</button>` : ''}${gastos ? boton('invitar', txt('Invitar'), I.invitar) + opciones : opciones + boton('ajustes', txt('Ajustes'), I.ajustes)}</div>
      ${gastos ? aviso(g) : ''}
      ${cabecera}
      ${pinta(g, k, V)}
    </div>
    <button class="fab" data-a="nuevo" aria-label="${txt('Añadir gasto')}">${icono(I.mas)}</button>
    <nav class="nav" aria-label="${txt('Secciones del grupo')}"><i class="ind" style="--a:${Math.max(0, PESTANAS.findIndex((p) => p[0] === V.pestana)) * 100}%;--de:${Math.max(0, PESTANAS.findIndex((p) => p[0] === (V.antes ?? V.pestana))) * 100}%"></i>${PESTANAS.map(([id, nombre, d]) => `<button class="${V.pestana === id ? 'on' : ''}" data-a="pestana" data-v="${id}"${V.pestana === id ? ' aria-current="page"' : ''}>${icono(d)}${nombre}${id === 'actividad' && pendientes ? `<i class="dot" aria-label="${txt('Hay revisiones pendientes')}"></i>` : ''}</button>`).join('')}</nav>`;
}

/** Aviso arriba en Gastos: grupo de ejemplo o archivado, con su acción a mano. */
function aviso(g) {
  if (A.esEjemplo(g)) return `<div class="card nota"><p class="mut peq">${txt('Grupo de ejemplo con datos inventados. Solo está en este móvil.')}</p><button class="chip" data-a="quitar-ejemplo">${txt('Quitar')}</button></div>`;
  if (A.archivado(g)) return `<div class="card nota"><p class="mut peq">${txt('Archivado: ya no cuenta en tu saldo. El resto del grupo lo sigue viendo igual.')}</p><button class="chip" data-a="desarchivar">${txt('Desarchivar')}</button></div>`;
  return '';
}

/**
 * Panel de opciones del grupo (botón ⋯). Desde el 18/12/2026, en cuadrícula: arriba los atajos con icono grande
 * (Compartir, Editar, Excel) y debajo, en filas con su explicación, lo que cambia el estado del grupo.
 * Sin «Cancelar»: se cierra deslizando o tocando fuera, como el resto de paneles.
 */
export function hojaOpciones(g) {
  const archivado = A.archivado(g);
  const ejemplo = A.esEjemplo(g);
  const mio = A.soyCreador(g);
  const atajo = (accion, ic, texto) => `<button class="op-atajo" data-a="${accion}"><span class="op-ic">${icono(ic)}</span><span>${texto}</span></button>`;
  const fila = (accion, ic, texto, nota, clase = '') => `<button class="op-fila ${clase}" data-a="${accion}"><span class="op-ic">${icono(ic)}</span><span class="g"><b>${texto}</b><span>${nota}</span></span>${icono(I.sig)}</button>`;
  const atajos = [
    atajo('invitar', I.invitar, txt('Compartir')),
    ejemplo ? '' : mio ? atajo('editar-grupo', I.editar, txt('Editar')) : atajo('editar-grupo', I.gente, txt('Personas')),
    A.conGastos(g) ? atajo('exportar', I.excel, txt('Excel')) : '',
  ].join('');
  // Eliminar o salir, solo con el grupo archivado (SPEC 3.19): quien lo creó lo borra para todos; el resto sale.
  const fuera = !archivado || ejemplo ? '' : mio
    ? fila('eliminar-grupo', I.borrar, txt('Eliminar para todos'), txt('Se borra el grupo y sus gastos para todo el mundo.'), 'aviso')
    : fila('salir-grupo', I.atras, txt('Salir del grupo'), txt('Dejas de verlo; el resto sigue igual.'), 'aviso');
  // Lo mismo que al final de Saldos, más a mano (SPEC 3.45): solo en viajes con gastos.
  const alMapa = !A.esViaje(g) || !A.conGastos(g) ? '' : A.miMapa(g)
    ? fila('mi-mapa', I.lugar, txt('Editar en mi mapa'), txt('Cambia las ciudades o su orden.'), 'mapa')
    : fila('mi-mapa', I.lugar, txt('Llevar a mi mapa'), archivado ? txt('Sus ciudades en orden y lo que gastaste tú.') : txt('Mejor cuando termine el viaje: así salen todas las ciudades.'), 'mapa');
  return `<div class="grab"></div><h1 class="op-tit">${esc(g.nombre)}</h1>
    <div class="op-atajos">${atajos}</div>
    <div class="op-filas">${alMapa}${fila('ajustes', I.ajustes, txt('Ajustes'), txt('Tu perfil, tema, avisos y cuenta.'))}${archivado
      ? fila('desarchivar', I.archivar, txt('Desarchivar'), txt('Vuelve a contar en tu saldo total y en tus deudas.'))
      : fila('archivar', I.archivar, txt('Archivar'), txt('Saldado para ti, no para el resto. Vuelve con un gasto nuevo.'))}
    ${ejemplo ? fila('quitar-ejemplo', I.quitar, txt('Quitar el ejemplo'), txt('Borra este grupo de prueba de tu móvil.'), 'aviso') : ''}${fuera}</div>`;
}

/**
 * Panel para cambiar el nombre, el icono y, en un viaje, los destinos del grupo, y para añadir personas a mano (SPEC 3.19 y 3.37).
 * Quien no lo creó solo ve las personas: el resto del grupo no lo puede cambiar.
 * @param {{ mio: boolean, estan: string[], otros: string[], anade?: boolean, nombre: string, icono: string|null, tipo: 'viaje'|'plan'|'casa', destinos: string[], donde: boolean, qPais: string }} ED lo que lleva escrito y elegido
 * @param {number} i puesto del grupo en Inicio, para que el recuadro tenga su mismo color
 */
export function hojaEditarGrupo(ED, i) {
  const viaje = ED.tipo === 'viaje';
  const gente = `<div class="ng-gente"><div class="ng-fila eg-estan"><span class="av av-28 ng-mas" aria-hidden="true">${icono(I.gente)}</span><span>${ED.estan.map(esc).join(', ')}</span></div>
        ${filasPersonas(ED, ED.estan.length)}</div>
      ${ED.otros.length || ED.anade ? `<p class="mut peq ng-nota">${ED.tipo === 'casa' ? txt('Entran en los gastos nuevos. Los de antes y los fijos no cambian.') : txt('Entran en los gastos nuevos. Los de antes no cambian.')}</p>` : ''}`;
  const guardar = `<div class="ng-pie"><button class="btn pri alto" data-a="guardar-grupo">${txt('Guardar')}</button></div>`;
  if (!ED.mio) return `<div class="grab"></div><h1>${txt('Quién está')}</h1><div class="col">${gente}</div>${guardar}`;
  return `<div class="grab"></div><h1>${txt('Editar Triki')}</h1>
    <div class="yo">${letraGrupo({ nombre: ED.nombre || '?', icono: ED.icono }, i)}
      <input class="inp" id="eg-nombre" aria-label="${txt('Nombre del grupo')}" placeholder="${txt('Nombre del grupo')}" maxlength="60" autocomplete="off" value="${esc(ED.nombre)}"></div>
    <div class="col"><div class="sec">${txt('Quién está')}</div>
      ${gente}</div>
    <div class="col"><div class="sec">${txt('Icono')}</div>${selectorIcono(ED.icono, 'eg-icono', ED.iconoCat)}</div>
    ${viaje ? selectorDestinos(ED, misPaises()) : ''}
    ${selectorMoneda(ED)}
    <p class="mut">${txt('Lo verán así todas las personas del grupo.')}</p>
    ${guardar}`;
}

/**
 * Lo que va debajo de la pregunta al eliminar o salir. Si el viaje está en mi mapa, avisa de lo que se pierde y deja elegir si sigue allí (SPEC 3.43).
 * @param {boolean} sale sale del grupo en vez de eliminarlo
 */
function botonesFuera(g, accion, texto, sale = false) {
  if (!A.miMapa(g)) return `<div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn peligro" data-a="${accion}" data-v="todo">${texto}</button></div>`;
  return `<p class="pierdes">${icono(I.lugar)}<span>${txt('Está en tu mapa. Perderás los nombres de tus gastos: restaurantes, hoteles, visitas…')}</span></p>
    <div class="col fuera-opciones">
      <button class="btn peligro alto" data-a="${accion}" data-v="lista">${sale ? txt('Salir y dejarlo en el mapa') : txt('Eliminar y dejarlo en el mapa')}</button>
      <p class="mut centro">${txt('Quedan las ciudades y lo que gastaste en cada una. Solo lo ves tú.')}</p>
      <button class="btn alto rojo" data-a="${accion}" data-v="todo">${sale ? txt('Salir y quitarlo del mapa') : txt('Eliminar también del mapa')}</button>
      <button class="btn alto" data-a="cerrar">${txt('Dejarlo archivado')}</button>
      <p class="mut centro">${txt('Así no pierdes nada.')}</p></div>`;
}

/** Confirmación de eliminar el grupo para todos. No tiene Deshacer. */
export function hojaEliminarGrupo(g) {
  return `<div class="grab"></div><h1>${txt('¿Eliminar «{nombre}» para todos?', { nombre: esc(g.nombre) })}</h1>
    <p class="mut peq">${g.miembros.length > 1 ? txt('Se borran el grupo, sus gastos, sus saldos y sus fotos para las {n} personas. No se puede deshacer.', { n: g.miembros.length }) : txt('Se borran el grupo, sus gastos, sus saldos y sus fotos. No se puede deshacer.')}</p>
    ${botonesFuera(g, 'eliminar-grupo-si', txt('Eliminar grupo'))}`;
}

/** Confirmación de salir del grupo. */
export function hojaSalirGrupo(g) {
  return `<div class="grab"></div><h1>${txt('¿Salir de «{nombre}»?', { nombre: esc(g.nombre) })}</h1>
    <p class="mut peq">${txt('Desaparece de tus dispositivos. El grupo, sus gastos y tu nombre siguen para los demás. Para volver necesitas el enlace del grupo.')}</p>
    ${botonesFuera(g, 'salir-grupo-si', txt('Salir del grupo'), true)}`;
}
