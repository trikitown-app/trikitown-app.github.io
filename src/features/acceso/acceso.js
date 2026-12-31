// Acceso: entrar o crear cuenta con correo y contraseña, con Google o, en la app de iPhone, también con Apple.
// La contraseña viaja directa al servidor de cuentas, que la guarda cifrada: la app no la conserva.
import * as A from '../../lib/almacen.js?v=0.9.57';
import { esc, icono, I } from '../../ui/html.js?v=0.9.57';
import { esApp, esAppAndroid, WEB } from '../../lib/plataforma.js?v=0.9.57';
import { txt, idioma } from '../../lib/idioma.js?v=0.9.57';

// Dentro de la app de iPhone el acceso con Apple y con Google lo hace la propia app (ios/TrikiTown/Acceso.swift): el botón
// de Google de la web no funciona en una vista web. La política se abre en Safari (SPEC 3.18). En Android, solo con Google.
const MARCA_APPLE = '<svg class="marca" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701"/></svg>';
const MARCA_GOOGLE = '<svg class="marca" viewBox="0 0 48 48" aria-hidden="true"><path class="g-rojo" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path class="g-azul" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/><path class="g-amarillo" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path class="g-verde" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>';
const BOTON_GOOGLE = esApp
  ? `<div class="col">${esAppAndroid ? '' : `<button class="btn pri alto" data-a="entrar-apple">${MARCA_APPLE}${txt('Continuar con Apple')}</button>`}<button class="btn alto" data-a="entrar-google-app">${MARCA_GOOGLE}${txt('Continuar con Google')}</button></div>`
  : `<div class="g-boton" id="g-boton"><button class="btn alto" data-a="entrar-google">${txt('Continuar con Google')}</button></div>`;
const POLITICA = `<a class="acc" href="${esApp ? WEB : ''}${txt('privacidad.html')}">${txt('Política de privacidad')}</a>`;

// Botón de Google: así Google enseña la web de TrikiTown y no la dirección del servidor de cuentas.
// Su script solo se carga cuando se abre esta pantalla. El identificador del cliente es público.
const CLIENTE_GOOGLE = '275260788645-bhuuv2m4svkuahad58ppa0tgeo4tge1k.apps.googleusercontent.com';
/** @type {Promise<any>|null} */
let cargando = null;

function cargaGoogle() {
  cargando ??= new Promise((ok, mal) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.async = true;
    s.onload = () => (globalThis.google?.accounts?.id ? ok(globalThis.google.accounts.id) : mal(new Error('Google no responde')));
    s.onerror = () => {
      cargando = null;
      s.remove();
      mal(new Error('Google no responde'));
    };
    document.head.append(s);
  });
  return cargando;
}

async function resumen(texto) {
  const b = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/**
 * Cambia el botón propio de la pantalla de acceso por el de Google. Si Google no carga, se queda el propio,
 * que pasa por la página del servidor de cuentas.
 * @param {HTMLElement|null} caja el `#g-boton` recién pintado
 * @param {(token: string, nonce: string) => void} alEntrar recibe el comprobante de Google
 */
export async function montaGoogle(caja, alEntrar) {
  if (!caja || caja.dataset.listo) return;
  caja.dataset.listo = '1';
  try {
    const id = await cargaGoogle();
    const nonce = crypto.randomUUID();
    const nonceResumido = await resumen(nonce);
    if (!caja.isConnected) return;
    id.initialize({ client_id: CLIENTE_GOOGLE, nonce: nonceResumido, callback: (r) => alEntrar(r.credential, nonce), ux_mode: 'popup', itp_support: true, use_fedcm_for_button: true });
    const ancho = Math.min(400, Math.max(200, Math.round(caja.getBoundingClientRect().width)));
    caja.replaceChildren();
    id.renderButton(caja, { type: 'standard', theme: document.documentElement.dataset.tema === 'claro' ? 'outline' : 'filled_black', size: 'large', shape: 'pill', text: 'continue_with', logo_alignment: 'center', locale: idioma(), width: ancho });
  } catch {
    // Sin conexión con Google o bloqueado: sigue el botón propio.
  }
}

/**
 * Primera vez en el dispositivo (SPEC 7): Google (y Apple en la app), correo o seguir como invitado, sin botón de volver.
 * @param {{ modo: 'entrar'|'crear', correo: string }} C
 */
function bienvenida(C) {
  const crear = C.modo === 'crear';
  return `<div class="scroll bienvenida"><div class="wm grande" aria-label="${'TrikiTown'}">${'Triki'}<span>${'Town'}</span></div>
    <div><h1 class="titulo">${txt('Entra para empezar')}</h1><p class="mut peq">${txt('Con una cuenta tienes tus grupos en cualquier móvil y no los pierdes si lo cambias.')}</p></div>
    ${BOTON_GOOGLE}<div class="o mut">${txt('o con tu correo')}</div>
    <div class="col"><input class="inp" id="ac-correo" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" aria-label="${txt('Correo')}" placeholder="${txt('tu@correo.com')}" value="${esc(C.correo)}">
      <input class="inp" id="ac-clave" type="password" autocomplete="${crear ? 'new-password' : 'current-password'}" aria-label="${txt('Contraseña')}" placeholder="${crear ? txt('Contraseña (mínimo 8 caracteres)') : txt('Contraseña')}" maxlength="72">
      <button class="btn pri alto" data-a="entrar-correo">${crear ? txt('Crear cuenta') : txt('Entrar')}</button></div>
    <div class="fila entre"><button class="enlace" data-a="ac-modo">${crear ? txt('Ya tengo cuenta') : txt('Crear una cuenta')}</button>${crear ? '' : `<button class="enlace" data-a="olvido">${txt('He olvidado la contraseña')}</button>`}</div>
    <div class="col invitado"><button class="btn alto" data-a="invitado">${txt('Seguir como invitado')}</button>
      <p class="mut centro">${txt('Puedes entrar con tu cuenta cuando quieras desde Ajustes.')}</p></div>
    <p class="mut">${txt('Nadie puede ver tu contraseña, tampoco quien lleva la app. {POLITICA}.', { POLITICA })}</p></div>`;
}

/** @param {{ modo: 'entrar'|'crear', correo: string, primera?: boolean }} C lo que lleva puesto la pantalla */
export function pintaAcceso(C) {
  const n = A.nube();
  if (C.primera && !(n.usuario && !n.usuario.anonimo)) return bienvenida(C);
  const cabecera = `<div class="fila"><button class="round" data-a="atras" aria-label="${txt('Volver')}">${icono(I.atras)}</button><div class="wm" aria-label="${'TrikiTown'}">${'Triki'}<span>${'Town'}</span></div></div>`;
  if (n.usuario && !n.usuario.anonimo) {
    return `<div class="scroll">${cabecera}
      <div><h1 class="titulo">${txt('Ya has entrado')}</h1><p class="mut peq">${txt('Tu cuenta es {nombre}. Tus grupos se guardan en ella.', { nombre: esc(n.usuario.correo ?? '') })}</p></div>
      <button class="btn pri alto" data-a="atras">${txt('Volver')}</button></div>`;
  }
  const crear = C.modo === 'crear';
  return `<div class="scroll">${cabecera}
    <div><h1 class="titulo">${crear ? txt('Crea tu cuenta') : txt('Entra con tu cuenta')}</h1><p class="mut peq">${txt('Con una cuenta tienes tus grupos en cualquier dispositivo y no los pierdes si cambias de móvil.')}</p></div>
    <div class="col"><input class="inp" id="ac-correo" type="email" inputmode="email" autocomplete="email" autocapitalize="off" spellcheck="false" aria-label="${txt('Correo')}" placeholder="${txt('tu@correo.com')}" value="${esc(C.correo)}">
      <input class="inp" id="ac-clave" type="password" autocomplete="${crear ? 'new-password' : 'current-password'}" aria-label="${txt('Contraseña')}" placeholder="${crear ? txt('Contraseña (mínimo 8 caracteres)') : txt('Contraseña')}" maxlength="72">
      <button class="btn pri alto" data-a="entrar-correo">${crear ? txt('Crear cuenta') : txt('Entrar')}</button></div>
    ${BOTON_GOOGLE}
    <button class="enlace" data-a="ac-modo">${crear ? txt('Ya tengo cuenta') : txt('No tengo cuenta: crear una')}</button>
    ${crear ? '' : `<button class="enlace" data-a="olvido">${txt('He olvidado mi contraseña')}</button>`}
    <p class="mut">${crear ? `${txt('Te enviaremos un correo para confirmar que es tuyo.')} ` : ''}${txt('Nadie puede ver tu contraseña, tampoco quien lleva la app. Los grupos que ya tienes en este dispositivo pasan a tu cuenta. {POLITICA}.', { POLITICA })}</p></div>`;
}
