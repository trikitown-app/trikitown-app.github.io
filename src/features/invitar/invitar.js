// Invitar: enlace del grupo, mensaje para WhatsApp y la pantalla "¿Quién eres?".
import { yaDentro } from '../../domain/personas.js?v=0.9.59';
import * as A from '../../lib/almacen.js?v=0.9.59';
import { esc, avatar, icono, I, cuantos } from '../../ui/html.js?v=0.9.59';
import { selectorAvatar } from '../../lib/avatares.js?v=0.9.59';
import { enlaceGrupo, enlaceApp, TIENDA } from '../../lib/plataforma.js?v=0.9.59';
import { invitacion, disponibles } from '../../domain/invitacion.js?v=0.9.59';
import { txt, enIngles } from '../../lib/idioma.js?v=0.9.59';
import { qrSVG } from '../../domain/qr.js?v=0.9.59';

/** Enlace del grupo. En GitHub Pages no existen rutas /g/<código>, así que el código va como parámetro. */
export const enlaceDe = (g) => enlaceGrupo(g.codigo, enIngles());

/** Cuántas frases de invitación valen para este grupo (la de los gastos, solo si ya tiene). */
export const frasesDe = (g) => disponibles(A.cuentas(g).vivos.length).length;

/** El mensaje de invitación número `i`, con quién invita, el icono y cuántos gastos lleva el grupo. */
export function mensajeDe(g, i = 0) {
  return invitacion({ quien: A.miembro(g, g.yo)?.nombre, grupo: g.nombre, icono: g.icono, gastos: A.cuentas(g).vivos.length, enlace: enlaceDe(g) }, i);
}

/** Saca el código de un enlace pegado (o del propio código). */
export function codigoDe(texto) {
  const t = String(texto ?? '').trim();
  return /[?&]g=([^&#\s]+)/.exec(t)?.[1] ?? /\/g\/([^/?#\s]+)/.exec(t)?.[1] ?? (/^[\w-]{6,}$/.test(t) ? t : null);
}

/**
 * Panel de compartir (SPEC 8, 18/12/2026): WhatsApp, código QR u otros, con el mensaje que se envía debajo.
 * @param {{ texto: string }} m el mensaje que se va a enviar
 * @param {'menu'|'qr'} [vista] con el código QR en grande, para escanearlo con la cámara
 */
export function hojaInvitar(g, m, vista = 'menu') {
  const nombre = esc(g.nombre);
  if (vista === 'qr') {
    return `<div class="grab"></div><div class="comparte qr-vista">
      <h1>${txt('Escanea para unirte')}</h1><p class="mut peq">${txt('Que lo escaneen con la cámara del móvil y entran en «{nombre}».', { nombre })}</p>
      <div class="qr-marco">${qrSVG(enlaceDe(g), txt('Código QR para unirse a {nombre}', { nombre }))}</div>
      <button class="btn alto" data-a="invita-menu">${txt('Volver')}</button></div>`;
  }
  const [frase, enlace] = m.texto.split('\n\n');
  const fila = (accion, ic, texto) => `<button class="comparte-fila" data-a="${accion}"><span class="comparte-ic">${icono(ic)}</span><span class="g">${texto}</span>${icono(I.sig)}</button>`;
  return `<div class="grab"></div><div class="comparte">
    <span class="comparte-sello">${icono(I.invitar)}</span>
    <h1>${txt('Comparte «{nombre}» con otros', { nombre })}</h1>
    <p class="mut peq">${txt('Para que se unan y apunten sus gastos contigo. Sin registro.')}</p>
    <div class="comparte-filas">${fila('wa', I.whatsapp, txt('Vía WhatsApp'))}${fila('invita-qr', I.qr, txt('Vía código QR'))}${fila('otros', I.invitar, txt('Otros'))}</div>
    <p class="sec">${txt('Lo que se envía')}</p>
    <div class="card mensaje">${esc(frase)}<br><span class="acc">${esc(enlace)}</span></div>
    <div class="comparte-mas">${frasesDe(g) > 1 ? `<button class="enlace" data-a="otra-invita">${txt('Otra frase')}</button>` : ''}${g.yo === g.creador ? `<button class="enlace" data-a="regenerar">${txt('Cambiar el enlace')}</button>` : ''}</div></div>`;
}

/** Franja de arriba en el navegador del iPhone, para quien ha llegado por una invitación: abrir la app o descargarla (SPEC 3.47).
 *  Con la guía de instalar delante, que ya tiene su botón de descargar, app.css la deja en la pregunta y «Abrir en la app». */
export const pintaFranja = (codigo, mapa) => `<button class="franja-x" data-a="franja-fuera" aria-label="${txt('Cerrar')}">${icono(I.quitar)}</button>
  <span class="g">${txt('¿Ya tienes la app?')}</span><a class="btn" href="${esc(enlaceApp(codigo, mapa))}">${txt('Abrir en la app')}</a>
  <a class="btn pri baja" href="${TIENDA}">${txt('Descargar la app')}</a>`;

/** Al tocar en «¿Quién eres?» a alguien que ya ha entrado: no se puede, salvo que sea la misma persona desde otro móvil (SPEC 7). */
export const hojaYaDentro = (m) => `<div class="grab"></div><h1>${txt('{nombre} ya está dentro', { nombre: esc(m.nombre) })}</h1>
    <p class="mut peq">${txt('No puedes elegir a alguien que ya ha entrado. Solo si eres tú y vienes de otro móvil o de la web.')}</p>
    <div class="col"><button class="btn pri alto" data-a="cerrar">${txt('Elegir otro nombre')}</button>
      <button class="btn alto" data-a="soy-si" data-v="${m.id}">${txt('Soy yo, desde otro sitio')}</button></div>`;

/** Pantalla "¿Quién eres?" al abrir el enlace de un grupo. `g` es null si aún no se ha encontrado; `buscando`, si se está pidiendo al servidor. */
export function pintaQuien(g, AV, buscando = false) {
  if (!g) {
    return `<div class="scroll">
      <div class="fila"><button class="round" data-a="atras" aria-label="${txt('Volver a inicio')}">${icono(I.atras)}</button><div class="wm" aria-label="${txt('TrikiTown')}">${txt('Triki')}<span>${txt('Town')}</span></div></div>
      ${buscando
        ? `<h1 class="titulo">${txt('Buscando el grupo…')}</h1><p class="mut peq">${txt('Un momento.')}</p>`
        : `<h1 class="titulo">${txt('No encuentro ese grupo')}</h1>
      <p class="mut peq">${txt('Puede que el enlace esté incompleto, que quien creó el grupo lo haya cambiado por uno nuevo o que no haya conexión. Pide que te lo envíen otra vez.')}</p>
      <button class="btn pri alto" data-a="atras">${txt('Ir a mis grupos')}</button>`}</div>`;
  }
  // Quien ya ha entrado va al final y apagado: su nombre no se puede coger.
  const dentro = yaDentro(g), libres = g.miembros.filter((m) => !dentro.has(m.id)), ocupados = g.miembros.filter((m) => dentro.has(m.id));
  const fila = (m, ya) => `<button class="row${ya ? ' dentro' : ''}" data-a="soy" data-v="${m.id}">${avatar(m)}<span class="g t">${esc(m.nombre)}</span><span class="${ya ? 'mut' : 'acc'} t">${ya ? txt('Ya está dentro') : txt('Soy yo')}</span></button>`;
  return `<div class="scroll">
    <div class="wm" aria-label="${txt('TrikiTown')}">${txt('Triki')}<span>${txt('Town')}</span></div>
    <div><h1 class="titulo">${txt('¿Quién eres?')}</h1><p class="mut peq">${txt('Te han invitado a «{nombre}» · {length}', { nombre: esc(g.nombre), length: cuantos(g.miembros.length, 'persona', 'personas') })}</p></div>
    <div class="card">${libres.map((m) => fila(m, false)).join('')}${ocupados.map((m) => fila(m, true)).join('')}</div>
    <div class="col"><div class="sec">${txt('¿No estás en la lista?')}</div>
      <div class="yo"><button class="elige" data-a="av-abrir" aria-label="${txt('Elegir tu avatar')}" aria-expanded="${AV.abierto}">${avatar({ nombre: AV.nombre || '?', color: (g.miembros.length % 7) + 1, avatar: AV.avatar, foto: AV.foto }, 44)}</button>
        <input class="inp" id="q-nombre" autocorrect="off" spellcheck="false" aria-label="${txt('Tu nombre')}" placeholder="${txt('Tu nombre')}" maxlength="30" autocomplete="off" value="${esc(AV.nombre)}"><button class="btn fijo" data-a="soy-nuevo">${txt('Añadirme')}</button></div>
      ${AV.abierto ? selectorAvatar(AV) : `<p class="mut">${txt('Toca el círculo para elegir tu avatar.')}</p>`}</div>
    <button class="enlace" data-a="atras">${txt('Ahora no')}</button></div>`;
}
