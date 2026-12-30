// «Novedades y dudas» (SPEC 3.48): se abre con la «?» de Inicio. Arriba, lo nuevo; debajo, cómo se hace cada cosa, por tipo de Triki.
// Nada de esta pantalla depende de los datos: se pinta al entrar y después solo cambia lo que se toca (app.js no la repinta).
import * as A from '../../lib/almacen.js?v=0.9.56';
import { icono, I } from '../../ui/html.js?v=0.9.56';
import { segModos } from '../grupos/inicio.js?v=0.9.56';
import { novedades, dudas } from './contenido.js?v=0.9.56';
import { ESCENAS, escena } from './escenas.js?v=0.9.56';
import { botonNovedades, vistas } from './boton.js?v=0.9.56';
import { txt } from '../../lib/idioma.js?v=0.9.56';

const ORDEN = ['viaje', 'plan', 'casa'];
/** Empieza en el tipo del último Triki abierto. */
const tipoInicial = () => { const g = A.grupo(A.ajuste('ultimoGrupo')); return g ? A.modoDe(g) : 'viaje'; };

const lista = (tipo) => dudas(tipo).map((d, i) => `<div class="nv-duda"><button class="nv-q" data-a="nv-duda" data-v="${tipo}-${i}" aria-expanded="false"><span class="g">${d.q}</span>${icono(I.abajo)}</button><div class="pliega"><div></div></div></div>`).join('');
const respuesta = (d) => `<div class="nv-resp">${escena(d.esc)}<ol class="nv-pasos">${d.p.map((p) => `<li><span>${p}</span></li>`).join('')}</ol>${d.n ? `<p class="mut peq">${d.n}</p>` : ''}${d.ver ? `<button class="btn" data-a="nv-ver" data-v="${d.ver}">${txt('Verlo en el ejemplo')}</button>` : ''}</div>`;

export function pintaNovedades() {
  const tipo = tipoInicial();
  return `<div class="scroll junto">
    <div class="fila"><button class="round" data-a="atras" aria-label="${txt('Volver')}">${icono(I.atras)}</button><h1 class="titulo">${txt('Novedades y dudas')}</h1></div>
    <div class="nv-carril" role="group" aria-label="${txt('Lo nuevo')}">${novedades().map((n, i) => `<article class="card nv-nov">${escena(n.esc, i > 0)}<h2>${n.t}</h2><p>${n.x}</p></article>`).join('')}</div>
    <h2 class="nv-tit">${txt('¿Cómo se hace?')}</h2>
    ${segModos(tipo, 'nv-tipo')}
    <div class="card nv-lista" id="nv-tipo">${lista(tipo)}</div>
    <h2 class="nv-tit">${txt('En cualquier Triki')}</h2>
    <div class="card nv-lista">${lista('todos')}</div>
    <div class="nv-pie"><span class="mut peq">${txt('¿Falta alguna duda?')}</span><button class="nv-escribe" data-a="sugiere">${txt('Cuéntanosla')}</button></div>
  </div>`;
}

const repite = (b) => {
  b.classList.remove('espera');
  b.querySelector('.nv-caja').innerHTML = ESCENAS[b.dataset.v]();
};

/** Cada novedad espera en su primer fotograma y se mueve la primera vez que asoma más de la mitad. Después se queda acabada; tocándola, se repite. */
export function enciendeNovedades(el) {
  const carril = el.querySelector('.nv-carril');
  if (!carril) return;
  carril.addEventListener('scroll', () => {
    const tarjetas = [...carril.children];
    const paso = tarjetas.length > 1 ? tarjetas[1].offsetLeft - tarjetas[0].offsetLeft : 1;
    // La última no llega al borde izquierdo: al final del todo, es ella.
    const alFinal = carril.scrollLeft >= carril.scrollWidth - carril.clientWidth - 4;
    const i = alFinal ? tarjetas.length - 1 : Math.min(tarjetas.length - 1, Math.max(0, Math.round(carril.scrollLeft / paso)));
    const esc = tarjetas[i].querySelector('.nv-esc');
    if (esc.classList.contains('espera')) repite(esc);
  }, { passive: true });
}

/**
 * Las acciones de la pantalla. `al`: lo que le presta app.js.
 * @param {{ pantalla: HTMLElement, boton: () => HTMLElement|null, entra: () => void, mueveSelector: (accion: string, v: string) => void,
 *   quieto: () => boolean, abreEjemplo: (gid: string, tipo: string) => void }} al
 */
export function creaNovedades(al) {
  const $ = (s) => al.pantalla.querySelector(s);
  return {
    novedades: () => {
      const b = al.boton();
      if (b) { // crece desde aquí y aquí se recoge
        const r = b.getBoundingClientRect(), p = al.pantalla.parentElement.getBoundingClientRect();
        al.pantalla.style.setProperty('--nv-x', `${Math.round(r.left - p.left + r.width / 2)}px`);
        al.pantalla.style.setProperty('--nv-y', `${Math.round(r.top - p.top + r.height / 2)}px`);
      }
      if (!al.quieto()) { // empieza encogida en el botón y no a la derecha, como las demás
        al.pantalla.classList.add('recoge');
        void al.pantalla.offsetWidth;
      }
      vistas();
      if (b) b.outerHTML = botonNovedades(); // sin el punto: así Inicio no se repinta entero al volver
      al.entra();
    },
    'nv-escena': (v, b) => repite(b),
    'nv-tipo': (tipo) => {
      const caja = $('#nv-tipo'), antes = ORDEN.findIndex((t) => caja.querySelector(`[data-v^="${t}-"]`)), i = ORDEN.indexOf(tipo);
      al.mueveSelector('nv-tipo', tipo);
      if (i === antes) return;
      caja.innerHTML = lista(tipo);
      caja.classList.remove('der', 'izq');
      void caja.offsetWidth; // si no, la animación no vuelve a empezar
      caja.classList.add(i > antes ? 'der' : 'izq');
    },
    'nv-duda': (v, b) => {
      const caja = b.parentElement, abre = !caja.classList.contains('abierta');
      for (const o of al.pantalla.querySelectorAll('.nv-duda.abierta')) {
        o.classList.remove('abierta');
        o.querySelector('.nv-q').setAttribute('aria-expanded', 'false');
      }
      if (!abre) return;
      const [tipo, i] = v.split('-');
      caja.querySelector('.pliega > div').innerHTML = respuesta(dudas(tipo)[i]);
      void caja.offsetWidth;
      caja.classList.add('abierta');
      b.setAttribute('aria-expanded', 'true');
      // Cuando ya mide lo suyo, sube lo justo para que se vea entera, sin esconder la pregunta.
      setTimeout(() => {
        if (!caja.isConnected || !caja.classList.contains('abierta')) return;
        const sc = $('.scroll'), s = sc.getBoundingClientRect(), c = caja.getBoundingClientRect();
        const falta = Math.min(c.bottom - s.bottom + 24, c.top - s.top - 60);
        if (falta > 0) sc.scrollBy({ top: falta, behavior: al.quieto() ? 'instant' : 'smooth' });
      }, 270);
    },
    /** El Triki de ejemplo de ese tipo, en el sitio del que habla la duda. Si lo había quitado, vuelve a Archivados. */
    'nv-ver': (tipo) => {
      const ejemplo = () => A.grupos().find((g) => A.esEjemplo(g) && g.yo && A.modoDe(g) === tipo);
      if (!ejemplo()) A.cargaEjemplos({ faltan: true, solo: tipo });
      const g = ejemplo();
      if (g) al.abreEjemplo(g.id, tipo);
    },
  };
}
