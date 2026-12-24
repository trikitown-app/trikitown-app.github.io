// El mapa de Inicio (SPEC 3.43): el mundo con mis países, y al entrar en uno, su camino con lo que gasté en cada ciudad.
// Se entra igual por un país que por un viaje: los dos llevan a la misma pieza, «un país dentro de un viaje» (domain/mapa.js).
// Lo que se mueve es la cámara (ui/mapa-camara.js); el mundo, las rutas y los nombres se pintan en lienzos a partir de ella.
import * as A from '../../lib/almacen.js?v=0.9.45';
import { miMoneda } from '../ajustes/ajustes.js?v=0.9.45';
import { formatoCorto } from '../../domain/dinero.js?v=0.9.45';
import { vistaDe, piezasDe, cajaDePuntos } from '../../domain/mapa.js?v=0.9.45';
import { cambios } from '../../lib/cambio.js?v=0.9.45';
import { esc, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.45';
import { preparaMundo, pintaMundo, paisEnMundo, coloresMapa } from '../../ui/mundo.js?v=0.9.45';
import { mira, proyecta, desproyecta, escala, preparaGlobo, pintaGlobo, RAD } from '../../ui/globo.js?v=0.9.45';
import { medidas, encuadre, enrollado, vueloEntre, enVuelo, curvas, suave, mezcla, lim, cerca, marchaNueva, anotaMarcha, paraMarcha, ZOOM_MAX, SUR, NORTE } from '../../ui/mapa-camara.js?v=0.9.45';
import { creaPincel, COLORES } from '../../ui/mapa-rutas.js?v=0.9.45';
import { nombrePais, bandera, cargaMundo, cargaCiudades, elMundo, posCiudad } from '../../lib/lugares.js?v=0.9.45';
import { txt } from '../../lib/idioma.js?v=0.9.45';
import { estado, datos, misPaises, elViaje, puestoDe, cifra, cifraDePais, firma } from './mapa-datos.js?v=0.9.45';
import { hojaMapa } from './mapa-hojas.js?v=0.9.45';

export { misPaises };

const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const GLOBO = 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M2.5 12h19M12 2.5Q3 12 12 21.5Q21 12 12 2.5';
const PLANO = 'M2 5l6.5-2 7 2L22 3v16l-6.5 2-7-2L2 21zM8.5 3v16M15.5 5v16';
const ENCUADRA = 'M3 9V5q0-2 2-2h4M15 3h4q2 0 2 2v4M21 15v4q0 2-2 2h-4M9 21H5q-2 0-2-2v-4M15 12a3 3 0 1 0-6 0 3 3 0 1 0 6 0';
const LISTA = 'M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1';
const ALTO_PANEL = 150; // lo que ocupa el panel de abajo: fijo, para que el mapa no se corra al cambiar lo que dice
/** Cuánto hay que acercarse a un país mío para entrar en él, y alejarse para salir, en veces el zoom que lo encuadra. */
const ENTRA = 0.62, SALE = 0.34;

// El estado vive aquí, fuera de la página: Inicio se repinta a menudo y el mapa sigue donde estaba.
const E = { cam: null, v: null, padre: null, globo: true, casa: true, manual: false, elegida: -1, ultimo: null, vuelo: null, visto: false };
const marcha = marchaNueva(); // lo que da de sí este móvil: se recuerda mientras la app está abierta
let turno = 0, mando = null, vigia = null, tintes = null;
const partes = new Map(); // las islas y trozos de cada país, leídos de su dibujo una sola vez

// ---------- Página ----------

/** La vista Mapa de Inicio. Lo que cambia al moverse lo pone `enciendeMapa` cuando ya está en la página. */
export function pintaMapa() {
  const d = datos(), vacio = !d.paises.length;
  if (d.sinCambio.length) cambios(); // para la próxima vez que se pinte
  const conViajes = A.grupos().some((g) => g.yo && !A.esEjemplo(g) && A.esViaje(g));
  const empieza = estado.ejemplo && !A.grupos().some((g) => g.yo && !A.esEjemplo(g)); // quien aún no tiene ninguno suyo (SPEC 3.43)
  return `<section id="mapa" class="mn${estado.ejemplo ? ' de-ejemplo' : ''}${empieza ? ' con-empieza' : ''}${vacio ? ' vacio' : ''}" data-firma="${firma(d)}" aria-label="${estado.ejemplo ? txt('Mapa de ejemplo') : txt('Mapa de tus Trikis')}">
    <div class="mn-lienzo" id="mp-lienzo" tabindex="0" role="group" aria-label="${txt('Mapa. Las flechas lo mueven; más y menos lo acercan y lo alejan.')}"><canvas id="mn-globo" aria-hidden="true"></canvas><canvas id="mn-plano" aria-hidden="true"></canvas><canvas id="mn-marcas" aria-hidden="true"></canvas></div>
    <div class="mn-alto">${estado.ejemplo ? `<h2 class="mn-nombre">${txt('Mapa de ejemplo')}</h2><button class="round mn-cristal" id="mp-volver" aria-label="${txt('Cerrar el mapa de ejemplo')}">${icono(I.quitar)}</button>` : ''}
      <button class="mn-cristal mn-volver" id="mn-volver" inert>${icono(I.atras)}<em aria-hidden="true"></em><span></span></button></div>
    <div class="mn-lado"><button class="round mn-cristal" id="mp-todo" inert aria-label="${txt('Volver a encuadrar')}">${icono(ENCUADRA)}</button>
      <div class="mn-cristal mn-forma" role="group" aria-label="${txt('Forma del mapa')}"><i></i><button id="mn-es-globo" aria-label="${txt('Globo')}">${icono(GLOBO)}</button><button id="mn-es-plano" aria-label="${txt('Plano')}">${icono(PLANO)}</button></div></div>
    ${vacio ? `<div class="mn-cristal mn-vacio"><p class="mp-nota">${conViajes
      ? txt('Lleva un viaje a tu mapa y se iluminará aquí. Al cerrar el Triki, o en Saldos con «Llevar a mi mapa».')
      : txt('Crea tu primer Triki de viaje y llévalo a tu mapa: aquí verás los países y lo que has gastado.')}</p><button class="btn" id="mp-ver-ejemplo" data-a="mapa-ejemplo">${txt('Ver un mapa de ejemplo')}</button></div>`
    : `<button class="mn-cristal mn-resumen" id="mn-resumen" data-a="mapa-abre" data-v="lista" aria-haspopup="dialog"><span><b>${estado.ejemplo ? txt('Países del ejemplo') : txt('Mis países')}${icono(I.abajo)}</b><small>${cuantos(d.paises.length, 'país', 'países')} · ${cuantos(d.viajes.size, 'viaje', 'viajes')}</small></span><span><small>${txt('Gastado')}</small><b>${formatoCorto(d.total, miMoneda())}</b></span></button>
    <section class="mn-cristal mn-panel" id="mn-panel" inert aria-label="${txt('Lo que se ve en el mapa')}"><div class="mn-cab"><button class="mn-que" id="mn-que" aria-haspopup="dialog"></button><button class="mn-cuanto" id="mn-cuanto" aria-live="polite" aria-haspopup="dialog"></button><button class="round mn-lista-btn" data-a="mapa-abre" data-v="lista" aria-label="${txt('Mis países y viajes')}" aria-haspopup="dialog">${icono(LISTA)}</button></div><div class="mn-tira" id="mn-tira" role="group"></div></section>`}
    ${empieza ? `<button class="btn pri mn-empieza" data-a="ejemplo-crea">${txt('Crear mi primer Triki')}</button>` : ''}
  </section>`;
}

/** Para Inicio: el mapa ya no tiene modo de pantalla completa, porque siempre lo está. Queda por el ejemplo, que esconde la cabecera. */
export const enMapaDeEjemplo = () => estado.ejemplo;
/** Vuela a un viaje, a un país o a un país de un viaje. */
export const vaEnMapa = (clave) => { const [id, pais] = clave.split('~'); mando?.va({ id: id || null, pais: pais || null }); };
/** Un paso atrás con Escape: suelta la ciudad, sale del país o cierra el ejemplo. */
export const atrasEnMapa = () => mando?.atras() ?? false;
/** La próxima vez que se encienda el mapa, vuela a este viaje (SPEC 3.36). */
export function vueloA(gid) { Object.assign(E, { vuelo: gid, v: null, padre: null }); estado.ejemplo = false; }
/** Al cambiar los Trikis, el mapa vuelve a empezar por el mundo entero. */
export function reencuadraMapa() { Object.assign(E, { cam: null, v: null, padre: null, manual: false, elegida: -1 }); estado.ejemplo = false; }
/** Entra en el mapa de ejemplo o vuelve al mío (SPEC 3.38). Para entrar, antes hay que tener sus datos (`cargaEjemplo`). */
export const cambiaMapa = (aEjemplo) => mando?.cambia(aEjemplo);
/** La próxima vez que se pinte Inicio, el mapa sale con el ejemplo: se ha pedido desde otra pantalla. */
export function preparaEjemplo() { reencuadraMapa(); E.globo = E.casa = true; estado.ejemplo = true; }

// ---------- El mapa encendido ----------

/**
 * Pone en marcha el mapa recién pintado.
 * @param {HTMLElement} raiz la pantalla de Inicio
 * @param {{ abre: (html: string) => void, avisa: (texto: string) => void, vibra: () => void }} al lo que hace fuera de sí mismo
 */
export function enciendeMapa(raiz, al) {
  const lienzo = raiz.querySelector('#mp-lienzo');
  if (!lienzo) return;
  const yo = ++turno, $ = (s) => raiz.querySelector(s), vivo = () => yo === turno && lienzo.isConnected;
  const seccion = $('#mapa'), capas = { globo: $('#mn-globo'), plano: $('#mn-plano'), marcas: $('#mn-marcas') };
  const pGlobo = capas.globo.getContext('2d'), pPlano = capas.plano.getContext('2d'), pincel = creaPincel(capas.marcas.getContext('2d'));
  const d = datos(), miosTodos = d.paises.map((p) => p.iso), esMio = new Set(miosTodos), familia = getComputedStyle(document.body).fontFamily;
  let m = null, cam = E.cam, mundo = null, colores = null, tintas = null, dpr = 1, dprMarcas = 1;
  let vista = null, dibujo = null, saliendo = null, puntos = [];
  let vuelo = null, cambio = null, inercia = null, pulso = 0, marco = 0, ultimo = 0, mira1 = null, pintado = '';

  // ---------- Qué se ve ----------
  const sitio = (iso, ciudad) => { const p = ciudad && posCiudad(iso, ciudad); return p ? { x: p[1], y: p[2] } : null; };
  /** Caja de un país: las partes donde tengo ciudades (Java y Bali, no Borneo; SPEC 3.37) o, sin ellas, la más grande. */
  function caja(iso) {
    const p = elMundo()?.[iso];
    if (!p) return null;
    if (!partes.has(iso)) partes.set(iso, piezasDe(p[0]));
    const suyas = d.estancias.filter((e) => e.pais === iso).flatMap((e) => e.paradas.map((q) => sitio(iso, q.ciudad))).filter(Boolean).map((q) => [q.x, q.y]);
    return cajaDePuntos(partes.get(iso), suyas) ?? { x0: p[1], y0: p[2], x1: p[3], y1: p[4] };
  }
  const centroDe = (c) => c && { x: (c.x0 + c.x1) / 2, y: (c.y0 + c.y1) / 2 };
  /**
   * Los puntos, los caminos y los nombres de lo que se está viendo.
   * Un país de un viaje: sus ciudades, cada una de un color, y el camino. Un país con varios viajes: las de todos, un color por viaje.
   * Un viaje por varios países: un punto por país y ninguna línea entre ellos (SPEC 3.37).
   */
  function dibuja(v) {
    const nodos = [], caminos = [], menudos = [];
    if (v.tipo === 'viaje') {
      v.partes.forEach((e, j) => {
        const ps = e.paradas.map((p) => sitio(e.pais, p.ciudad)).filter(Boolean);
        const c = ps.length ? { x: ps.reduce((t, p) => t + p.x, 0) / ps.length, y: ps.reduce((t, p) => t + p.y, 0) / ps.length } : centroDe(caja(e.pais));
        if (!c) return;
        if (ps.length > 1) menudos.push(...ps.map((p) => ({ ...p, color: j })));
        nodos.push({ ...c, nombre: nombrePais(e.pais), cifra: cifra(e, e.id, true), color: j, va: { id: v.id, pais: e.pais } });
      });
    } else {
      const varios = v.tipo === 'pais', puesto = new Map();
      v.partes.forEach((e, j) => {
        const orden = [];
        e.paradas.forEach((p, i) => {
          const s = sitio(e.pais, p.ciudad);
          if (!s) return;
          const ya = puesto.get(p.ciudad); // la misma ciudad en dos viajes: un punto, con lo de los dos
          if (ya === undefined) { puesto.set(p.ciudad, nodos.length); nodos.push({ ...s, nombre: p.ciudad, mio: p.mio, cifra: cifra(p, e.id, true), color: varios ? j : i, parada: i, va: varios ? { id: e.id, pais: e.pais } : null }); }
          else if (p.mio) { nodos[ya].mio += p.mio; nodos[ya].cifra = formatoCorto(nodos[ya].mio, miMoneda()); }
          orden.push(puesto.get(p.ciudad));
        });
        if (orden.length > 1) caminos.push({ orden, curvas: null });
      });
      if (!nodos.length) { const c = centroDe(caja(v.pais)); if (c) nodos.push({ ...c, nombre: nombrePais(v.pais), cifra: cifra(v.partes[0], v.partes[0].id, true), color: 0, parada: -1, va: null }); }
      for (const c of caminos) c.curvas = curvas(nodos, c.orden);
    }
    return { nodos, caminos, menudos, isos: v.pais ? [v.pais] : v.partes.map((e) => e.pais) };
  }
  const camaraDe = (v, dib) => encuadre(v.tipo === 'viaje' ? v.partes.flatMap((e) => { const ps = e.paradas.map((p) => sitio(e.pais, p.ciudad)).filter(Boolean); return ps.length ? ps : [centroDe(caja(e.pais))].filter(Boolean); }) : dib.nodos, v.pais ? caja(v.pais) : null, m);
  /** El mundo entero, con el último sitio visto de frente. */
  function camaraMundo() {
    const u = puntos.find((p) => p.iso === E.ultimo) ?? puntos[0] ?? { x: 520, y: 400 };
    return E.globo ? { x: u.x - 18, y: lim(u.y + 15, 280, 720), k: m.kGlobo, g: 1, foco: 0 } : { x: cam?.x ?? u.x, y: 430, k: m.kPlano, g: 0, foco: 0 };
  }
  const destino = () => (vista ? camaraDe(vista, dibujo) : camaraMundo());

  /**
   * Cambia lo que se ve.
   * @param {{ id?: string|null, pais?: string|null }|null} que null: el mundo
   * @param {{ vuela?: boolean, padre?: object|null, elegida?: number }} [o] sin `vuela`, la cámara se queda donde la tienen los dedos
   */
  function ponVista(que, { vuela = true, padre = null, elegida = -1 } = {}) {
    const v = que && vistaDe(d, que);
    if (!m || !mundo || (que && !v)) return;
    mide(); // el iPhone dice cuánto ocupa la cámara un poco después de arrancar
    if (vista && cam.foco > 0.5 && !quieto.matches) saliendo = { dibujo, t: performance.now() };
    vista = v;
    dibujo = v && dibuja(v);
    E.v = v && { id: v.id, pais: v.pais };
    E.padre = v ? padre : null;
    E.elegida = elegida;
    if (v) { E.ultimo = v.pais ?? v.partes[0].pais; E.globo = false; }
    if (vuela) {
      if (!v) E.globo = E.casa;
      ponManual(false);
      if (v) cam.foco = 0; // el camino se vuelve a trazar
      vuelaA(destino(), v ? (cam.g ? 1740 : 1350) : 1440);
    } else cambio = { g: cam.g, foco: v ? 0 : cam.foco, t: performance.now() };
    pintaPanel();
    pide();
  }
  function va(que) {
    const v = vistaDe(d, que);
    if (!v) return;
    if (vista && v.tipo === vista.tipo && v.id === vista.id && v.pais === vista.pais) { elige(-1); if (E.manual) { ponManual(false); vuelaA(destino(), 800); } return; }
    // De dónde se viene, para el botón de volver: el viaje de varios países o el país de varios viajes desde el que se ha entrado.
    const dentro = vista && vista.tipo !== 'estancia' && v.tipo === 'estancia' && (vista.id === v.id || vista.pais === v.pais);
    const hermano = vista?.tipo === 'estancia' && v.tipo === 'estancia' && E.padre && (E.padre.id ? E.padre.id === v.id : E.padre.pais === v.pais);
    ponVista({ id: v.id, pais: v.pais }, { padre: dentro ? { ...E.v } : hermano ? E.padre : null });
  }
  function atras() {
    if (E.elegida >= 0) { elige(-1); return true; }
    if (vista) { if (E.padre) ponVista(E.padre); else ponVista(null); return true; }
    if (estado.ejemplo) { cambia(false); return true; }
    return false;
  }

  // ---------- El panel ----------
  const ponManual = (si) => { E.manual = si; const b = $('#mp-todo'); b.classList.toggle('ve', si); b.inert = !si; };
  function pintaForma() {
    seccion.classList.toggle('es-globo', E.globo);
    $('#mn-es-globo').setAttribute('aria-pressed', String(E.globo));
    $('#mn-es-plano').setAttribute('aria-pressed', String(!E.globo));
  }
  const piezas = () => {
    if (vista.tipo === 'viaje') {
      const v = d.viajes.get(vista.id);
      return [...vista.partes.map((e, j) => ({ dentro: `<em>${bandera(e.pais)}</em>`, texto: nombrePais(e.pais), cifra: cifra(e, e.id, true), color: j, ir: `${e.id}~${e.pais}` })),
        ...(v.sinPaisSuyo ? [{ dentro: `<em>${icono('M3 16l7-5V4a2 2 0 0 1 4 0v7l7 5v2l-7-2v4l2 2h-8l2-2v-4l-7 2z')}</em>`, texto: txt('Todo el viaje'), cifra: cifra({ mio: v.sinPais, suyo: v.sinPaisSuyo }, v.id, true), hoja: `resto~${v.id}` }] : [])];
    }
    if (vista.tipo === 'pais') return vista.partes.map((e, j) => ({ dentro: letraGrupo(elViaje(e.id), puestoDe(e.id)), texto: elViaje(e.id)?.nombre ?? '', cifra: cifra(e, e.id, true), color: j, ir: `${e.id}~${e.pais}` }));
    const e = vista.partes[0], ps = e.paradas.map((p, i) => ({ parada: i, texto: p.ciudad, color: i, hueca: !sitio(e.pais, p.ciudad), aria: `${i + 1}. ${p.ciudad}${p.suyo ? `, ${cifra(p, e.id)}` : ''}` }));
    if (e.sueltoSuyo && ps.length) ps.push({ texto: txt('Sin ciudad'), suelta: true, hoja: `ciudad~${e.id}~${e.pais}~-1` });
    // El viaje sigue en otro país: a un toque, sin salir al mundo.
    const suyos = d.viajes.get(e.id).paises, n = suyos.indexOf(e.pais), vecino = (iso) => iso && { dentro: `<em>${bandera(iso)}</em>`, texto: nombrePais(iso), ir: `${e.id}~${iso}`, vecino: true };
    return [vecino(suyos[n - 1]), ...ps, vecino(suyos[n + 1])].filter(Boolean);
  };
  function pintaPanel() {
    const panel = $('#mn-panel'), resumen = $('#mn-resumen');
    seccion.classList.toggle('dentro', !!vista);
    if (panel) panel.inert = !vista;
    if (resumen) resumen.inert = !!vista;
    const volver = $('#mn-volver');
    volver.inert = !vista;
    pintaForma();
    if (!vista) return;
    const padre = E.padre;
    const aDonde = !padre ? txt('Mundo') : padre.id ? elViaje(padre.id)?.nombre ?? '' : nombrePais(padre.pais);
    volver.querySelector('span').textContent = aDonde;
    volver.querySelector('em').textContent = !padre ? '' : padre.id ? elViaje(padre.id)?.icono ?? '' : bandera(padre.pais);
    volver.setAttribute('aria-label', aDonde);
    const esViaje = vista.tipo === 'viaje', nombre = esViaje ? elViaje(vista.id)?.nombre ?? '' : nombrePais(vista.pais);
    const sub = esViaje ? cuantos(vista.partes.length, 'país', 'países') : vista.tipo === 'pais' ? cuantos(vista.partes.length, 'viaje', 'viajes') : elViaje(vista.id)?.nombre ?? '';
    $('#mn-que').innerHTML = `${esViaje ? letraGrupo(elViaje(vista.id), puestoDe(vista.id)) : `<span class="mn-bandera" aria-hidden="true">${bandera(vista.pais)}</span>`}<span class="g"><strong>${esc(nombre)}</strong><small>${esc(sub)}</small></span>`;
    const tira = $('#mn-tira'), lista = piezas(), color = (p) => `var(--parada-${((p?.color ?? 0) % COLORES) + 1})`;
    tira.className = `mn-tira ${vista.tipo}`;
    tira.innerHTML = lista.length ? lista.map((p, i) => {
      const une = (q) => q?.parada !== undefined && p.parada !== undefined;
      return `<button class="${[p.vecino && 'vecino', p.suelta && 'suelta', p.hueca && 'hueca', une(lista[i - 1]) && 'une-antes', une(lista[i + 1]) && 'une-luego'].filter(Boolean).join(' ')}" style="--c:${color(p)};--antes:${color(lista[i - 1])};--luego:${color(lista[i + 1])}"${p.parada !== undefined ? ` data-parada="${p.parada}"` : p.hoja ? ` data-a="mapa-abre" data-v="${esc(p.hoja)}"` : ` data-ir="${esc(p.ir)}"`}${p.aria ? ` aria-label="${esc(p.aria)}"` : ''}>${p.dentro ?? '<i></i>'}<span>${esc(p.texto)}</span>${p.cifra ? `<small>${p.cifra}</small>` : ''}</button>`;
    }).join('') : `<p>${txt('Sin ciudades todavía. Ponlas en los gastos y saldrá el camino.')}</p>`;
    tira.scrollLeft = 0;
    pintaElegida();
  }
  function pintaElegida() {
    if (!vista) return;
    const e = vista.partes[0], p = vista.tipo === 'estancia' ? e.paradas[E.elegida] : null, viaje = vista.tipo === 'viaje' && d.viajes.get(vista.id);
    const de = p ? txt('Ver detalle') : vista.tipo === 'estancia' && d.estancias.some((x) => x.pais === e.pais && x.id !== e.id) ? txt('En este viaje') : viaje ? txt('En total') : txt('En el país');
    const cuanto = $('#mn-cuanto');
    cuanto.classList.toggle('elegida', !!p);
    cuanto.innerHTML = `<small>${de}</small><b>${p ? cifra(p, e.id, true) || '—' : viaje ? cifra({ mio: viaje.total, suyo: viaje.suyo }, viaje.id, true) : vista.tipo === 'pais' ? cifraDePais(vista, true) : cifra(e, e.id, true)}</b>`;
    for (const b of raiz.querySelectorAll('#mn-tira [data-parada]')) {
      const si = Number(b.dataset.parada) === E.elegida;
      b.setAttribute('aria-pressed', String(si));
      if (si) { const t = b.parentElement; t.scrollTo({ left: b.offsetLeft - (t.clientWidth - b.offsetWidth) / 2, behavior: quieto.matches ? 'auto' : 'smooth' }); }
    }
  }
  const claveDe = () => (vista.tipo === 'estancia' ? `estancia~${vista.id}~${vista.pais}` : vista.tipo === 'pais' ? `pais~${vista.pais}` : `viaje~${vista.id}`);
  const abre = (clave) => { const h = hojaMapa(clave); if (h) al.abre(h); };
  const nodoDe = (i) => (dibujo && vista.tipo === 'estancia' && i >= 0 ? dibujo.nodos.findIndex((n) => n.parada === i || (n.nombre === vista.partes[0].paradas[i]?.ciudad && n.parada >= 0)) : -1);
  /** Elige una ciudad del camino. Tocarla otra vez abre en qué se fue el dinero. */
  function elige(i) {
    if (i >= 0 && E.elegida === i) { const e = vista.partes[0]; return e.paradas[i].suyo ? abre(`ciudad~${e.id}~${e.pais}~${i}`) : undefined; }
    if (i === E.elegida) return;
    E.elegida = i;
    pulso = quieto.matches ? 0 : performance.now();
    pintaElegida();
    const n = dibujo?.nodos[nodoDe(i)];
    if (n && !vuelo) { // si ha quedado fuera de la pantalla, el mapa va a buscarla
      const [x, y] = proyecta(mira1, n.x, n.y);
      if (x < 24 || x > m.ancho - 24 || y < m.arriba + 10 || y > m.abajo - 10) { ponManual(true); vuelaA({ ...cam, x: n.x, y: n.y }, 620); }
    }
    pide();
  }

  // ---------- Cámara ----------
  function mide() {
    const w = lienzo.clientWidth, h = lienzo.clientHeight;
    if (!w || !h) return false;
    const suelo = parseFloat(getComputedStyle($('#mn-panel') ?? $('.mn-vacio')).bottom) || 0, techo = Math.max(...(estado.ejemplo ? [$('.mn-alto')] : [...raiz.querySelectorAll('.inicio > .fila')]).map((e) => e.offsetTop + e.offsetHeight).filter((y) => y < h / 2));
    m = medidas(w, h, techo + 6, h - suelo - ALTO_PANEL);
    dpr = Math.min(devicePixelRatio || 1, 2); dprMarcas = Math.min(devicePixelRatio || 1, 3); // las letras, al detalle de la pantalla; la tierra, con menos basta
    for (const [n, c] of Object.entries(capas)) { const r = n === 'marcas' ? dprMarcas : dpr, cw = Math.round(w * r), ch = Math.round(h * r); if (c.width !== cw || c.height !== ch) { c.width = cw; c.height = ch; } }
    pintado = '';
    return true;
  }
  /** Lleva la cámara a un sitio. Sale siempre de donde está, así que se puede cambiar de idea a mitad de camino. */
  function vuelaA(fin, ms) {
    inercia = cambio = null;
    if (!fin) return;
    if (quieto.matches || !ms) { Object.assign(cam, fin, { x: cerca(fin.x, cam.x) }); vuelo = null; } else vuelo = { ...vueloEntre(cam, fin, marcha.nivel === 2 && ms > 800 ? ms * 0.6 : ms, m), t: performance.now() };
    pide();
  }
  /** Un dedo coge el mapa: el vuelo se para ahí mismo y lo que faltaba por enrollar o encender se acaba solo. */
  function coge() {
    if (vuelo) {
      if (cam.foco !== (vista ? 1 : 0) || cam.g !== enrollado(cam.k, m, E.globo)) cambio = { g: cam.g, foco: cam.foco, t: performance.now() };
      vuelo = null;
    }
    inercia = null;
    ponManual(true);
  }
  const laVista = () => mira({ cx: cam.x, cy: cam.y, k: cam.k, g: cam.g, r: cam.k * RAD, x: m.cx, y: m.cy + Math.min(32, m.alto * 0.045) * (1 - cam.foco) });
  function desliza(dx, dy) {
    const k = cam.k * mezcla(1, Math.max(0.4, mira1.cf), cam.g);
    cam.x -= dx / k;
    cam.y = lim(cam.y - dy / k, NORTE, SUR);
  }
  /** Cambia el zoom sin que se mueva lo que hay bajo los dedos. */
  function acerca(k, w, px, py) {
    cam.k = k;
    if (!cambio) cam.g = enrollado(k, m, E.globo);
    mira1 = laVista();
    if (!w) return;
    for (let i = 0; i < (cam.g ? 6 : 1); i++) {
      const [x, y, z] = proyecta(mira1, w.x, w.y);
      if (cam.g > 0.5 && z < 0.35) break; // junto al borde del globo no se puede: gira alrededor del centro
      const e = escala(mira1);
      cam.x -= (px - x) / e;
      cam.y = lim(cam.y - (py - y) / e, NORTE, SUR);
      mira1 = laVista();
    }
  }
  const topes = (k) => { const lejos = m.kGlobo * 0.72; return k < lejos ? lejos * (k / lejos) ** 0.35 : k > ZOOM_MAX ? ZOOM_MAX * (k / ZOOM_MAX) ** 0.35 : k; };
  /** Al soltar: el mapa no se queda a medio enrollar ni pasado de zoom. */
  function asienta(px, py) {
    if (cam.g > 0 && cam.g < 1) {
      const aGlobo = cam.g > (E.globo ? 0.58 : 0.42);
      E.globo = aGlobo;
      vuelaA({ ...cam, k: aGlobo ? Math.min(cam.k, m.kGlobo * 1.6) : Math.max(cam.k, m.kPlano), g: aGlobo ? 1 : 0, foco: vista ? 1 : 0 }, 420);
    } else {
      E.globo = cam.g === 1;
      const corto = cam.g === 1 && cam.k < m.kGlobo * 0.9;
      if (corto) vuelaA({ ...cam, k: m.kGlobo, foco: vista ? 1 : 0 }, 420);
      else if (cam.k > ZOOM_MAX) { const w = desproyecta(mira1, px, py), f = 1 / cam.k - 1 / ZOOM_MAX; vuelaA({ ...cam, k: ZOOM_MAX, x: cam.x + (px - m.cx) * f, y: cam.y + (py - mira1.y) * f, foco: vista ? 1 : 0 }, w ? 320 : 0); }
    }
    if (!vista) E.casa = E.globo;
    pintaForma();
  }
  /** Al acercarse a un país mío se entra en él, y al alejarse se sale, sin tocar nada: la información llega con el zoom. */
  function segunZoom() {
    if (!mundo) return;
    if (vista) { const c = camaraDe(vista, dibujo); if (c && (cam.k < c.k * SALE || cam.g > 0.2)) { E.casa = E.globo; ponVista(null, { vuela: false }); al.vibra(); } return; }
    if (cam.g || cam.k < m.kPlano * 1.6) return;
    const iso = paisEnMundo(mundo, ((cam.x % 1000) + 1000) % 1000, cam.y), cerquita = puntos.filter((p) => Math.hypot((cerca(p.x, cam.x) - cam.x) * cam.k, (p.y - cam.y) * cam.k) < m.ancho * 0.36).sort((a, b) => Math.hypot(a.x - cam.x, a.y - cam.y) - Math.hypot(b.x - cam.x, b.y - cam.y))[0];
    const suyo = esMio.has(iso) ? iso : cerquita?.iso, v = suyo && vistaDe(d, { pais: suyo }), c = v && camaraDe(v, dibuja(v));
    if (c && cam.k >= c.k * ENTRA) { ponVista({ pais: suyo }, { vuela: false }); al.vibra(); }
  }

  // ---------- Pintar ----------
  function leeColores() {
    colores = coloresMapa(seccion);
    const s = getComputedStyle(seccion), v = (n) => s.getPropertyValue(`--mapa-${n}`).trim();
    tintas = { paradas: Array.from({ length: COLORES }, (_, i) => s.getPropertyValue(`--parada-${i + 1}`).trim()), tinta: v('tx'), tinta2: v('tx2'), borde: v('borde'), halo: v('halo'), funda: v('funda'), guia: v('guia'), punto: v('punto'), puntoBorde: v('punto-borde'), latido: v('latido'), sombra: v('caida') };
  }
  function pintaTierra(ligero) {
    const fino = ligero && marcha.nivel === 2 ? 1 : dpr;
    const sale = saliendo ? 1 - suave(performance.now() - saliendo.t, 0, 350) : 0, isos = dibujo?.isos ?? [], antes = saliendo?.dibujo.isos ?? [];
    const clave = [m.ancho, m.alto, cam.x, cam.y, cam.k, cam.g, cam.foco, isos.join(), fino, ligero].join('/');
    if (clave === pintado && !saliendo) return;
    pintado = clave;
    for (const c of [capas.globo, capas.plano]) { const cw = Math.round(m.ancho * fino); if (c.width !== cw) { c.width = cw; c.height = Math.round(m.alto * fino); } }
    const suyo = new Set(isos), previo = new Set(antes);
    const comun = { m: mundo, dpr: fino, c: colores, ligero, mios: cam.foco === 1 && !saliendo ? isos : miosTodos,
      alfa: (iso) => (saliendo && vista ? Math.max(previo.has(iso) ? sale : 0, suyo.has(iso) ? 1 - sale : 0, 1 - cam.foco - sale) : suyo.has(iso) ? 1 : previo.has(iso) ? Math.max(sale, 1 - cam.foco) : 1 - cam.foco) };
    // El globo y el plano son dos dibujos que se cambian cuando aún son casi iguales. Primero aparece el globo debajo y después
    // se va el plano: a medias los dos a la vez, la tierra se apagaba un instante.
    const deGlobo = suave(cam.g, 0, 0.06), dePlano = 1 - suave(cam.g, 0.055, 0.115);
    capas.globo.style.opacity = deGlobo;
    capas.plano.style.opacity = dePlano;
    if (deGlobo > 0) pintaGlobo(pGlobo, { ...comun, v: mira1 });
    if (dePlano > 0) pintaMundo(pPlano, { ...comun, cam: { k: cam.k, x: m.cx - cam.x * cam.k, y: mira1.y - cam.y * cam.k }, ancho: m.ancho, alto: m.alto });
  }
  function pinta(ahora, dt) {
    if (!colores) leeColores();
    mira1 = laVista();
    pintaTierra(marcha.nivel > 0 && !!(vuelo || inercia || dedos.size));
    pincel.prepara(m, dprMarcas, tintas, familia);
    const anima = { dt: quieto.matches ? 0 : dt, pulso: pulso ? 1 - suave(ahora - pulso, 0, 280) : 0 };
    let mueve = false;
    if (saliendo) pincel.ruta(mira1, saliendo.dibujo, { ...anima, alfa: 1 - suave(ahora - saliendo.t, 0, 350), trazo: 1, foco: 1, elegida: -1, destino: null, saliendo: true });
    if (cam.foco < 0.72 && !(saliendo && vista)) {
      const u = puntos.find((p) => p.iso === E.ultimo) ?? puntos[0];
      pincel.mundo(mira1, puntos, u && { ...u, nombre: nombrePais(u.iso) }, 1 - suave(cam.foco, 0.04, 0.72));
    }
    if (dibujo && cam.foco > 0.22) mueve = pincel.ruta(mira1, dibujo, { ...anima, alfa: suave(cam.foco, 0.22, 0.85), trazo: suave(cam.foco, 0.42, 1), foco: cam.foco, elegida: nodoDe(E.elegida), destino: vuelo?.fin.foco === 1 ? vuelo.fin : null });
    return mueve;
  }
  const pide = () => { if (!marco) marco = requestAnimationFrame(cuadro); };
  function cuadro(ahora) {
    marco = 0;
    if (!vivo() || !m || !mundo || !cam) return;
    const dt = ultimo ? Math.min(64, ahora - ultimo) : 16;
    ultimo = ahora;
    if (vuelo || inercia || dedos.size) anotaMarcha(marcha, dt);
    if (cambio) {
      const t = suave(ahora - cambio.t, 0, 430);
      cam.g = mezcla(cambio.g, enrollado(cam.k, m, E.globo), t);
      cam.foco = mezcla(cambio.foco, vista ? 1 : 0, t);
      if (t === 1) cambio = null;
    }
    if (vuelo) {
      const t = lim((ahora - vuelo.t) / vuelo.ms, 0, 1);
      Object.assign(cam, t === 1 ? vuelo.fin : enVuelo(vuelo, t));
      if (t === 1) vuelo = null;
    }
    if (inercia) {
      const paso = Math.min(40, Math.max(0, ahora - inercia.t)), s = Math.exp(-paso / 185);
      inercia.t = ahora;
      desliza(inercia.x * 185 * (1 - s), inercia.y * 185 * (1 - s));
      inercia.x *= s; inercia.y *= s;
      if (Math.hypot(inercia.x, inercia.y) < 0.012) inercia = null;
    }
    if (saliendo && ahora - saliendo.t > 350) saliendo = null;
    if (pulso && ahora - pulso > 280) pulso = 0;
    const mueve = pinta(ahora, dt);
    if (vuelo || cambio || inercia || saliendo || pulso || mueve) pide();
    else { ultimo = 0; paraMarcha(marcha); if (marcha.nivel && !dedos.size && pintado.endsWith('true')) { pintado = ''; pide(); } }
  }

  // ---------- Dedos ----------
  const dedos = new Map();
  let gesto = null, hueco = null, nada = 0, rueda = 0;
  const punto = (ev) => ({ x: ev.clientX - hueco.left, y: ev.clientY - hueco.top });
  const junta = () => { const [a, b] = dedos.values(); return b ? { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)) } : { ...a, d: 0 }; };
  function empieza(varios) {
    const p = junta();
    gesto = { ...p, x0: p.x, y0: p.y, t: performance.now(), t0: performance.now(), arrastra: varios, varios, vx: 0, vy: 0, zoom: gesto?.zoom ?? false };
    if (p.d) { coge(); gesto.d0 = p.d; gesto.k0 = cam.k; gesto.w = desproyecta(mira1, p.x, p.y); gesto.zoom = true; }
  }
  lienzo.addEventListener('pointerdown', (ev) => {
    if (ev.button || !m || !mira1 || dedos.size > 1) return;
    inercia = null;
    if (!dedos.size) hueco = lienzo.getBoundingClientRect();
    lienzo.setPointerCapture(ev.pointerId);
    dedos.set(ev.pointerId, punto(ev));
    if (dedos.size === 1) gesto = null;
    empieza(dedos.size > 1);
  });
  lienzo.addEventListener('pointermove', (ev) => {
    if (!dedos.has(ev.pointerId) || !gesto) return;
    dedos.set(ev.pointerId, punto(ev));
    const p = junta(), ahora = performance.now(), dx = p.x - gesto.x, dy = p.y - gesto.y, dt = Math.max(6, ahora - gesto.t);
    if (!gesto.arrastra) { if (Math.hypot(p.x - gesto.x0, p.y - gesto.y0) < 7) return; coge(); gesto.arrastra = true; }
    if (p.d) { acerca(topes((gesto.k0 * p.d) / gesto.d0), gesto.w, p.x, p.y); if (!gesto.w) desliza(dx, dy); segunZoom(); } else desliza(dx, dy);
    Object.assign(gesto, { x: p.x, y: p.y, t: ahora, vx: mezcla(gesto.vx, dx / dt, 0.52), vy: mezcla(gesto.vy, dy / dt, 0.52) });
    pide();
  });
  function suelta(ev) {
    if (!dedos.delete(ev.pointerId)) return;
    const g = gesto;
    if (dedos.size) return empieza(true); // de dos dedos a uno: sigue arrastrando sin salto
    gesto = null;
    if (ev.type === 'pointerup' && !g.arrastra) return toque(g.x0, g.y0);
    if (g.zoom) asienta(g.x, g.y);
    if (!vuelo && ev.type === 'pointerup' && !g.zoom && !quieto.matches && performance.now() - g.t < 70) inercia = { x: lim(g.vx, -2, 2), y: lim(g.vy, -2, 2), t: performance.now() };
    pide();
  }
  lienzo.addEventListener('pointerup', suelta);
  lienzo.addEventListener('pointercancel', suelta);
  function zoomPaso(f, x, y, ms) {
    coge();
    const k = topes(lim(cam.k * f, m.kGlobo * 0.72, ZOOM_MAX));
    if (ms && !cam.g && enrollado(k, m, false) === 0) { const q = 1 / cam.k - 1 / k; vuelaA({ ...cam, k, x: cam.x + (x - m.cx) * q, y: lim(cam.y + (y - mira1.y) * q, NORTE, SUR), foco: vista ? 1 : 0 }, ms); return void setTimeout(() => vivo() && segunZoom(), ms + 20); }
    acerca(k, desproyecta(mira1, x, y), x, y);
    segunZoom();
    clearTimeout(rueda);
    rueda = setTimeout(() => { if (vivo() && !dedos.size && !vuelo) { asienta(x, y); pide(); } }, 170);
    pide();
  }
  lienzo.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    if (!m || !mira1) return;
    hueco = lienzo.getBoundingClientRect();
    const p = punto(ev);
    zoomPaso(Math.exp(lim(-ev.deltaY * (ev.ctrlKey ? 0.012 : 0.0022), -0.45, 0.45)), p.x, p.y);
  }, { passive: false });
  lienzo.addEventListener('keydown', (ev) => {
    const paso = { ArrowLeft: [50, 0], ArrowRight: [-50, 0], ArrowUp: [0, 50], ArrowDown: [0, -50] }[ev.key];
    if (paso) { ev.preventDefault(); coge(); desliza(...paso); pide(); }
    if ('+=-'.includes(ev.key)) zoomPaso(ev.key === '-' ? 0.7 : 1.43, m.cx, mira1.y, 290);
  });
  function toque(x, y) {
    const t = pincel.tocado(x, y);
    if (t?.i !== undefined && vista) {
      const n = dibujo.nodos[t.i];
      al.vibra();
      if (n.va) return va(n.va);
      if (n.parada >= 0) return elige(n.parada);
      return abre(claveDe());
    }
    if (vuelo && vista) return;
    const w = desproyecta(mira1, x, y), debajo = w && paisEnMundo(mundo, ((w.x % 1000) + 1000) % 1000, w.y), iso = t?.w ? t.iso : esMio.has(debajo) ? debajo : t?.iso ?? debajo;
    if (iso && esMio.has(iso) && !(vista && dibujo.isos.includes(iso))) { al.vibra(); return va({ pais: iso }); }
    if (performance.now() - nada < 300) { nada = 0; return zoomPaso(2.2, x, y, 290); } // doble toque donde no hay nada: acerca
    nada = performance.now();
    if (vista && E.elegida >= 0) return elige(-1);
    if (!vista && iso) al.avisa(estado.ejemplo ? txt('En el ejemplo no hay viajes a {iso}', { iso: nombrePais(iso) }) : txt('Aún no tienes Trikis en {iso}', { iso: nombrePais(iso) }));
  }

  // ---------- Botones ----------
  $('#mn-tira')?.addEventListener('click', (ev) => {
    const b = ev.target.closest('button');
    if (b?.dataset.parada !== undefined) { al.vibra(); elige(Number(b.dataset.parada)); } else if (b?.dataset.ir) { al.vibra(); const [id, pais] = b.dataset.ir.split('~'); va({ id, pais }); }
  });
  $('#mn-que')?.addEventListener('click', () => vista && abre(claveDe()));
  $('#mn-cuanto')?.addEventListener('click', () => { if (vista) { if (E.elegida >= 0) elige(E.elegida); else abre(claveDe()); } });
  $('#mn-volver').addEventListener('click', () => { E.elegida = -1; atras(); });
  $('#mp-todo').addEventListener('click', () => { ponManual(false); if (!d.paises.length) E.casa = true; /* vacío no hay botón de globo con el que recuperarlo */ if (!vista) E.globo = E.casa; pintaForma(); vuelaA(destino(), 800); });
  const forma = (globo) => { if (vista || (E.globo === globo && !E.manual)) return; E.globo = E.casa = globo; ponManual(false); pintaForma(); vuelaA(camaraMundo(), 1100); };
  $('#mn-es-globo').addEventListener('click', () => forma(true));
  $('#mn-es-plano').addEventListener('click', () => forma(false));
  $('#mp-volver')?.addEventListener('click', () => cambia(false));
  function cambia(aEjemplo) {
    if (!vivo() || estado.ejemplo === aEjemplo) return;
    estado.ejemplo = aEjemplo;
    Object.assign(E, { cam: null, v: null, padre: null, globo: true, casa: true, manual: false, elegida: -1, ultimo: null });
    seccion.outerHTML = pintaMapa();
    enciendeMapa(raiz, al);
  }

  // ---------- Encender ----------
  function junto() { // un punto por ciudad distinta, del viaje más reciente al más antiguo
    const vistas = new Set();
    return d.estancias.flatMap((e) => {
      const ps = e.paradas.map((p) => ({ clave: `${e.pais}|${p.ciudad}`, s: sitio(e.pais, p.ciudad) })).filter((p) => p.s && !vistas.has(p.clave) && vistas.add(p.clave)).map((p) => ({ ...p.s, iso: e.pais }));
      return ps.length || d.estancias.some((o) => o !== e && o.pais === e.pais) ? ps : [{ ...centroDe(caja(e.pais)), iso: e.pais }].filter((p) => p.x);
    });
  }
  function arranca() {
    if (!mundo || !mide()) return;
    puntos = junto();
    vista = E.v && vistaDe(d, E.v);
    if (!vista) E.v = E.padre = null;
    dibujo = vista && dibuja(vista);
    const primera = !cam;
    cam = E.cam ??= destino();
    ponManual(E.manual);
    pintaPanel();
    if (primera && !vista && !quieto.matches && !E.visto) { // la primera vez, el globo llega girando
      const fin = { ...cam };
      Object.assign(cam, { x: fin.x - 70, k: fin.k * 0.82 });
      vuelaA(fin, 1100);
    }
    E.visto = true;
    setTimeout(() => { const antes = m.arriba; if (vivo() && mide() && m.arriba !== antes && !E.manual) vuelaA(destino(), 420); }, 1200);
    seccion.classList.add('listo');
    pide();
    if (E.vuelo) { const id = E.vuelo; E.vuelo = null; setTimeout(() => vivo() && va({ id }), 420); }
  }
  mando = { va: (q) => vivo() && va(q), atras: () => vivo() && atras(), cambia };
  // Para el recorrido automático (tests/recorrido): lo que hay pintado en un lienzo no se puede leer de la página.
  // Para las pruebas: dónde está la cámara, qué hay pintado y qué punto del mundo hay en uno de la pantalla.
  lienzo.bajo = (x, y) => (mira1 ? desproyecta(mira1, x, y) : null);
  lienzo.mapa = () => ({ k: cam?.k, cx: cam?.x, cy: cam?.y, x: m && cam ? m.cx - cam.x * cam.k : 0, y: mira1 && cam ? mira1.y - cam.y * cam.k : 0, globo: cam?.g, foco: cam?.foco, nivel: marcha.nivel, quieto: !(vuelo || cambio || inercia || saliendo || marco), vista: E.v, elegida: E.elegida, paises: miosTodos.length, caminos: dibujo?.caminos.length ?? 0, puntos: puntos.length, tocables: pincel.toques() });
  Promise.all([cargaMundo(), cargaCiudades().catch(() => null)]).then(([p]) => { if (vivo()) { mundo = preparaMundo(p); preparaGlobo(mundo); arranca(); } }, () => vivo() && al.avisa(txt('No se ha podido cargar el mapa')));
  vigia?.disconnect();
  vigia = new ResizeObserver(() => {
    if (!vivo() || !mundo || (m && m.ancho === lienzo.clientWidth && m.alto === lienzo.clientHeight)) return;
    if (!cam) return arranca();
    if (!mide()) return;
    if (!E.manual) { vuelo = null; Object.assign(cam, destino()); }
    pide();
  });
  vigia.observe(lienzo);
  tintes?.disconnect();
  tintes = new MutationObserver(() => { colores = null; pintado = ''; if (vivo()) pide(); }); // al cambiar de tema, los lienzos se pintan con los otros colores
  tintes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
}
