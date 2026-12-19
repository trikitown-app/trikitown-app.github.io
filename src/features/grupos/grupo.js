// Pantalla de grupo: cabecera con el saldo propio, las cuatro pestañas, botón flotante y barra inferior.
import { rango } from '../../lib/fechas.js?v=0.9.21';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.21';
import { esc, icono, I, cls, cuantos, partido, letraGrupo } from '../../ui/html.js?v=0.9.21';
import { selectorIcono } from '../../lib/avatares.js?v=0.9.21';
import { tabGastos } from '../gastos/lista.js?v=0.9.21';
import { tabSaldos } from '../saldos/saldos.js?v=0.9.21';
import { tabGraficas } from '../graficas/graficas.js?v=0.9.21';
import { tabActividad } from '../actividad/actividad.js?v=0.9.21';
import * as A from '../../lib/almacen.js?v=0.9.21';
import { selectorLugar, selectorMoneda } from './lugar.js?v=0.9.21';
import { misPaises } from './mapa.js?v=0.9.21';
import { etiquetas } from './inicio.js?v=0.9.21';
import { txt } from '../../lib/idioma.js?v=0.9.21';

const PESTANAS = [
  ['gastos', txt('Gastos'), I.gastos, tabGastos],
  ['saldos', txt('Saldos'), I.saldos, tabSaldos],
  ['graficas', txt('Gráficas'), I.graficas, tabGraficas],
  ['actividad', txt('Actividad'), I.actividad, tabActividad],
];

export function pintaGrupo(g, k, V) {
  const [, titulo, , pinta] = PESTANAS.find((p) => p[0] === V.pestana) ?? PESTANAS[0];
  const mio = k.saldo[g.yo] ?? 0;
  const fechas = k.vivos.map((x) => x.fecha).sort();
  const sub = [fechas.length ? rango(fechas[0], fechas.at(-1)) : null, cuantos(g.miembros.length, 'persona', 'personas')].filter(Boolean).join(' · ');
  const pendientes = k.vivos.some((x) => x.revision);
  const cabecera = V.pestana === 'gastos'
    ? `<div class="centro heroe"><div class="peq t mut">${mio ? txt('Tu saldo') : txt('Estás en paz')}</div>
        <div class="big saldo halo ${cls(mio)}" data-a="saldo-arriba" style="--c:var(${mio > 0 ? '--pos' : mio < 0 ? '--neg' : '--acc'})" data-count="${Math.abs(mio)}" data-signo="${mio > 0 ? '+' : mio < 0 ? '−' : ''}" data-partido>${partido(conSigno(mio))}</div>
        <div class="mut peq">${txt('Total del grupo {importe} · Tu parte {importe2}', { importe: formato(k.total), importe2: formato(k.parte[g.yo] ?? 0) })}</div>
        <div class="acciones">
          <button data-a="buscar" aria-expanded="${V.buscando || V.q ? 'true' : 'false'}"><span>${icono(I.buscar)}</span>${txt('Buscar')}</button>
          <button data-a="invitar"><span>${icono(I.invitar)}</span>${txt('Invitar')}</button>
          <button data-a="persona" data-v="${g.yo}" aria-label="${txt('Yo: mi ficha')}"><span>${icono(I.persona)}</span>${txt('Yo')}</button>
        </div></div>`
    : `<h1 class="titulo">${titulo}</h1>`;
  const gastos = V.pestana === 'gastos';
  // En Gastos, al bajar, la cifra del saldo sube y se posa en la cabecera (SPEC 3.2, ui/saldo-arriba.js).
  return `<div class="scroll con-nav${gastos ? ' con-cielo con-viaja' : ''}">
      ${gastos ? '<canvas class="cielo" aria-hidden="true"></canvas><div class="velo" aria-hidden="true"><i></i></div>' : ''}
      <div class="fila cab"><button class="round" data-a="atras" aria-label="${txt('Volver a inicio')}">${icono(I.atras)}</button><div class="g"><h1>${esc(g.nombre)}</h1><div class="mut">${etiquetas(g)}${sub}</div></div>${gastos ? `<button class="saldo-mini ${cls(mio)}" data-a="saldo-arriba" style="--c:var(${mio > 0 ? '--pos' : mio < 0 ? '--neg' : '--acc'})" aria-label="${txt('Volver arriba')}" tabindex="-1">${esc(conSigno(mio))}</button>` : ''}<button class="round" data-a="opciones" aria-label="${txt('Opciones del grupo')}">${icono(I.opciones)}</button><button class="round" data-a="ajustes" aria-label="${txt('Ajustes')}">${icono(I.ajustes)}</button></div>
      ${V.pestana === 'gastos' ? aviso(g) : ''}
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
    mio && !ejemplo ? atajo('editar-grupo', I.editar, txt('Editar')) : '',
    A.conGastos(g) ? atajo('exportar', I.excel, txt('Excel')) : '',
  ].join('');
  // Eliminar o salir, solo con el grupo archivado (SPEC 3.19): quien lo creó lo borra para todos; el resto sale.
  const fuera = !archivado || ejemplo ? '' : mio
    ? fila('eliminar-grupo', I.borrar, txt('Eliminar para todos'), txt('Se borra el grupo y sus gastos para todo el mundo.'), 'aviso')
    : fila('salir-grupo', I.atras, txt('Salir del grupo'), txt('Dejas de verlo; el resto sigue igual.'), 'aviso');
  return `<div class="grab"></div><h1 class="op-tit">${esc(g.nombre)}</h1>
    <div class="op-atajos">${atajos}</div>
    <div class="op-filas">${archivado
      ? fila('desarchivar', I.archivar, txt('Desarchivar'), txt('Vuelve a contar en tu saldo total y en tus deudas.'))
      : fila('archivar', I.archivar, txt('Archivar'), txt('Saldado para ti, no para el resto. Vuelve con un gasto nuevo.'))}
    ${ejemplo ? fila('quitar-ejemplo', I.quitar, txt('Quitar el ejemplo'), txt('Borra este grupo de prueba de tu móvil.'), 'aviso') : ''}${fuera}</div>`;
}

/**
 * Panel para cambiar el nombre, el icono y el lugar del grupo (SPEC 3.19 y 3.21).
 * @param {{ nombre: string, icono: string|null, pais: string, ciudad: string, donde: boolean, qPais: string }} ED lo que lleva escrito y elegido
 * @param {number} i puesto del grupo en Inicio, para que el recuadro tenga su mismo color
 */
export function hojaEditarGrupo(ED, i) {
  return `<div class="grab"></div><h1>${txt('Nombre, icono y lugar')}</h1>
    <div class="yo">${letraGrupo({ nombre: ED.nombre || '?', icono: ED.icono }, i)}
      <input class="inp" id="eg-nombre" aria-label="${txt('Nombre del grupo')}" placeholder="${txt('Nombre del grupo')}" maxlength="60" autocomplete="off" value="${esc(ED.nombre)}"></div>
    <div class="col"><div class="sec">${txt('Icono')}</div>${selectorIcono(ED.icono, 'eg-icono', ED.iconoCat)}</div>
    ${selectorLugar(ED, misPaises())}
    ${selectorMoneda(ED)}
    <p class="mut">${txt('Lo verán así todas las personas del grupo.')}</p>
    <button class="btn pri alto" data-a="guardar-grupo">${txt('Guardar')}</button>`;
}

/**
 * Botones de la confirmación de eliminar o salir. Si el grupo está en el mapa, dos opciones (SPEC 3.22):
 * quitarlo solo de la lista (el viaje queda en mi mapa) o de la lista y del mapa.
 */
function botonesFuera(g, accion, texto) {
  if (!A.lugarDe(g)) return `<div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn peligro" data-a="${accion}" data-v="todo">${texto}</button></div>`;
  return `<div class="col fuera-opciones">
      <button class="btn peligro alto" data-a="${accion}" data-v="lista">${txt('Eliminar de la lista')}</button>
      <p class="mut centro">${txt('El viaje sigue en tu mapa con lo que gastaste. Solo lo ves tú.')}</p>
      <button class="btn alto rojo" data-a="${accion}" data-v="todo">${txt('Eliminar de la lista y del mapa')}</button>
      <button class="btn alto" data-a="cerrar">${txt('Cancelar')}</button></div>`;
}

/** Confirmación de eliminar el grupo para todos. No tiene Deshacer. */
export function hojaEliminarGrupo(g) {
  return `<div class="grab"></div><h1>${txt('¿Eliminar «{nombre}» para todos?', { nombre: esc(g.nombre) })}</h1>
    <p class="mut peq">${txt('Se borran el grupo, sus gastos, sus saldos y sus fotos para {x}. No se puede deshacer.', { x: g.miembros.length > 1 ? `las ${g.miembros.length} personas` : 'todo el mundo' })}</p>
    ${botonesFuera(g, 'eliminar-grupo-si', txt('Eliminar grupo'))}`;
}

/** Confirmación de salir del grupo. */
export function hojaSalirGrupo(g) {
  return `<div class="grab"></div><h1>${txt('¿Salir de «{nombre}»?', { nombre: esc(g.nombre) })}</h1>
    <p class="mut peq">${txt('Desaparece de tus dispositivos. El grupo, sus gastos y tu nombre siguen para los demás. Para volver necesitas el enlace del grupo.')}</p>
    ${botonesFuera(g, 'salir-grupo-si', txt('Salir del grupo'))}`;
}
