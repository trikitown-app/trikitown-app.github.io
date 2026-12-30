// Ajustes: perfil, cuenta, apariencia y datos de este dispositivo.
import * as A from '../../lib/almacen.js?v=0.9.56';
import { esc, avatar, icono, I } from '../../ui/html.js?v=0.9.56';
import { selectorAvatar } from '../../lib/avatares.js?v=0.9.56';
import { instalada, esIOS } from '../instalar/instalar.js?v=0.9.56';
import * as Av from '../../lib/avisos.js?v=0.9.56';
import * as Ub from '../../lib/ubicacion.js?v=0.9.56';
import { textoNegado } from '../gastos/ciudad.js?v=0.9.56';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.56';
import { MONEDAS, buscaMonedas, etiquetaMoneda } from '../../domain/monedas.js?v=0.9.56';
import { filasMoneda, selectorMonedas } from '../../ui/monedas.js?v=0.9.56';
import { esApp, esAppAndroid, WEB, hayActualizaciones } from '../../lib/plataforma.js?v=0.9.56';
import { txt, elegido } from '../../lib/idioma.js?v=0.9.56';

export const VERSION = '0.9.56';
/** Cuánto color lleva el halo: valor de --glow en tokens.css para cada opción. */
export const TEMAS = [['oscuro', txt('Oscuro')], ['claro', txt('Claro')], ['auto', txt('Auto')]];

/** Selector fino (SPEC 3.20): opciones pegadas; el relleno morado se coloca con data-i y se desliza por CSS. */
const selector = (accion, lista, elegido, nombre) => {
  const i = Math.max(0, lista.findIndex(([v]) => v === elegido));
  return `<div class="seg" role="group" aria-label="${nombre}" data-n="${lista.length}" data-i="${i}"><i></i>${lista.map(([v, n], k) => `<button class="${k === i ? 'on' : ''}" data-a="${accion}" data-v="${v}" aria-pressed="${k === i}">${n}</button>`).join('')}</div>`;
};
const SI_NO = [['si', txt('Sí')], ['no', txt('No')]];
/** Idioma (cada uno en su lengua, para encontrarlo aunque no entiendas el otro). «Auto» sigue al del móvil. */
const IDIOMAS = [['auto', txt('Auto')], ['es', 'Español'], ['en', 'English']];
/** Fila de un ajuste: nombre a la izquierda y selector a la derecha. */
const ajuste = (nombre, accion, lista, elegido) => `<div class="row aj"><span class="g">${nombre}</span>${selector(accion, lista, elegido, nombre)}</div>`;
/** Fila que lleva a otro sitio: texto, valor en gris y flecha. */
const enlace = (nombre, accion, valor = '', clase = '') =>
  `<button class="row aj ${clase}" data-a="${accion}"><span class="g">${nombre}</span>${valor ? `<span class="mut peq corta">${valor}</span>` : ''}${icono(I.sig)}</button>`;

/** «Tu moneda» (SPEC 3.25): con la que nacen tus grupos y en la que suma el mapa. Por defecto, el euro. */
export const miMoneda = () => (MONEDAS[A.ajuste('miMoneda')] ? A.ajuste('miMoneda') : 'EUR');

/** Las monedas para elegir la tuya, filtradas por lo buscado; la elegida, primero y marcada. */
export function listaTuMoneda(q = '') {
  const actual = miMoneda();
  const l = buscaMonedas(q);
  return filasMoneda(l.includes(actual) ? [actual, ...l.filter((m) => m !== actual)] : l, actual, 'aj-moneda-es');
}

/** La caja de monedas de «Tu moneda»: sin buscar o con el buscador abierto. */
export const cajaTuMoneda = (busca = false) => selectorMonedas({ id: 'aj-monedas', prefijo: 'aj', filas: listaTuMoneda(), busca });

/** Panel para elegir «Tu moneda». */
export function hojaTuMoneda() {
  return `<div class="grab"></div><h1>${txt('Tu moneda')}</h1>
    <p class="mut peq">${txt('Tus grupos nuevos nacen en esta moneda y el mapa suma en ella. Los gastos se pueden apuntar en cualquier otra: se pasan al cambio del día.')}</p>
    ${cajaTuMoneda()}`;
}

/** Lo que dice la fila «Cuenta». */
function estadoCuenta() {
  const n = A.nube();
  if (!n.activa) return txt('Sin conexión');
  return !n.usuario || n.usuario.anonimo ? txt('Invitado') : esc(n.usuario.correo ?? txt('Con cuenta'));
}

/** Panel de la cuenta (SPEC 7 y 3.20). */
export function hojaCuenta() {
  const n = A.nube();
  if (!n.activa) return `<div class="grab"></div><h1>${txt('Tu cuenta')}</h1><p class="mut peq">${txt('No hay conexión con el servidor de cuentas.')}</p>`;
  const estado = n.rechazado ? txt('«{grupo}» no se puede subir: tiene demasiados gastos. Lo demás está guardado.', { grupo: esc(n.rechazado) }) : n.fallo ? txt('Sin conexión: los cambios se subirán al volver.') : n.pendiente ? txt('Subiendo cambios…') : txt('Todo guardado.');
  if (!n.usuario || n.usuario.anonimo) {
    return `<div class="grab"></div><h1>${txt('Estás como invitado')}</h1>
      <p class="mut peq">${txt('Tus grupos se guardan, pero solo puedes abrirlos desde este dispositivo. Con una cuenta los tienes en cualquiera y no los pierdes si cambias de móvil.')}</p>
      <button class="btn pri fijo" data-a="acceso">${txt('Entrar o crear cuenta')}</button><p class="mut centro">${estado}</p>`;
  }
  return `<div class="grab"></div><h1>${txt('Tu cuenta')}</h1><p class="mut peq">${esc(n.usuario.correo ?? '')} · ${estado}</p>
    <div class="botones"><input class="inp" id="aj-clave" type="password" autocomplete="new-password" aria-label="${txt('Contraseña nueva')}" placeholder="${txt('Contraseña nueva')}" minlength="8" maxlength="72"><button class="btn fijo" data-a="cambiar-clave">${txt('Cambiar')}</button></div>
    <p class="mut">${txt('Mínimo 8 caracteres. Nadie puede ver tu contraseña, tampoco quien lleva la app.')}</p>
    <button class="btn fijo" data-a="salir">${txt('Cerrar sesión')}</button>
    <button class="btn fijo aviso" data-a="borrar-cuenta">${txt('Borrar mi cuenta')}</button>`;
}

/**
 * Panel del perfil: nombre y avatar que se proponen al crear un grupo o al entrar en uno.
 * Arriba, la foto de perfil (SPEC 3.24): una para todos los Trikis; el móvil ofrece cámara o fototeca.
 */
export function hojaPerfil(AV) {
  const foto = AV.subiendo
    ? `<button class="btn" disabled>${txt('Subiendo la foto…')}</button>`
    : `<label class="btn elige-foto">${icono(I.camara)}${AV.foto ? txt('Cambiar la foto') : txt('Usar una foto')}<input type="file" accept="image/*" id="aj-foto-in" class="oculto"></label>
      ${AV.foto ? `<button class="btn rojo" data-a="aj-foto-quita">${txt('Quitar foto')}</button>` : ''}`;
  return `<div class="grab"></div><h1>${txt('Tu perfil')}</h1>
    <div class="yo"><span class="elige">${avatar({ nombre: AV.nombre || '?', color: 1, avatar: AV.avatar, foto: AV.foto }, 44)}</span>
      <input class="inp" id="aj-nombre" autocorrect="off" spellcheck="false" aria-label="${txt('Tu nombre')}" placeholder="${txt('Tu nombre')}" maxlength="30" autocomplete="off" value="${esc(AV.nombre)}"><button class="btn pri fijo" data-a="aj-nombre">${txt('Guardar')}</button></div>
    <div class="botones">${foto}</div>
    <p class="mut">${AV.foto ? txt('Tu foto sale en todos tus Trikis y solo la ven quienes comparten alguno contigo. Si la quitas, vuelve tu avatar.') : txt('Una foto sale en todos tus Trikis y solo la ven quienes comparten alguno contigo.')} ${txt('El avatar también sale en todos. El nombre se propone al crear un grupo o al entrar en uno.')}</p>
    ${selectorAvatar(AV)}`;
}

/** Ejemplo de aviso para cada formato (importes en céntimos), con el mismo texto que manda el servidor. */
const EJEMPLO = { grupo: txt('Viaje a Lisboa'), quien: 'Ana', concepto: txt('Cena'), importe: 6000, saldo: -2000 };
/** Vista previa de cómo llega el aviso en el formato elegido. */
function vistaAviso(f) {
  const e = EJEMPLO;
  const texto = f === 'saldo'
    ? txt('{concepto}: {importe} · Tu saldo: {importe2}', { concepto: e.concepto, importe: formato(e.importe, miMoneda()), importe2: conSigno(e.saldo, miMoneda()) })
    : `${e.quien} ${txt('añadió «{concepto}» · {importe}', { concepto: e.concepto, importe: formato(e.importe, miMoneda()) })}<br>${txt('Tu saldo: {importe}', { importe: conSigno(e.saldo, miMoneda()) })}`;
  return `<div class="noti"><img src="iconos/icono-192.png" alt="" width="38" height="38">
    <div class="noti-c"><div class="noti-cab"><b>${e.grupo}</b><span>${txt('ahora')}</span></div><p>${texto}</p></div></div>`;
}

const ABRIR_AJUSTES = esAppAndroid ? txt('Abrir los ajustes del móvil') : txt('Abrir Ajustes del iPhone');

/** Avisos al móvil (SPEC 3.12): activar, apagar y formato. */
function avisos() {
  const nota = (texto, extra = '') => `<div class="card"><p class="mut peq nota-aj">${texto}</p>${extra}</div>`;
  if (!Av.hay) {
    return esIOS && !instalada()
      ? nota(txt('En iPhone los avisos llegan con la app en la pantalla de inicio.'), enlace(txt('Instalar la app'), 'guia'))
      : nota(esApp ? txt('Actualiza la app para recibir avisos.') : txt('Este navegador no permite avisos.'));
  }
  if (Av.permiso() === 'denied') return nota(txt('Has bloqueado los avisos de TrikiTown. Puedes permitirlos en los ajustes del móvil, en Notificaciones.'), Av.hayAjustes() ? enlace(ABRIR_AJUSTES, 'aj-iphone') : '');
  const on = A.ajuste('avisos') === true && Av.permiso() === 'granted';
  const f = A.ajuste('formatoAvisos') ?? 'completa';
  return `<div class="card">${ajuste(txt('Gastos y pagos'), 'aj-avisos', SI_NO, on ? 'si' : 'no')}
    ${on ? `${ajuste(txt('Formato'), 'aj-formato', Av.FORMATOS.map(([v, n]) => [v, n]), f)}<div id="aj-vista">${vistaAviso(f)}</div>` : ''}</div>`;
}

/** Vista previa del aviso, para cambiarla sin repintar la pantalla. */
export const vistaFormato = vistaAviso;

/** «Viajes» (SPEC 3.35): apuntar la ciudad al guardar un gasto. No sale donde no se puede saber (la app 1.0 de iPhone). */
function viajes() {
  if (!Ub.hay) return '';
  const negado = Ub.permiso() === 'denied';
  const si = A.ajuste('ubicacion') !== false && (Ub.permiso() === 'granted' || A.ajuste('ubicacionDijo') === 'si');
  return `<div class="col"><div class="sec">${txt('Viajes')}</div>
      <div class="card">${negado ? '' : ajuste(txt('Apuntar la ciudad'), 'aj-ubicacion', SI_NO, si ? 'si' : 'no')}
        <p class="mut nota-aj">${negado ? textoNegado() : txt('Al guardar un gasto en un viaje, la app mira en qué ciudad estás y la apunta. Nunca el punto exacto.')}</p>
        ${negado && Ub.puedeAjustes ? enlace(ABRIR_AJUSTES, 'aj-ub-iphone') : ''}</div></div>`;
}

/** «App» (SPEC 3.33): solo en la app de iPhone que se actualiza sola. Encendido por defecto. */
function app() {
  if (!hayActualizaciones()) return '';
  return `<div class="col"><div class="sec">${txt('App')}</div>
      <div class="card">${ajuste(txt('Actualizar la app sola'), 'aj-actualiza', SI_NO, A.ajuste('actualiza') === false ? 'no' : 'si')}
        <p class="mut nota-aj">${txt('Las mejoras llegan solas al abrir la app. Las que necesitan algo nuevo del iPhone llegan con la App Store.')}</p></div></div>`;
}

/** @param {{ avatar: string|null, cat: string, abierto: boolean, nombre: string }} AV el perfil que se está editando */
export function pintaAjustes(AV) {
  const tema = A.ajuste('tema') ?? 'oscuro';
  const vibra = A.ajuste('vibra') === false ? 'no' : 'si';
  const uso = A.ajuste('uso') === false ? 'no' : 'si';
  return `<div class="scroll">
    <div class="fila"><button class="round" data-a="atras" aria-label="${txt('Volver')}">${icono(I.atras)}</button><h1 class="titulo">${txt('Ajustes')}</h1></div>
    <div class="col"><div class="sec">${txt('Tú')}</div>
      <div class="card"><button class="row aj" data-a="aj-perfil">${avatar({ nombre: AV.nombre || '?', color: 1, avatar: AV.avatar, foto: AV.foto }, 30)}<span class="g corta">${esc(AV.nombre) || txt('Tu nombre')}</span><span class="mut peq">${txt('Editar')}</span>${icono(I.sig)}</button>
        ${enlace(txt('Cuenta'), 'aj-cuenta', estadoCuenta())}</div></div>
    <div class="col"><div class="sec">${txt('Apariencia')}</div>
      <div class="card">${ajuste(txt('Tema'), 'aj-tema', TEMAS, tema)}${ajuste(txt('Vibración'), 'aj-vibra', SI_NO, vibra)}${ajuste(txt('Idioma'), 'aj-idioma', IDIOMAS, elegido() ?? 'auto')}${enlace(txt('Tu moneda'), 'aj-moneda', esc(etiquetaMoneda(miMoneda())))}</div></div>
    <div class="col"><div class="sec">${txt('Avisos')}</div>${avisos()}</div>
    ${viajes()}
    ${app()}
    <div class="col"><div class="sec">${txt('Mejoras')}</div>
      <div class="card">${enlace(txt('Cajón de sugerencias'), 'sugiere')}${ajuste(txt('Ayudar a mejorar la app'), 'aj-uso', SI_NO, uso)}
        <p class="mut nota-aj">${txt('Anónimo: cuenta qué pantallas y funciones se usan. Nunca quién, ni grupos, nombres o importes.')}</p></div></div>
    <div class="col"><div class="sec">${txt('Datos')}</div>
      <div class="card">${instalada() || (esIOS && !Av.hay) ? '' : enlace(txt('Instalar la app en el móvil'), 'guia')}
        ${enlace(txt('Ver los ejemplos'), 'demo')}
        ${enlace(txt('Ver un mapa de ejemplo'), 'mapa-ejemplo')}
        <a class="row aj" href="${esApp ? WEB : ''}${txt('privacidad.html')}"><span class="g">${txt('Política de privacidad')}</span>${icono(I.sig)}</a>
        ${enlace(txt('Borrar los datos de este dispositivo'), 'borrar-datos', '', 'rojo')}</div></div>
    <p class="mut centro">${'TrikiTown'} ${VERSION}</p></div>`;
}

/** Lo corta y lo larga que puede ser una sugerencia: los mismos topes que en el servidor. */
export const LARGO_SUGERENCIA = [3, 1000];

/** Cajón de sugerencias. `texto`: lo que se dejó a medias al cerrar el panel. */
export function hojaSugiere(texto) {
  return `<div class="grab"></div><div class="campana cajon" aria-hidden="true">${icono(I.cajon)}</div>
    <h1>${txt('Cajón de sugerencias')}</h1>
    <p class="mut peq">${txt('¿Qué cambiarías o qué echas en falta? Tus sugerencias se podrán usar para mejorar la app.')}</p>
    <textarea class="inp" id="sug-texto" rows="4" maxlength="${LARGO_SUGERENCIA[1]}" aria-label="${txt('Tu sugerencia')}" placeholder="${txt('Me gustaría que…')}">${esc(texto)}</textarea>
    <p class="mut nota-aj">${txt('Llega sin tu nombre ni tus grupos, así que no podremos contestarte.')}</p>
    <button class="btn pri alto" data-a="sugiere-envia"${texto.trim().length < LARGO_SUGERENCIA[0] ? ' disabled' : ''}>${txt('Enviar')}</button>`;
}

/** La sugerencia ya está en el cajón. */
export function hojaSugerida() {
  return `<div class="grab"></div><div class="campana cajon" aria-hidden="true">${icono(I.cajon)}</div>
    <h1>${txt('¡Gracias!')}</h1>
    <p class="mut peq">${txt('Tu sugerencia ya está en el cajón.')}</p>
    <button class="btn alto" data-a="cerrar">${txt('Cerrar')}</button>`;
}

/** Confirmación de borrar la cuenta (SPEC 7). */
export function hojaBorrarCuenta() {
  return `<div class="grab"></div><h1>${txt('¿Borrar tu cuenta?')}</h1>
    <p class="mut peq">${txt('Se borran tu cuenta, tu acceso a los grupos, tus avisos y los grupos en los que solo estás tú. En los grupos compartidos tus gastos y tu nombre siguen para los demás. No se puede deshacer.')}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn peligro" data-a="borrar-cuenta-si">${txt('Borrar cuenta')}</button></div>`;
}

export function hojaBorrarDatos() {
  const cuenta = A.nube().usuario && !A.nube().usuario.anonimo;
  return `<div class="grab"></div><h1>${txt('¿Borrar los datos de este dispositivo?')}</h1>
    <p class="mut peq">${cuenta
      ? txt('Se cierra tu sesión y se quitan de aquí tus grupos. Siguen guardados en tu cuenta: vuelven al entrar otra vez.')
      : txt('Estás como invitado: si borras, pierdes el acceso a tus grupos desde este dispositivo y solo podrás volver con el enlace de cada uno. El resto de personas los sigue viendo.')}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn peligro" data-a="borrar-si">${txt('Borrar')}</button></div>`;
}

/** Panel propio antes de la ventana del sistema: se ofrece una vez, al llegar a Inicio en la app o al crear o unirse a un grupo (SPEC 3.20). */
export function hojaAvisos() {
  return `<div class="grab"></div><div class="campana" aria-hidden="true">${icono(I.campana)}</div>
    <h1>${txt('¿Te avisamos?')}</h1>
    <p class="mut peq">${txt('Cuando alguien añada un gasto en el que participas o marque un pago tuyo, te llega un aviso al momento. Lo puedes cambiar cuando quieras en Ajustes.')}</p>
    <div class="botones"><button class="btn" data-a="avisos-no">${txt('Ahora no')}</button><button class="btn pri" data-a="avisos-si">${txt('Activar avisos')}</button></div>`;
}
