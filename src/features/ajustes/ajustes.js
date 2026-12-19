// Ajustes: perfil, cuenta, apariencia y datos de este dispositivo.
import * as A from '../../lib/almacen.js?v=0.9.20';
import { esc, avatar, icono, I } from '../../ui/html.js?v=0.9.20';
import { selectorAvatar } from '../../lib/avatares.js?v=0.9.20';
import { instalada, esIOS } from '../instalar/instalar.js?v=0.9.20';
import * as Av from '../../lib/avisos.js?v=0.9.20';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.20';
import { MONEDAS, buscaMonedas, etiquetaMoneda } from '../../domain/monedas.js?v=0.9.20';
import { filasMoneda, selectorMonedas } from '../../ui/monedas.js?v=0.9.20';
import { esApp, WEB, hayActualizaciones } from '../../lib/plataforma.js?v=0.9.20';

export const VERSION = '0.9.20';
/** Cuánto color lleva el halo: valor de --glow en tokens.css para cada opción. */
export const TEMAS = [['oscuro', 'Oscuro'], ['claro', 'Claro'], ['auto', 'Auto']];

/** Selector fino (SPEC 3.20): opciones pegadas; el relleno morado se coloca con data-i y se desliza por CSS. */
const selector = (accion, lista, elegido, nombre) => {
  const i = Math.max(0, lista.findIndex(([v]) => v === elegido));
  return `<div class="seg" role="group" aria-label="${nombre}" data-n="${lista.length}" data-i="${i}"><i></i>${lista.map(([v, n], k) => `<button class="${k === i ? 'on' : ''}" data-a="${accion}" data-v="${v}" aria-pressed="${k === i}">${n}</button>`).join('')}</div>`;
};
const SI_NO = [['si', 'Sí'], ['no', 'No']];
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
  return `<div class="grab"></div><h1>Tu moneda</h1>
    <p class="mut peq">Tus grupos nuevos nacen en esta moneda y el mapa suma en ella. Los gastos se pueden apuntar en cualquier otra: se pasan al cambio del día.</p>
    ${cajaTuMoneda()}`;
}

/** Lo que dice la fila «Cuenta». */
function estadoCuenta() {
  const n = A.nube();
  if (!n.activa) return 'Sin conexión';
  return !n.usuario || n.usuario.anonimo ? 'Invitado' : esc(n.usuario.correo ?? 'Con cuenta');
}

/** Panel de la cuenta (SPEC 7 y 3.20). */
export function hojaCuenta() {
  const n = A.nube();
  if (!n.activa) return '<div class="grab"></div><h1>Tu cuenta</h1><p class="mut peq">No hay conexión con el servidor de cuentas.</p>';
  const estado = n.fallo ? 'Sin conexión: los cambios se subirán al volver.' : n.pendiente ? 'Subiendo cambios…' : 'Todo guardado.';
  if (!n.usuario || n.usuario.anonimo) {
    return `<div class="grab"></div><h1>Estás como invitado</h1>
      <p class="mut peq">Tus grupos se guardan, pero solo puedes abrirlos desde este dispositivo. Con una cuenta los tienes en cualquiera y no los pierdes si cambias de móvil.</p>
      <button class="btn pri fijo" data-a="acceso">Entrar o crear cuenta</button><p class="mut centro">${estado}</p>`;
  }
  return `<div class="grab"></div><h1>Tu cuenta</h1><p class="mut peq">${esc(n.usuario.correo ?? '')} · ${estado}</p>
    <div class="botones"><input class="inp" id="aj-clave" type="password" autocomplete="new-password" aria-label="Contraseña nueva" placeholder="Contraseña nueva" minlength="8" maxlength="72"><button class="btn fijo" data-a="cambiar-clave">Cambiar</button></div>
    <p class="mut">Mínimo 8 caracteres. Nadie puede ver tu contraseña, tampoco quien lleva la app.</p>
    <button class="btn fijo" data-a="salir">Cerrar sesión</button>
    <button class="btn fijo aviso" data-a="borrar-cuenta">Borrar mi cuenta</button>`;
}

/**
 * Panel del perfil: nombre y avatar que se proponen al crear un grupo o al entrar en uno.
 * Arriba, la foto de perfil (SPEC 3.24): una para todos los Trikis; el móvil ofrece cámara o fototeca.
 */
export function hojaPerfil(AV) {
  const foto = AV.subiendo
    ? '<button class="btn" disabled>Subiendo la foto…</button>'
    : `<label class="btn elige-foto">${icono(I.camara)}${AV.foto ? 'Cambiar la foto' : 'Usar una foto'}<input type="file" accept="image/*" id="aj-foto-in" class="oculto"></label>
      ${AV.foto ? '<button class="btn rojo" data-a="aj-foto-quita">Quitar foto</button>' : ''}`;
  return `<div class="grab"></div><h1>Tu perfil</h1>
    <div class="yo"><span class="elige">${avatar({ nombre: AV.nombre || '?', color: 1, avatar: AV.avatar, foto: AV.foto }, 44)}</span>
      <input class="inp" id="aj-nombre" aria-label="Tu nombre" placeholder="Tu nombre" maxlength="30" autocomplete="off" value="${esc(AV.nombre)}"><button class="btn pri fijo" data-a="aj-nombre">Guardar</button></div>
    <div class="botones">${foto}</div>
    <p class="mut">${AV.foto ? 'Tu foto sale en todos tus Trikis y solo la ven quienes comparten alguno contigo. Si la quitas, vuelve tu avatar.' : 'Una foto sale en todos tus Trikis y solo la ven quienes comparten alguno contigo.'} El nombre y el avatar se proponen al crear un grupo o al entrar en uno.</p>
    ${selectorAvatar(AV)}`;
}

/** Ejemplo de aviso para cada formato (importes en céntimos), con el mismo texto que manda el servidor. */
const EJEMPLO = { grupo: 'Viaje a Lisboa', quien: 'Ana', concepto: 'Cena', importe: 6000, saldo: -2000 };
/** Vista previa de cómo llega el aviso en el formato elegido. */
function vistaAviso(f) {
  const e = EJEMPLO;
  const texto = f === 'saldo'
    ? `${e.concepto}: ${formato(e.importe, miMoneda())} · Tu saldo: ${conSigno(e.saldo, miMoneda())}`
    : `${e.quien} añadió «${e.concepto}» · ${formato(e.importe, miMoneda())}<br>Tu saldo: ${conSigno(e.saldo, miMoneda())}`;
  return `<div class="noti"><img src="iconos/icono-192.png" alt="" width="38" height="38">
    <div class="noti-c"><div class="noti-cab"><b>${e.grupo}</b><span>ahora</span></div><p>${texto}</p></div></div>`;
}

/** Avisos al móvil (SPEC 3.12): activar, apagar y formato. */
function avisos() {
  const nota = (texto, extra = '') => `<div class="card"><p class="mut peq nota-aj">${texto}</p>${extra}</div>`;
  if (!Av.hay) {
    return esIOS && !instalada()
      ? nota('En iPhone los avisos llegan con la app en la pantalla de inicio.', enlace('Instalar la app', 'guia'))
      : nota(esApp ? 'Actualiza la app para recibir avisos.' : 'Este navegador no permite avisos.');
  }
  if (Av.permiso() === 'denied') return nota('Has bloqueado los avisos de TrikiTown. Puedes permitirlos en los ajustes del móvil, en Notificaciones.');
  const on = A.ajuste('avisos') === true && Av.permiso() === 'granted';
  const f = A.ajuste('formatoAvisos') ?? 'completa';
  return `<div class="card">${ajuste('Gastos y pagos', 'aj-avisos', SI_NO, on ? 'si' : 'no')}
    ${on ? `${ajuste('Formato', 'aj-formato', Av.FORMATOS.map(([v, n]) => [v, n]), f)}<div id="aj-vista">${vistaAviso(f)}</div>` : ''}</div>`;
}

/** Vista previa del aviso, para cambiarla sin repintar la pantalla. */
export const vistaFormato = vistaAviso;

/** «App» (SPEC 3.33): solo en la app de iPhone que se actualiza sola. Encendido por defecto. */
function app() {
  if (!hayActualizaciones()) return '';
  return `<div class="col"><div class="sec">App</div>
      <div class="card">${ajuste('Actualizar la app sola', 'aj-actualiza', SI_NO, A.ajuste('actualiza') === false ? 'no' : 'si')}
        <p class="mut nota-aj">Las mejoras llegan solas al abrir la app. Las que necesitan algo nuevo del iPhone llegan con la App Store.</p></div></div>`;
}

/** @param {{ avatar: string|null, cat: string, abierto: boolean, nombre: string }} AV el perfil que se está editando */
export function pintaAjustes(AV) {
  const tema = A.ajuste('tema') ?? 'oscuro';
  const vibra = A.ajuste('vibra') === false ? 'no' : 'si';
  const uso = A.ajuste('uso') === false ? 'no' : 'si';
  return `<div class="scroll">
    <div class="fila"><button class="round" data-a="atras" aria-label="Volver">${icono(I.atras)}</button><h1 class="titulo">Ajustes</h1></div>
    <div class="col"><div class="sec">Tú</div>
      <div class="card"><button class="row aj" data-a="aj-perfil">${avatar({ nombre: AV.nombre || '?', color: 1, avatar: AV.avatar, foto: AV.foto }, 30)}<span class="g corta">${esc(AV.nombre) || 'Tu nombre'}</span><span class="mut peq">Editar</span>${icono(I.sig)}</button>
        ${enlace('Cuenta', 'aj-cuenta', estadoCuenta())}</div></div>
    <div class="col"><div class="sec">Apariencia</div>
      <div class="card">${ajuste('Tema', 'aj-tema', TEMAS, tema)}${ajuste('Vibración', 'aj-vibra', SI_NO, vibra)}${enlace('Tu moneda', 'aj-moneda', esc(etiquetaMoneda(miMoneda())))}</div></div>
    <div class="col"><div class="sec">Avisos</div>${avisos()}</div>
    ${app()}
    <div class="col"><div class="sec">Datos</div>
      <div class="card">${ajuste('Ayudar a mejorar la app', 'aj-uso', SI_NO, uso)}
        <p class="mut nota-aj">Anónimo: cuenta qué pantallas y funciones se usan. Nunca quién, ni grupos, nombres o importes.</p>
        ${instalada() || (esIOS && !Av.hay) ? '' : enlace('Instalar la app en el móvil', 'guia')}
        ${enlace('Ver el grupo de ejemplo', 'demo')}
        <a class="row aj" href="${esApp ? WEB : ''}privacidad.html"><span class="g">Política de privacidad</span>${icono(I.sig)}</a>
        ${enlace('Borrar los datos de este dispositivo', 'borrar-datos', '', 'rojo')}</div></div>
    <p class="mut centro">TrikiTown ${VERSION}</p></div>`;
}

/** Confirmación de borrar la cuenta (SPEC 7). */
export function hojaBorrarCuenta() {
  return `<div class="grab"></div><h1>¿Borrar tu cuenta?</h1>
    <p class="mut peq">Se borran tu cuenta, tu acceso a los grupos, tus avisos y los grupos en los que solo estás tú. En los grupos compartidos tus gastos y tu nombre siguen para los demás. No se puede deshacer.</p>
    <div class="botones"><button class="btn" data-a="cerrar">Cancelar</button><button class="btn peligro" data-a="borrar-cuenta-si">Borrar cuenta</button></div>`;
}

export function hojaBorrarDatos() {
  const cuenta = A.nube().usuario && !A.nube().usuario.anonimo;
  return `<div class="grab"></div><h1>¿Borrar los datos de este dispositivo?</h1>
    <p class="mut peq">${cuenta
      ? 'Se cierra tu sesión y se quitan de aquí tus grupos. Siguen guardados en tu cuenta: vuelven al entrar otra vez.'
      : 'Estás como invitado: si borras, pierdes el acceso a tus grupos desde este dispositivo y solo podrás volver con el enlace de cada uno. El resto de personas los sigue viendo.'}</p>
    <div class="botones"><button class="btn" data-a="cerrar">Cancelar</button><button class="btn peligro" data-a="borrar-si">Borrar</button></div>`;
}

/** Panel propio antes de la ventana del sistema: se ofrece una vez, al llegar a Inicio en la app o al crear o unirse a un grupo (SPEC 3.20). */
export function hojaAvisos() {
  return `<div class="grab"></div><div class="campana" aria-hidden="true">${icono(I.campana)}</div>
    <h1>¿Te avisamos?</h1>
    <p class="mut peq">Cuando alguien añada un gasto en el que participas o marque un pago tuyo, te llega un aviso al momento. Lo puedes cambiar cuando quieras en Ajustes.</p>
    <div class="botones"><button class="btn" data-a="avisos-no">Ahora no</button><button class="btn pri" data-a="avisos-si">Activar avisos</button></div>`;
}
