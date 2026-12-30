// La cámara del ticket (SPEC 3.3): a pantalla completa, con cuatro esquinas fijas que dicen dónde tiene que quedar.
// Solo en la app, que es la que lee el ticket. La foto es lo que se ve; las esquinas guían, no recortan.
import { icono, I } from '../../ui/html.js?v=0.9.56';
import { txt } from '../../lib/idioma.js?v=0.9.56';
import { esAppAndroid } from '../../lib/plataforma.js?v=0.9.56';
import { recorteVisible } from '../../domain/tickets.js?v=0.9.56';

const capa = document.getElementById('camara');
const PIDE = { audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 3840 }, height: { ideal: 2160 } } };
/** La cámara principal de los iPhone Pro no enfoca a menos de 15 o 20 cm: con 2×, un ticket llena el marco a unos 30 cm. */
const ZOOM = 2;
const CALIDAD = 0.92;

let abierta = false;
let haciendo = false;
/** @type {MediaStream|null} */
let imagen = null;
let luz = false;
let antesFoco = null;
/** @type {(foto: File) => void} */
let alHacer = () => {};

const video = () => capa.querySelector('video');
const pista = () => imagen?.getVideoTracks()[0];
const puede = () => pista()?.getCapabilities?.() ?? {};

export const camaraAbierta = () => abierta;

function apaga() {
  imagen?.getTracks().forEach((p) => p.stop());
  imagen = null;
  luz = false;
  if (video()) video().srcObject = null;
}

async function enciende() {
  let nueva;
  try {
    nueva = await navigator.mediaDevices.getUserMedia(PIDE);
  } catch (e) {
    return abierta && falla(e?.name === 'NotAllowedError');
  }
  // Se ha cerrado, o ya hay otra encendida, mientras el iPhone pedía permiso: la cámara no se queda abierta detrás.
  if (!abierta || imagen || document.hidden) return nueva.getTracks().forEach((p) => p.stop());
  imagen = nueva;
  const { zoom, torch } = puede();
  if (zoom?.max >= ZOOM) await pista().applyConstraints({ advanced: [{ zoom: ZOOM }] }).catch(() => {});
  if (!abierta || imagen !== nueva) return;
  const v = video();
  v.srcObject = nueva;
  await v.play().catch(() => {});
  capa.classList.add('lista');
  capa.querySelector('.cam-luz').hidden = !torch;
}

/** Sin cámara queda «Elegir foto», que abre el menú del iPhone. */
function falla(sinPermiso) {
  apaga();
  capa.classList.add('sin');
  capa.querySelector('.cam-guia').textContent = sinPermiso
    ? esAppAndroid ? txt('TrikiTown no tiene permiso para usar la cámara. Puedes darlo en los ajustes del móvil o elegir una foto.') : txt('TrikiTown no tiene permiso para usar la cámara. Puedes darlo en los Ajustes del iPhone o elegir una foto.')
    : txt('No se ha podido abrir la cámara. Puedes elegir una foto.');
}

/** @param {(foto: File) => void} hecha recibe la foto; la cámara ya está cerrada */
export function abreCamara(hecha) {
  if (abierta) return;
  antesFoco = document.activeElement;
  antesFoco?.blur?.(); // sin el teclado delante
  alHacer = hecha;
  abierta = true;
  haciendo = false;
  capa.classList.remove('lista', 'sin');
  capa.innerHTML = `<video playsinline muted autoplay aria-hidden="true"></video>
    <div class="cam-marco" aria-hidden="true"><i></i><i></i><i></i><i></i></div>
    <p class="cam-guia" role="status">${txt('Acércate hasta que el ticket llene el marco')}</p>
    <button class="round cam-x" data-cam="cerrar" aria-label="${txt('Cerrar la cámara')}">${icono(I.quitar)}</button>
    <div class="cam-pie">
      <label class="cam-elige">${txt('Elegir foto')}<input type="file" accept="image/*" id="f-ticket-in" class="oculto"></label>
      <button class="cam-foto" data-cam="foto" aria-label="${txt('Hacer la foto')}"></button>
      <button class="round cam-luz" data-cam="luz" aria-pressed="false" aria-label="${txt('Luz')}" hidden>${icono(I.rayo)}</button>
    </div>`;
  void capa.offsetWidth; // que el fundido parta de cero
  capa.classList.add('ver');
  capa.focus({ preventScroll: true });
  enciende();
}

export function cierraCamara() {
  if (!abierta) return;
  abierta = false;
  capa.classList.remove('ver', 'lista');
  apaga();
  antesFoco?.isConnected && antesFoco.focus?.({ preventScroll: true });
}

async function haz() {
  const v = video();
  if (haciendo || !capa.classList.contains('lista') || !v.videoWidth) return;
  haciendo = true;
  v.pause(); // se queda quieta mientras se prepara
  const r = recorteVisible(v.videoWidth, v.videoHeight, capa.clientWidth, capa.clientHeight);
  const lienzo = Object.assign(document.createElement('canvas'), { width: r.ancho, height: r.alto });
  lienzo.getContext('2d').drawImage(v, r.x, r.y, r.ancho, r.alto, 0, 0, r.ancho, r.alto);
  const blob = await new Promise((ok) => lienzo.toBlob(ok, 'image/jpeg', CALIDAD));
  lienzo.width = lienzo.height = 0; // el iPhone tarda en soltar la memoria de un lienzo grande
  haciendo = false;
  if (!abierta) return;
  if (!blob) return void v.play().catch(() => {});
  cierraCamara();
  alHacer(new File([blob], 'ticket.jpg', { type: 'image/jpeg' }));
}

function cambiaLuz(boton) {
  luz = !luz;
  boton.setAttribute('aria-pressed', luz);
  pista()?.applyConstraints({ advanced: [{ zoom: puede().zoom?.max >= ZOOM ? ZOOM : 1, torch: luz }] }).catch(() => {
    luz = false;
    boton.setAttribute('aria-pressed', false);
  });
}

capa.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-cam]');
  if (b?.dataset.cam === 'cerrar') cierraCamara();
  else if (b?.dataset.cam === 'foto') haz();
  else if (b?.dataset.cam === 'luz') cambiaLuz(b);
});

// Fuera de la app, la cámara se apaga; al volver, se enciende.
document.addEventListener('visibilitychange', () => {
  if (!abierta || haciendo) return;
  if (document.hidden) {
    capa.classList.remove('lista');
    apaga();
  } else if (!imagen) enciende();
});
