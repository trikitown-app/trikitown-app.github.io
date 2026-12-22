// Mapa de Trikis (SPEC 3.21): el mundo con los países donde tengo grupos y lo que llevo gastado en cada uno.
// El mapa se mueve como algo físico: sigue al dedo, conserva la velocidad al soltar y da la vuelta al globo de lado a lado.
import { miMoneda } from '../ajustes/ajustes.js?v=0.9.39';
import * as A from '../../lib/almacen.js?v=0.9.39';
import { formato } from '../../domain/dinero.js?v=0.9.39';
import { porPais, piezasDe, cajaDePuntos, sitiosDelRecuerdo, paisTocado } from '../../domain/mapa.js?v=0.9.39';
import { nombresPorZoom, cifrasParadas, sitiosDelViaje, tramos } from '../../domain/viaje.js?v=0.9.39';
import { partesDe } from '../../domain/saldos.js?v=0.9.39';
import { cambioEntre } from '../../domain/monedas.js?v=0.9.39';
import { guardados, cambios } from '../../lib/cambio.js?v=0.9.39';
import { esc, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.39';
import { preparaMundo, pintaMundo, pintaCaminos, paisEnMundo, coloresMapa } from '../../ui/mundo.js?v=0.9.39';
import { mira, proyecta, desproyecta, escala, preparaGlobo, pintaGlobo, aLat, aY, RAD } from '../../ui/globo.js?v=0.9.39';
import { nombrePais, bandera, cargaMundo, cargaCiudades, elMundo, posCiudad, hayCiudades } from '../../lib/lugares.js?v=0.9.39';
import { txt } from '../../lib/idioma.js?v=0.9.39';
import { mapaDeEjemplo } from './mapa-ejemplo.js?v=0.9.39';

/** Las partes de cada país (islas, exclaves), leídas de su dibujo una sola vez. */
const partes = new Map();
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const FLECHA = 'M6 9l6 6 6-6';
const ENTERO = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5'; // pantalla completa
const ENCUADRA = 'M12 3v4M12 17v4M3 12h4M17 12h4M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9z'; // volver a verlo todo

// ---------- Datos ----------

/** Mis grupos (también los archivados: son viajes que he hecho), con su lugar y lo que llevo gastado yo. El ejemplo nunca cuenta (SPEC 3.22). */
function sitiosMios() {
  // Lo gastado se suma en «tu moneda» (SPEC 3.25): los grupos en otra moneda, al último cambio del BCE guardado.
  const tabla = guardados()?.tabla;
  sinCambio = [];
  // Solo los viajes que he llevado a mi mapa (SPEC 3.36): un sitio por país (los de sus paradas y sus destinos), con lo que gasté yo allí.
  // En un viaje de varios países, lo que no es de ninguno llega como «Todo el viaje» (SPEC 3.37).
  const grupos = A.grupos().filter((g) => g.yo && !A.esEjemplo(g) && A.miMapa(g)).flatMap((g) => {
    const k = A.cuentas(g);
    const x = cambioEntre(A.monedaDe(g), miMoneda(), tabla);
    if (!x) sinCambio.push(g.id);
    // `suyo`: lo mismo sin convertir, en la moneda del grupo, para el panel del país.
    return sitiosDelViaje(g.id, A.miMapa(g), k.vivos, (v) => partesDe(v, k.orden)[g.yo] ?? 0, A.destinosDe(g)).map((s) => ({ ...s, suyo: s.mio, mio: Math.round(s.mio * x) }));
  });
  // Los recuerdos (grupos eliminados solo de la lista, SPEC 3.22) cuentan igual; su id lleva «r:» delante.
  const vivos = new Set(grupos.map((s) => s.id));
  const idos = A.recuerdos().filter((r) => !vivos.has(r.id)).flatMap((r) => {
    const x = cambioRecuerdo(r, tabla);
    if (!x) sinCambio.push(`r:${r.id}`);
    return sitiosDelRecuerdo(r).map((s) => ({ ...s, id: `r:${r.id}`, suyo: s.mio, mio: Math.round(s.mio * x) }));
  });
  return [...grupos, ...idos];
}
/** El cambio de un recuerdo a «tu moneda». Los antiguos no guardaban la suya: valen tal cual, como siempre. */
const cambioRecuerdo = (r, tabla) => (r.moneda ? cambioEntre(r.moneda, miMoneda(), tabla) : 1);
/**
 * El camino de cada viaje que llevé a mi mapa (SPEC 3.35 y 3.36), un tramo por país: el camino une las paradas de un país
 * y no cruza de uno a otro (SPEC 3.37). Cada parada, con lo que gasté yo en ella, en «tu moneda». El ejemplo nunca cuenta.
 * Sin cambio guardado, o en una ciudad añadida a mano, la parada sale sin cifra. Un viaje de una sola parada no tiene camino.
 */
function caminosMios() {
  const tabla = guardados()?.tabla;
  const mios = A.grupos().filter((g) => g.yo && !A.esEjemplo(g) && A.miMapa(g));
  const vivos = new Set(mios.map((g) => g.id));
  const idos = A.recuerdos().filter((r) => !vivos.has(r.id) && r.paradas?.length > 1).flatMap((r) => {
    const x = cambioRecuerdo(r, tabla);
    return tramos(r.paradas.map((p) => ({ ...p, mio: x && p.mio !== undefined ? Math.round(p.mio * x) : null }))).map((paradas) => ({ id: `r:${r.id}`, paradas }));
  });
  return [...mios.flatMap((g) => {
    const k = A.cuentas(g);
    const x = cambioEntre(A.monedaDe(g), miMoneda(), tabla);
    const ps = cifrasParadas(A.miMapa(g), k.vivos, (v) => partesDe(v, k.orden)[g.yo] ?? 0).map((p) => ({ ...p, mio: x && p.gastos ? Math.round(p.total * x) : null }));
    return ps.length > 1 ? tramos(ps).map((paradas) => ({ id: g.id, paradas })) : [];
  }), ...idos];
}
/** Grupos en otra moneda que no suman porque no hay cambio guardado. */
let sinCambio = [];
const recuerdo = (id) => (id.startsWith('r:') ? A.recuerdos().find((r) => r.id === id.slice(2)) ?? null : null);
/** Países en los que ya tengo Trikis. Siempre los míos de verdad, también con el mapa de ejemplo a la vista (SPEC 3.38). */
export const misPaises = () => porPais(sitiosMios()).paises.map((p) => p.iso);

// El mapa de ejemplo (SPEC 3.38): mientras se ve, el mapa saca de él sus sitios y sus caminos en vez de mis grupos.
let delEjemplo = null;
const ejemplo = () => (delEjemplo ??= mapaDeEjemplo());
function misSitios() {
  if (!E.ejemplo) return sitiosMios();
  sinCambio = [];
  return ejemplo().sitios;
}
const misCaminos = () => (E.ejemplo ? ejemplo().caminos : caminosMios());

/** Los viajes del mapa, del más reciente al más antiguo: qué países y ciudades, y lo gastado. Los que no tienen país no salen. */
function misViajes(sitios) {
  const v = new Map();
  for (const s of sitios) {
    if (!v.has(s.id)) v.set(s.id, { id: s.id, gastado: 0, paises: [], ciudades: [] });
    const x = v.get(s.id);
    x.gastado += s.mio;
    if (s.pais && !x.paises.includes(s.pais)) x.paises.push(s.pais);
    x.ciudades.push(...(s.ciudades ?? [s.ciudad]).filter(Boolean));
  }
  const orden = [...v.values()].filter((x) => x.paises.length);
  return E.ejemplo ? orden.reverse() : orden; // el ejemplo está escrito del primero al último; mis Trikis ya van con el último arriba
}
const elViaje = (id) => (E.ejemplo ? ejemplo().viajes.get(id) : A.grupo(id) ?? recuerdo(id));

// ---------- HTML ----------

const dibujo = (d) => `<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${d}"/></svg>`;

/** La vista Mapa de Inicio. Lo que se mueve lo pone `enciendeMapa` cuando ya está en la página. */
export function pintaMapa() {
  const sitios = misSitios();
  const r = porPais(sitios);
  if (sinCambio.length) cambios(); // para la próxima vez que se pinte
  const nombre = (id) => elViaje(id)?.nombre ?? '';
  const filas = r.paises.map((p) => `<button class="mp-pais" data-iso="${p.iso}"><em>${bandera(p.iso)}</em>
      <span class="g"><span class="t">${esc(nombrePais(p.iso))}</span>
      <span class="mut">${cuantos(p.grupos.length, 'Triki', 'Trikis')}${p.ciudades.length ? ` · ${esc(p.ciudades.join(', '))}` : ''}</span>
      <span class="mp-barra"><i></i></span></span>
      <span class="mp-cifra">${formato(p.gastado, miMoneda())}</span></button>`).join('');
  // Lo que en un viaje de varios países no es de ninguno (SPEC 3.37): cuenta arriba, en «Gastado», y aquí tiene su fila.
  const resto = r.todo.gastado ? `<div class="mp-pais mp-resto"><em aria-hidden="true">🌍</em>
      <span class="g"><span class="t">${txt('Todo el viaje')}</span><span class="mut">${txt('Lo que no es de un solo país')}</span></span>
      <span class="mp-cifra">${formato(r.todo.gastado, miMoneda())}</span></div>` : '';
  const viajes = misViajes(sitios);
  const filasViaje = viajes.map((v, i) => `<button class="mp-pais mp-viaje" data-viaje="${esc(v.id)}">${letraGrupo(elViaje(v.id), i)}
      <span class="g"><span class="t">${esc(nombre(v.id))}</span><span class="mut">${v.paises.map((p) => bandera(p)).join(' ')} ${esc([...new Set(v.ciudades)].join(', ') || v.paises.map(nombrePais).join(', '))}</span></span>
      <span class="mp-cifra">${formato(v.gastado, miMoneda())}</span></button>`).join('');
  const verEjemplo = `<button class="enlace mp-ver-ejemplo" id="mp-ver-ejemplo">${txt('Ver un mapa de ejemplo')}</button>`;
  const porViaje = E.lista === 'viajes';
  // El ejemplo se ve siempre a pantalla completa; el mío, al tocar su botón.
  return `<section id="mapa" class="${E.ejemplo ? 'de-ejemplo' : r.paises.length ? '' : 'vacio'}${enMapaEntero() ? ' entero' : ''}" aria-label="${E.ejemplo ? txt('Mapa de ejemplo') : txt('Mapa de tus Trikis')}">
    <div class="mp-caja">
      <div class="mp-lienzo" id="mp-lienzo"><canvas id="mp-tierra" aria-hidden="true"></canvas><canvas id="mp-rutas" aria-hidden="true"></canvas><div id="mp-marcas"></div></div>
      <div class="mp-alto"><h2 class="mp-titulo">${E.ejemplo ? txt('Mapa de ejemplo') : txt('Tu mapa')}</h2>
      ${r.paises.length ? `<dl class="mp-resumen">
        <div><dt>${txt('Gastado')}</dt><dd>${formato(r.total, miMoneda())}</dd></div>
        <div><dt>${r.paises.length === 1 ? txt('País') : txt('Países')}</dt><dd>${r.paises.length}</dd></div>
        <div><dt>${r.ciudades === 1 ? txt('Ciudad') : txt('Ciudades')}</dt><dd>${r.ciudades}</dd></div></dl>` : ''}</div>
      <div class="mp-botones">${E.ejemplo
        ? `<button class="round" id="mp-volver" aria-label="${txt('Cerrar el mapa de ejemplo')}">${icono(I.quitar)}</button>`
        : `<button class="round" id="mp-entero" aria-pressed="${E.entero}" aria-label="${txt('Mapa a pantalla completa')}">${dibujo(ENTERO)}${icono(I.quitar)}</button>`}
      <button class="round" id="mp-todo" hidden aria-label="${txt('Ver todos mis Trikis')}">${dibujo(ENCUADRA)}</button></div>
    </div>
    <div class="mp-paises${E.abierto && r.paises.length ? ' abierto' : ''}" id="mp-paises">${r.paises.length
      ? `<button class="mp-despliega" aria-expanded="${E.abierto}">${txt('Países y viajes')}<svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${FLECHA}"/></svg></button>
        <div class="mp-plegable"><div>
        <div class="seg mp-pestanas" role="group" aria-label="${txt('Cómo ver la lista')}" data-i="${porViaje ? 1 : 0}"><i></i><button data-lista="paises" class="${porViaje ? '' : 'on'}" aria-pressed="${!porViaje}">${txt('Países')} ${r.paises.length}</button><button data-lista="viajes" class="${porViaje ? 'on' : ''}" aria-pressed="${porViaje}">${txt('Viajes')} ${viajes.length}</button></div>
        <div class="mp-lista" data-lista="paises"${porViaje ? ' hidden' : ''}>${filas}${resto}</div>
        <div class="mp-lista" data-lista="viajes"${porViaje ? '' : ' hidden'}>${filasViaje}</div>
        ${sinCambio.length ? `<p class="mp-nota">${txt('{length} en otra moneda no suman: falta el cambio del BCE. Se trae con conexión.', { length: cuantos(sinCambio.length, 'Triki', 'Trikis') })}</p>` : ''}
        ${r.sinLugar.length ? `<p class="mp-nota">${txt('{length} sin lugar: {nombre}', { length: cuantos(r.sinLugar.length, 'Triki', 'Trikis'), nombre: esc(r.sinLugar.map(nombre).join(', ')) })}</p>` : ''}
        ${E.ejemplo ? '' : `<p class="mp-pie">${verEjemplo}</p>`}</div></div>`
      : `<p class="mp-nota">${txt('Lleva un viaje a tu mapa y se iluminará aquí. Al cerrar el Triki, o en Saldos con «Llevar a mi mapa».')}</p>${verEjemplo}`}</div>
  </section>`;
}

/** Panel de un país: sus grupos y lo gastado en cada uno. Tocar uno lo abre; en el mapa de ejemplo, lo enseña en el mapa. */
export function hojaPais(iso) {
  const sitios = misSitios();
  const p = porPais(sitios).paises.find((x) => x.iso === iso);
  if (!p) return '';
  const todos = A.grupos();
  return `<div class="grab"></div><div class="fila"><span class="mp-bandera" aria-hidden="true">${bandera(iso)}</span><div class="g"><h1>${esc(nombrePais(iso))}</h1>
    <p class="mut peq">${txt('{length} · {importe} gastados', { length: cuantos(p.grupos.length, 'Triki', 'Trikis'), importe: formato(p.gastado, miMoneda()) })}</p></div></div>
    ${E.ejemplo ? `<p class="mut peq mp-aviso">${txt('Son viajes de ejemplo. Toca uno para verlo en el mapa.')}</p>` : ''}
    <div class="card">${p.grupos.map((id, i) => {
      // Un viaje del ejemplo (SPEC 3.38) no es un Triki: no se abre, pero el mapa vuela a él.
      const v = E.ejemplo ? ejemplo().viajes.get(id) : null;
      if (v) {
        const s = sitios.find((x) => x.id === id && x.pais === iso);
        return `<button class="row mp-de-ejemplo" data-a="viaje-en-mapa" data-v="${esc(id)}">${letraGrupo(v, i)}
          <span class="g"><span class="t">${esc(v.nombre)}</span><span class="mut">${s?.ciudades?.length ? `${esc(s.ciudades.join(', '))} · ` : ''}${cuantos(v.personas, 'persona', 'personas')}</span></span>
          <span class="r"><span class="t">${formato(s?.suyo ?? 0, miMoneda())}</span><span class="mut">${txt('gastado')}</span></span></button>`;
      }
      const r = recuerdo(id);
      // Un recuerdo no se abre: el grupo ya no existe. Se puede quitar del mapa.
      const suyo = sitios.find((x) => x.id === id && x.pais === iso);
      if (r) return `<div class="row mp-recuerdo">${letraGrupo(r, 0)}
        <span class="g"><span class="t">${esc(r.nombre)}</span><span class="mut"><span class="etiqueta">${txt('Eliminado')}</span>${suyo?.ciudades?.length ? esc(suyo.ciudades.join(', ')) : ''}</span></span>
        <span class="r"><span class="t">${formato(suyo?.suyo ?? 0, r.moneda ?? miMoneda())}</span><span class="mut">${txt('gastado')}</span></span>
        <button class="round mp-quita" data-a="quitar-recuerdo" data-v="${esc(r.id)}" aria-label="${txt('Quitar «{nombre}» del mapa', { nombre: esc(r.nombre) })}">${icono(I.quitar)}</button></div>`;
      // De un viaje por varios países, aquí salen sus ciudades de este país y lo que gasté en él (SPEC 3.36).
      const g = A.grupo(id);
      const s = sitios.find((x) => x.id === id && x.pais === iso);
      return `<button class="row" data-a="abrir-del-mapa" data-v="${g.id}">${letraGrupo(g, todos.indexOf(g))}
        <span class="g"><span class="t">${esc(g.nombre)}</span><span class="mut">${s?.ciudades?.length ? `${esc(s.ciudades.join(', '))} · ` : ''}${cuantos(g.miembros.length, 'persona', 'personas')}</span></span>
        <span class="r"><span class="t">${formato(s?.suyo ?? 0, A.monedaDe(g))}</span><span class="mut">${txt('gastado')}</span></span></button>`;
    }).join('')}</div>`;
}

// ---------- Cámara: pantalla = mundo · k + t ----------
// El estado vive aquí, fuera de la página: Inicio se repinta a menudo y el mapa debe seguir donde estaba.

const MUNDO = { x0: 0, x1: 1000, y0: 30, y1: 700 };
const ANCHO_MUNDO = MUNDO.x1 - MUNDO.x0;
const MARGEN = { arriba: 14, abajo: 60, lado: 28 }; // aire alrededor de lo que se encuadra, además de lo que tapan las cifras y la lista
// Cuánto hay que acercarse (píxeles por unidad del mundo) para ver el camino de los viajes y, después, los nombres y lo gastado.
// Encuadrar un país grande como la India deja unos 4: ahí ya se ve el camino. Los nombres salen al acercarse más,
// cada uno en el primer zoom en que cabe sin pisar a otro (las ciudades apiñadas, más tarde).
// De lejos no hay puntos, solo países: salen pequeños desde K_PUNTOS y crecen con los nombres.
const K_PUNTOS = 1.8, K_CAMINO = 2.6, K_NOMBRES = [6, 9, 13, 19, 27];
/** Un país más pequeño que esto (en unidades del mundo: Malta, Maldivas) no se vería de lejos: conserva un punto. */
const PAIS_DIMINUTO = 4;
const NACE = 250; // lo que tarda en iluminarse un país nuevo
// Más lejos del mapa plano, el mapa se enrolla y es un globo (22/12/2026, lo pide Luis). En veces el zoom que enseña el plano entero:
// de 1 a `desde` se enrolla; de `desde` a `hasta` el globo se hace pequeño. Al soltar a medias, acaba en lo que esté más cerca.
const GLOBO = { desde: 0.72, hasta: 0.5, suelta: 0.42, polo: (72 * Math.PI) / 180 };
const E = { cam: { k: 1, x: 0, y: 0 }, vuelo: null, encuadrado: false, auto: null, abierto: false, pintados: new Set(), alto: 0, ancho: 0, ejemplo: false, entra: false, // `auto`: a dónde llevó el mapa el último «Ver todos»
  entero: false, movido: false, lista: 'paises' }; // `entero`: a pantalla completa; `movido`: ya no está donde lo dejó «Ver todos»
let vigia = null; // el que avisa de cambios de tamaño del mapa anterior
let anim = 0;
const apuro = { ligero: false, dpr: 3 }; // lo que hay que recortar mientras el mapa se mueve, si el móvil no llega (`ajustaDetalle`)
let turno = 0;
let mando = null; // lo que se le puede pedir desde fuera al mapa encendido

/** ¿Ocupa el mapa toda la pantalla? El de ejemplo, siempre. */
export const enMapaEntero = () => E.ejemplo || E.entero;
/** Lleva el mapa a un viaje: su camino y sus nombres, encuadrados. */
export const viajeEnMapa = (id) => mando?.vuelaViaje(id);

const tramo = (v, desde, hasta) => Math.min(1, Math.max(0, (v - desde) / (hasta - desde))); // de 0 a 1 según se pasa de un zoom a otro

/**
 * Pone en marcha el mapa recién pintado: dibuja el mundo, coloca la cámara y escucha los gestos.
 * @param {HTMLElement} raiz la pantalla de Inicio
 * @param {{ abrePais: (iso: string) => void, avisa: (texto: string) => void, veEjemplo: () => void, aLista: () => void }} al qué hacer al tocar un país, al abrir el ejemplo y al dejar el ejemplo sin tener Trikis
 */
export function enciendeMapa(raiz, al) {
  const lienzo = raiz.querySelector('#mp-lienzo');
  if (!lienzo) return;
  const yo = ++turno;
  const $ = (s) => raiz.querySelector(s);
  const seccion = $('#mapa'), marcas = $('#mp-marcas'), lista = $('#mp-paises'), inicio = seccion.closest('.inicio');
  const tierra = $('#mp-tierra').getContext('2d'), camino = $('#mp-rutas').getContext('2d');
  const cam = E.cam;
  const r = porPais(misSitios());
  const gastado = new Map(r.paises.map((p) => [p.iso, p.gastado]));
  let mundo = null, colores = null, rutas = [], puntos = [], tocado = null, vistos = 0, tocables = { nombres: [], puntos: [] };
  let nuevos = new Set(), nacen = 0, globo = null; // `globo`: desde dónde se mira, si está enrollado
  let ancho = 0, alto = 0, tope = 0, pie = 0, kMin = 1, kMax = 1, pendiente = false;
  let mx0 = 0, my0 = 0, libre = 1; // el centro de lo que se ve entre las cifras y la lista, y cuánto cabe ahí: el sitio del globo
  const dprMax = Math.min(3, devicePixelRatio || 1);
  let dpr = dprMax, ligero = false, ultimo = 0, ritmo = 16, reposo = 0;
  cancelAnimationFrame(anim);
  anim = 0;
  inicio?.classList.toggle('mapa-entero', enMapaEntero());

  function mide() {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    const entero = seccion.classList.contains('entero'), arriba = $('.mp-alto'), asa = lista.querySelector('.mp-despliega');
    tope = arriba.offsetTop + arriba.offsetHeight; // hasta dónde llegan el título y las cifras
    pie = entero && asa ? asa.offsetHeight + (parseFloat(getComputedStyle(lista).paddingTop) || 0) + (parseFloat(getComputedStyle(lista).paddingBottom) || 0) : 0; // lo que asoma la lista
    kMin = Math.max(ancho / ANCHO_MUNDO, alto / (MUNDO.y1 - MUNDO.y0)) || 1;
    kMax = kMin * 28;
    mx0 = ancho / 2; my0 = (tope + alto - pie) / 2; libre = Math.max(120, Math.min(ancho, alto - pie - tope));
    return ancho > 0 && alto > 0;
  }
  /** Al cambiar de tamaño, el globo sigue siendo el mismo trozo de pantalla y mira al mismo sitio. */
  function remide() {
    const lejos = kMin > 0 && cam.k < kMin && ancho ? { s: cam.k / kMin, ...centro() } : null;
    const bien = mide();
    if (bien && lejos) ponCentro(lejos.cx, lejos.cy, lejos.s * kMin);
    return bien;
  }

  // ---------- El globo ----------
  const centro = (c = cam) => ({ cx: (mx0 - c.x) / c.k, cy: (my0 - c.y) / c.k });
  const ponCentro = (cx, cy, k = cam.k) => Object.assign(cam, { k, x: mx0 - cx * k, y: my0 - cy * k });
  /** Cuánto se ha enrollado a este zoom: 0, plano; 1, globo. */
  const enrollado = (k) => tramo(1 - k / kMin, 0, 1 - GLOBO.desde);
  const enGlobo = () => cam.k < kMin * 0.9999;
  function vista() {
    const { cx, cy } = centro(), t = enrollado(cam.k), s = cam.k / kMin, grande = libre * 0.455;
    // Empieza con la escala del plano, para que el centro no dé un salto, y acaba en lo que cabe en la pantalla.
    const plano = (RAD * kMin) / Math.max(0.4, Math.cos(aLat(cy)));
    const r = t < 1 ? plano * (grande / plano) ** t : grande * (0.66 / 1) ** tramo(GLOBO.desde - s, 0, GLOBO.desde - GLOBO.hasta);
    return mira({ g: t * t * (3 - 2 * t), k: cam.k, cx, cy, r, x: mx0, y: my0 });
  }
  /** Gira el globo lo que se ha movido el dedo, desde donde estaba al apoyarlo. */
  function gira(desde, dx, dy) {
    const { r } = vista(), lat = aLat(desde.cy) + dy / r, tope90 = GLOBO.polo;
    const cede90 = lat > tope90 ? tope90 + (lat - tope90) * 0.25 : lat < -tope90 ? -tope90 + (lat + tope90) * 0.25 : lat;
    const nueva = Math.min(1.45, Math.max(-1.45, cede90));
    ponCentro(desde.cx - (dx * RAD) / (r * Math.max(0.5, Math.cos(nueva))), aY(nueva));
  }
  /** Cambia el zoom sin que se mueva lo que hay bajo los dedos. Junto al borde del globo no se puede: ahí gira alrededor del centro. */
  function agarra(k, w, px, py) {
    let { cx, cy } = centro();
    ponCentro(cx, cy, k);
    if (!w) return;
    for (let i = 0; i < 6; i++) {
      const v = vista(), [x, y, z] = proyecta(v, w.x, w.y);
      if (v.g > 0.5 && z < 0.35) break;
      const e = escala(v);
      cx -= (px - x) / e; cy = Math.min(aY(-GLOBO.polo), Math.max(aY(GLOBO.polo), cy - (py - y) / e));
      ponCentro(cx, cy);
    }
  }
  /** De lado a lado el mapa no tiene tope: da la vuelta. Solo hay límites arriba y abajo. */
  const limites = (k) => ({ yMin: alto - pie - MUNDO.y1 * k, yMax: -MUNDO.y0 * k });
  function dentro(c) {
    let { x, y } = c, k = Math.min(kMax, Math.max(kMin * GLOBO.hasta, c.k));
    if (k < kMin) {
      const t = enrollado(k), { cx, cy } = centro(c);
      if (t < 1) k = kMin * (t > GLOBO.suelta ? GLOBO.desde : 1); // a medio enrollar no se queda
      x = mx0 - cx * k;
      y = my0 - cy * k;
      if (k < kMin) return { k, x, y: my0 - Math.min(aY(-GLOBO.polo), Math.max(aY(GLOBO.polo), cy)) * k };
    }
    const l = limites(k);
    return { k, x, y: Math.min(l.yMax, Math.max(l.yMin, y)) };
  }
  /** Pasado el borde de arriba o de abajo, el mapa sigue al dedo cada vez menos. */
  const cede = (sobra, dim) => (sobra * dim * 0.55) / (dim + 0.55 * Math.abs(sobra));
  function conGoma(x, y, k) {
    const l = limites(k);
    if (y > l.yMax) y = l.yMax + cede(y - l.yMax, alto);
    else if (y < l.yMin) y = l.yMin + cede(y - l.yMin, alto);
    return { x, y };
  }

  // ---------- Pintar ----------
  function pinta() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(pintaYa);
  }
  /** El lienzo, del tamaño de la pantalla en píxeles de verdad. Si el móvil no llega, mientras se mueve dibuja en ligero
   *  (y, si aún así no llega, con menos píxeles) y lo repone al parar. Lo que aprende vale para la próxima vez. */
  function ajustaDetalle(ahora) {
    const dt = ahora - ultimo;
    ultimo = ahora;
    const mueve = dt < 250;
    if (mueve) {
      ritmo = ritmo * 0.75 + dt * 0.25;
      if (ritmo > 24) { if (!apuro.ligero) apuro.ligero = true; else apuro.dpr = Math.max(1, apuro.dpr / 1.5); ritmo = 16; }
    } else ritmo = 16;
    ligero = mueve && apuro.ligero;
    dpr = mueve ? Math.min(dprMax, apuro.dpr) : dprMax;
    clearTimeout(reposo);
    if (ligero || dpr < dprMax) reposo = setTimeout(() => { if (vivo()) { ultimo = 0; pinta(); } }, 160);
    for (const { canvas } of [tierra, camino]) {
      const w = Math.round(ancho * dpr), h = Math.round(alto * dpr);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
    }
  }
  function pintaYa(ahora) {
    pendiente = false;
    if (!vivo() || !mundo || !ancho) return;
    ajustaDetalle(ahora);
    colores ??= coloresMapa(seccion);
    const { k } = cam, nace = nuevos.size && !quieto.matches ? tramo(ahora - nacen, 0, NACE) : 1;
    const v = enGlobo() ? vista() : null;
    const comun = { m: mundo, dpr, c: colores, mios: r.paises.map((p) => p.iso), alfa: (iso) => (nuevos.has(iso) ? nace : 1), toca: tocado, ligero };
    globo = v;
    if (v) pintaGlobo(tierra, { ...comun, v }); else pintaMundo(tierra, { ...comun, cam, ancho, alto });
    const huecos = [], tapan = pintaNombres(huecos);
    const vuelta = ANCHO_MUNDO * k, grande = tramo(k, K_NOMBRES[0] - 1, K_NOMBRES[0]), salen = tramo(k, K_PUNTOS, K_PUNTOS + 0.3);
    const ves = [];
    for (const p of puntos) {
      const alfa = p.siempre && !(p.enRuta && salen) ? 1 : p.enRuta ? 0 : salen; // su sitio lo ocupa la parada del camino
      if (!alfa) continue;
      const [x, y, z] = enPantalla(p, vuelta);
      if (z < 0.08) continue;
      if (x < -10 || x > ancho + 10 || y < tope - 10 || y > alto - pie + 10) continue;
      if (!p.nombre?._ve && tapan.some((o) => Math.abs(x - o.x) < o.w && y > o.y - 4 && y < o.y + o.h)) continue; // un punto debajo de la cifra de un país no la deja leer
      ves.push({ iso: p.iso, x, y, alfa, r: p.parada ? (p.nombre?._ve ? 4.5 : 2.4) : 2.5 + 2.5 * grande, color: p.parada ? 'mio-tinta' : 'relleno' });
    }
    vistos = ves.length;
    // Lo que se puede tocar es lo que se ve: los rótulos de país, los nombres de las paradas y los puntos.
    tocables = { nombres: [...tapan.map((o) => ({ iso: o.iso, x: o.x - o.w, y: o.y - 4, w: 2 * o.w, h: o.h + 4 })), ...huecos], puntos: ves.filter((p) => p.alfa > 0.5) };
    pintaCaminos(camino, { cam, ancho, alto, dpr, c: colores, rutas, fuerza: v ? 0 : 0.85 * tramo(k, K_CAMINO, K_CAMINO + 0.35), huecos, puntos: ves });
    funde(tierra);
    funde(camino);
    if (nace < 1) pinta();
    else nuevos = new Set();
  }
  /** El mapa se apaga por arriba, bajo las cifras, y por abajo, en vez de acabar en línea recta. */
  function funde(ctx) {
    const alAire = (y0, y1) => {
      const g = ctx.createLinearGradient(0, y0, 0, y1);
      g.addColorStop(0, '#000');
      g.addColorStop(1, 'transparent');
      ctx.fillStyle = g;
      ctx.fillRect(0, Math.min(y0, y1), ancho, Math.abs(y1 - y0));
    };
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalCompositeOperation = 'destination-out';
    alAire(0, tope + 34);
    if (!pie) alAire(alto, alto - 56);
    ctx.globalCompositeOperation = 'source-over';
  }
  /** Dónde cae un punto del mundo: la copia más cercana al centro. La tercera cifra es negativa si está al otro lado del globo. */
  function enPantalla(p, vuelta) {
    if (globo) return proyecta(globo, p.x, p.y);
    const x = (((p.x * cam.k + cam.x - ancho / 2 + vuelta / 2) % vuelta) + vuelta) % vuelta + ancho / 2 - vuelta / 2;
    return [x, p.y * cam.k + cam.y, 1];
  }
  /** Coloca los nombres que tocan a este zoom y esconde los demás. Devuelve lo que ocupan los rótulos de país y apunta en `huecos` dónde se apaga el camino. */
  function pintaNombres(huecos) {
    const { k } = cam, vuelta = ANCHO_MUNDO * k, tapan = [], ahora = performance.now();
    for (const m of marcas.children) {
      const [x, y] = enPantalla(m._en, vuelta), rotulo = m._en.w !== undefined;
      const cabe = !(globo?.g > 0.4) && x > -40 && x < ancho + 40 && y > tope - 4 && y < alto - pie - 12;
      // En el globo no hay nombres: son pocos y caen sobre el país de al lado.
      // Con el mapa acercado del todo salen todos los nombres: en una pantalla pequeña el tope queda por debajo de los últimos escalones.
      const ve = cabe && (rotulo ? m._en.w * k >= 64 && !(k >= K_CAMINO && m._en.conCamino) : k >= K_CAMINO && k >= Math.min(m._en.k, kMax * 0.97));
      if (ve !== !!m._ve) { m._ve = ve; m._hasta = ahora + 300; m.classList.toggle('ve', ve); }
      if (!ve && ahora > (m._hasta ?? 0)) continue; // ya no se ve: no hace falta moverlo
      m.style.transform = rotulo ? `translate(${x}px, ${y}px) translate(-50%, 8px)` : `translate(${x}px, ${y}px)`;
      if (!ve) continue;
      if (rotulo) {
        m._mide ??= { w: m.offsetWidth / 2 + 4, h: m.offsetHeight + 4 };
        tapan.push({ iso: m._en.iso, x, y: y + 8, ...m._mide });
      } else {
        m._mide ??= hueco(m.firstElementChild);
        huecos.push({ iso: m._en.iso, x: x + m._mide.x, y: y + m._mide.y, w: m._mide.w, h: m._mide.h });
      }
    }
    return tapan;
  }
  /** Lo que ocupa el nombre de una parada, desde su punto. Debajo, el camino se apaga. */
  function hueco(n) {
    const w = n.offsetWidth, h = n.offsetHeight, c = 5;
    const [x, y] = n.classList.contains('der') ? [10, -h / 2] : n.classList.contains('izq') ? [-10 - w, -h / 2] : n.classList.contains('arr') ? [-w / 2, -8 - h] : [-w / 2, 8];
    return { x: x - c, y: y - c, w: w + 2 * c, h: h + 2 * c };
  }

  const para = () => { cancelAnimationFrame(anim); anim = 0; };
  /** «Ver todos» solo sale cuando el mapa ya no está donde lo dejó. */
  const mueve = (si) => { E.movido = si; $('#mp-todo').hidden = !si; };
  mueve(E.movido);

  /** Lleva la cámara a un destino. Parte siempre de donde está, así que se puede interrumpir con el dedo. */
  function vuela(destino, ms = 700, alLlegar) {
    para();
    const fin = dentro(destino);
    const ini = { ...cam }, t0 = performance.now();
    // Del globo a un país (o al revés) el mapa se despliega por el camino: más despacio y sin salir disparado, para que se vea.
    const larga = (ini.k < kMin) !== (fin.k < kMin) && Math.abs(Math.log(fin.k / ini.k)) > 0.5;
    if (larga && ms) ms = Math.max(1100, ms * 1.6);
    // Se interpola el punto del mundo que queda en el centro y el zoom en escala logarítmica: el viaje se ve recto.
    const { cx: cx0, cy: cy0 } = centro(ini), { cx: cxFin, cy: cy1 } = centro(fin);
    let cx1 = cxFin;
    cx1 += ANCHO_MUNDO * Math.round((cx0 - cx1) / ANCHO_MUNDO); // por el lado más corto del globo
    if (quieto.matches || ms === 0) {
      ponCentro(cx1, cy1, fin.k);
      alLlegar?.();
      return pinta();
    }
    const paso = (ahora) => {
      const p = Math.min(1, Math.max(0, ahora - t0) / ms), e = larga ? (p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2) : 1 - (1 - p) ** 4;
      ponCentro(cx0 + (cx1 - cx0) * e, cy0 + (cy1 - cy0) * e, Math.exp(Math.log(ini.k) + (Math.log(fin.k) - Math.log(ini.k)) * e));
      pinta();
      anim = p < 1 ? requestAnimationFrame(paso) : 0;
      if (!anim) alLlegar?.();
    };
    anim = requestAnimationFrame(paso);
  }
  /**
   * Caja de un país para encuadrarlo y poner su rótulo: las partes donde tengo ciudades (SPEC 3.37: Java y Bali, no Borneo).
   * Sin ninguna ciudad con sitio en el mapa, la parte más grande (para no encuadrar islas lejanas).
   */
  const caja = (iso) => {
    const p = elMundo()?.[iso];
    if (!p) return null;
    if (!partes.has(iso)) partes.set(iso, piezasDe(p[0]));
    const suyas = (r.paises.find((x) => x.iso === iso)?.ciudades ?? []).map((c) => posCiudad(iso, c)).filter(Boolean).map((c) => [c[1], c[2]]);
    return cajaDePuntos(partes.get(iso), suyas) ?? { x0: p[1], y0: p[2], x1: p[3], y1: p[4] };
  };
  const juntas = (cajas) => cajas.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
  /** Encuadra una caja del mundo en la parte del lienzo que no tapan las cifras, la lista ni los fundidos. */
  function encuadra(c, ms, alLlegar, lado = MARGEN.lado) {
    const w = Math.max(c.x1 - c.x0, 8), h = Math.max(c.y1 - c.y0, 8);
    const arriba = tope + MARGEN.arriba, libreW = ancho - 2 * lado, libreH = alto - pie - arriba - MARGEN.abajo;
    const k = Math.min(kMax / 3, Math.max(kMin, Math.min(libreW / w, libreH / h)));
    vuela({ k, x: lado + libreW / 2 - ((c.x0 + c.x1) / 2) * k, y: arriba + libreH / 2 - ((c.y0 + c.y1) / 2) * k }, ms, alLlegar);
  }
  function encuadraTodo(ms) {
    const cajas = r.paises.map((p) => caja(p.iso)).filter(Boolean);
    E.auto = null;
    mueve(false);
    // Sin Trikis en el mapa, Europa y África en el centro.
    if (!cajas.length) return vuela({ k: kMin, x: ancho / 2 - 520 * kMin, y: -MUNDO.y0 * kMin }, ms);
    encuadra(juntas(cajas), ms, () => (E.auto = { ...cam })); // dónde ha quedado de verdad (el vuelo lo ajusta a los bordes y al lado corto del globo)
  }
  /** Un viaje: sus paradas, y si no tiene, sus países. */
  function vuelaViaje(id) {
    const suyas = misCaminos().filter((c) => c.id === id).flatMap((c) => c.paradas).concat(misSitios().filter((s) => s.id === id && s.pais).flatMap((s) => (s.ciudades ?? [s.ciudad]).filter(Boolean).map((ciudad) => ({ pais: s.pais, ciudad }))));
    const pos = suyas.map((p) => posCiudad(p.pais, p.ciudad)).filter(Boolean).map((p) => ({ x0: p[1] - 3, y0: p[2] - 3, x1: p[1] + 3, y1: p[2] + 3 }));
    const cajas = pos.length ? pos : misSitios().filter((s) => s.id === id && s.pais).map((s) => caja(s.pais)).filter(Boolean);
    if (!cajas.length) return;
    mueve(true);
    encuadra(juntas(cajas), 900, null, pos.length ? 72 : undefined); // el nombre de cada ciudad va al lado de su punto
  }
  let parada = 0;
  function zoomEn(px, py, factor, ms = 260) {
    const k = Math.min(kMax, Math.max(kMin * GLOBO.hasta, cam.k * factor));
    mueve(true);
    if (k >= kMin && !enGlobo()) {
      const mx = (px - cam.x) / cam.k, my = (py - cam.y) / cam.k;
      return vuela({ k, x: px - mx * k, y: py - my * k }, ms);
    }
    const w = desproyecta(vista(), px, py);
    if (ms) { // doble toque en el globo: se acerca a ese sitio
      const a = w ? { cx: w.x, cy: w.y } : centro();
      return vuela({ k, x: mx0 - a.cx * k, y: my0 - a.cy * k }, 520);
    }
    // Con la rueda, el mapa se enrolla y se despliega al ritmo de la rueda, y al parar acaba de hacerlo.
    para();
    agarra(k, w, px, py);
    pinta();
    clearTimeout(parada);
    parada = setTimeout(() => {
      const t = enrollado(cam.k);
      if (!vivo() || dedos.size || anim || t <= 0 || t >= 1) return;
      const { cx, cy } = centro(), a = kMin * ((factor < 1 ? t > 0.2 : t > 0.8) ? GLOBO.desde : 1); // hacia donde iba la rueda
      vuela({ k: a, x: mx0 - cx * a, y: my0 - cy * a }, 380);
    }, 170);
  }

  // ---------- Gestos ----------
  const dedos = new Map();
  let gesto = null, rastro = [], ultimoToque = 0;
  let ancla = null; // el punto de la pantalla que hay bajo los dedos: al soltar con el zoom pasado, el mapa vuelve sin moverlo
  let marco = null; // dónde está el lienzo: se mira al empezar el gesto, no en cada movimiento
  const punto = (ev) => { marco ??= lienzo.getBoundingClientRect(); return { x: ev.clientX - marco.left, y: ev.clientY - marco.top }; };
  function empiezaGesto() {
    const ps = [...dedos.values()];
    // Al levantar uno de los dos dedos el ancla sigue en el centro del pellizco, salvo que el que queda arrastre.
    if (ps.length >= 2) ancla = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
    else if (ps.length && !gesto) ancla = { ...ps[0] };
    if (ps.length === 1) gesto = { tipo: 'mueve', px: ps[0].x, py: ps[0].y, x: cam.x, y: cam.y, desde: centro(), movido: gesto ? 99 : 0, t0: performance.now() };
    else if (ps.length >= 2) {
      const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      gesto = { tipo: 'pellizco', d0: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1, k0: cam.k, w: enGlobo() ? desproyecta(vista(), mx, my) : null, plano: !enGlobo(), wx: (mx - cam.x) / cam.k, wy: (my - cam.y) / cam.k, movido: 99 };
    }
  }
  lienzo.addEventListener('pointerdown', (ev) => {
    para(); // coger el mapa en pleno vuelo lo detiene donde está
    if (!dedos.size) marco = null;
    lienzo.setPointerCapture(ev.pointerId);
    dedos.set(ev.pointerId, punto(ev));
    rastro = [];
    empiezaGesto();
    lienzo.classList.add('arrastra');
  });
  lienzo.addEventListener('pointermove', (ev) => {
    if (!dedos.has(ev.pointerId) || !gesto) return;
    const p = punto(ev);
    dedos.set(ev.pointerId, p);
    const ps = [...dedos.values()];
    if (gesto.tipo === 'mueve') {
      const dx = p.x - gesto.px, dy = p.y - gesto.py;
      gesto.movido = Math.max(gesto.movido, Math.hypot(dx, dy));
      if (enGlobo()) gira(gesto.desde, dx, dy);
      else Object.assign(cam, conGoma(gesto.x + dx, gesto.y + dy, cam.k));
      ancla = p;
      rastro.push({ x: p.x, y: p.y, t: performance.now() });
      if (rastro.length > 6) rastro.shift();
    } else if (ps.length >= 2) {
      const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1;
      let k = (gesto.k0 * d) / gesto.d0;
      // Fuera de los límites el zoom cede en vez de pararse en seco.
      const lejos = kMin * GLOBO.hasta;
      if (k < lejos) k = lejos * (k / lejos) ** 0.35;
      else if (k > kMax) k = kMax * (k / kMax) ** 0.35;
      if (k < kMin || enGlobo()) agarra(k, gesto.plano ? { x: gesto.wx, y: gesto.wy } : gesto.w, mx, my); // más allá del plano se enrolla
      else { cam.k = k; cam.x = mx - gesto.wx * k; cam.y = my - gesto.wy * k; }
      ancla = { x: mx, y: my };
    }
    if (gesto.movido > 7 && !E.movido) mueve(true);
    pinta();
  });
  function suelta(ev) {
    if (!dedos.has(ev.pointerId)) return;
    dedos.delete(ev.pointerId);
    if (dedos.size) return empiezaGesto(); // de dos dedos a uno: sigue arrastrando sin salto
    lienzo.classList.remove('arrastra');
    const g = gesto;
    gesto = null;
    if (!g) return;
    if (ev.type === 'pointerup' && g.tipo === 'mueve' && g.movido < 7 && performance.now() - g.t0 < 400) return toque(ev);
    // Velocidad del dedo al soltar, de los últimos movimientos.
    let vx = 0, vy = 0;
    const ahora = performance.now(), a = rastro.find((x) => ahora - x.t < 90), b = rastro.at(-1);
    if (g.tipo === 'mueve' && a && b && b.t > a.t) { vx = (b.x - a.x) / (b.t - a.t); vy = (b.y - a.y) / (b.t - a.t); }
    const d0 = dentro(cam);
    if (enGlobo()) {
      if (d0.k !== cam.k || Math.abs(d0.y - cam.y) > 0.5) return vuela(d0, 380);
      if (quieto.matches || Math.hypot(vx, vy) < 0.05) return;
      // Impulso: el globo sigue girando y frena solo, más despacio que el mapa plano.
      const freno = Math.min(1, 1.6 / Math.hypot(vx, vy)); // un tirón fuerte da media vuelta, no cinco
      vx *= freno; vy *= freno;
      let t = ahora;
      const paso = (n) => {
        const dt = Math.max(0, Math.min(32, n - t));
        t = n;
        vx *= 0.9975 ** dt; vy *= 0.995 ** dt;
        gira(centro(), vx * dt, vy * dt);
        if (Math.abs(aLat(centro().cy)) > GLOBO.polo) { vy = 0; gira({ cx: centro().cx, cy: aY(Math.sign(aLat(centro().cy)) * GLOBO.polo) }, 0, 0); }
        pinta();
        anim = Math.hypot(vx, vy) > 0.015 ? requestAnimationFrame(paso) : 0;
      };
      anim = requestAnimationFrame(paso);
      return;
    }
    if (d0.k !== cam.k || Math.abs(d0.y - cam.y) > 0.5) {
      // Vuelve a sus límites sin mover lo que hay bajo los dedos. Con el zoom pasado del tope, conservar x e y
      // y cambiar solo el zoom lo mandaba a otro punto del mundo: acercando la India al máximo acababa en el mar.
      const c = ancla ?? { x: ancho / 2, y: alto / 2 }, wx = (c.x - cam.x) / cam.k, wy = (c.y - cam.y) / cam.k;
      return vuela({ k: d0.k, x: c.x - wx * d0.k, y: c.y - wy * d0.k }, 380);
    }
    if (quieto.matches || Math.hypot(vx, vy) < 0.05) return;
    // Inercia: el mapa sigue a la velocidad del dedo y frena solo.
    let t = ahora;
    const paso = (n) => {
      const dt = Math.max(0, Math.min(32, n - t));
      t = n;
      const freno = 0.996 ** dt;
      vx *= freno; vy *= freno;
      const ny = cam.y + vy * dt, d = dentro({ k: cam.k, x: cam.x + vx * dt, y: ny });
      if (d.y !== ny) vy = 0;
      cam.x = d.x; cam.y = d.y;
      pinta();
      anim = Math.hypot(vx, vy) > 0.02 ? requestAnimationFrame(paso) : 0;
    };
    anim = requestAnimationFrame(paso);
  }
  lienzo.addEventListener('pointerup', suelta);
  lienzo.addEventListener('pointercancel', suelta);
  lienzo.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    marco = null;
    const p = punto(ev);
    zoomEn(p.x, p.y, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.012 : 0.0022)), 0);
  }, { passive: false });

  /** País bajo un punto de la pantalla. Se busca en coordenadas del mundo para que valga en cualquier vuelta. */
  const paisEn = (px, py) => {
    const w = !mundo ? null : enGlobo() ? desproyecta(vista(), px, py) : { x: (px - cam.x) / cam.k, y: (py - cam.y) / cam.k };
    return w ? paisEnMundo(mundo, ((w.x % ANCHO_MUNDO) + ANCHO_MUNDO) % ANCHO_MUNDO, w.y) : undefined;
  };
  function toque(ev) {
    const p = punto(ev), ahora = performance.now();
    if (enEntero() && lista.classList.contains('abierto')) return despliega(false); // tocar el mapa recoge la lista
    if (ahora - ultimoToque < 300) { ultimoToque = 0; return zoomEn(p.x, p.y, 2.2); } // doble toque: acerca
    ultimoToque = ahora;
    const iso = paisTocado(p.x, p.y, { ...tocables, debajo: paisEn(p.x, p.y) });
    if (!iso) return;
    if (gastado.has(iso)) al.abrePais(iso);
    else al.avisa(E.ejemplo ? txt('En el ejemplo no hay viajes a {iso}', { iso: nombrePais(iso) }) : txt('Aún no tienes Trikis en {iso}', { iso: nombrePais(iso) }));
  }
  $('#mp-todo').addEventListener('click', () => encuadraTodo(700));

  // ---------- Pantalla completa y mapa de ejemplo ----------
  const enEntero = () => seccion.classList.contains('entero');
  /** Pasa a pantalla completa o vuelve: la cabecera se aparta y el mapa crece desde donde estaba, sin salto. */
  function ponEntero(si) {
    const antes = lienzo.getBoundingClientRect();
    para();
    E.entero = si;
    if (lista.classList.contains('abierto')) recoge();
    seccion.scrollTop = 0;
    seccion.classList.toggle('entero', si);
    inicio?.classList.toggle('mapa-entero', si);
    $('#mp-entero')?.setAttribute('aria-pressed', String(si));
    const ahora = lienzo.getBoundingClientRect(), lejos = enGlobo();
    if (!remide()) return;
    if (!lejos) {
      cam.x += antes.left - ahora.left;
      cam.y += antes.top - ahora.top;
    }
    E.ancho = ancho; E.alto = alto;
    if (E.movido) vuela(cam, 380);
    else encuadraTodo(520);
  }
  $('#mp-entero')?.addEventListener('click', () => ponEntero(!E.entero));
  // Entrar en el mapa de ejemplo y volver al mío (SPEC 3.38): se pinta de nuevo el mapa entero, con los otros datos.
  // Antes hacen falta las ciudades: sin ellas no hay caminos ni se sabe qué parte de cada país encuadrar.
  function cambiaMapa(aEjemplo) {
    cargaCiudades().catch(() => {}).then(() => {
      if (!vivo()) return;
      cambiaDatos(aEjemplo);
      inicio?.classList.toggle('mapa-entero', enMapaEntero());
      if (!aEjemplo && !A.grupos().some((g) => g.yo && !A.esEjemplo(g))) return al.aLista(); // sin Trikis no hay un «mío» al que volver (SPEC 3.38)
      seccion.outerHTML = pintaMapa();
      enciendeMapa(raiz, al);
    });
  }
  $('#mp-ver-ejemplo')?.addEventListener('click', () => { al.veEjemplo(); cambiaMapa(true); });
  $('#mp-volver')?.addEventListener('click', () => cambiaMapa(false));

  // ---------- «Países y viajes» ----------
  /** Lleva la vista a una altura. A mano, porque el desplazamiento suave de Safari se corta al abrir un panel.
      El destino se recalcula en cada paso: mientras la lista se despliega, la página va creciendo. */
  let desplazando = 0;
  function desplaza(destino, ms = 300, alAcabar) {
    const desde = seccion.scrollTop, t0 = performance.now(), vez = ++desplazando;
    if (quieto.matches) { seccion.scrollTop = destino(); return alAcabar?.(); }
    const paso = (n) => {
      if (vez !== desplazando || !seccion.isConnected) return;
      const p = Math.min(1, Math.max(0, n - t0) / ms);
      seccion.scrollTop = desde + (destino() - desde) * (1 - (1 - p) ** 3);
      if (p < 1) requestAnimationFrame(paso);
      else alAcabar?.();
    };
    requestAnimationFrame(paso);
  }
  const boton = lista.querySelector('.mp-despliega');
  function recoge() {
    boton?.setAttribute('aria-expanded', 'false');
    E.abierto = false;
    lista.classList.remove('abierto');
  }
  /** En el mapa pequeño la lista va debajo y la página baja hasta ella; a pantalla completa sube por encima del mapa. */
  function despliega(abrir) {
    if (enEntero()) {
      boton?.setAttribute('aria-expanded', String(abrir));
      E.abierto = abrir;
      return void lista.classList.toggle('abierto', abrir);
    }
    boton?.setAttribute('aria-expanded', String(abrir));
    E.abierto = abrir;
    if (abrir) {
      lista.classList.add('abierto');
      desplaza(() => Math.max(0, boton.offsetTop - 120), 420);
    } else desplaza(() => 0, 300, () => lista.classList.remove('abierto'));
  }
  // A pantalla completa la lista también se sube y se baja arrastrando su asa.
  let asa = null;
  boton?.addEventListener('pointerdown', (ev) => { if (enEntero()) { asa = { y: ev.clientY, hecho: false }; boton.setPointerCapture(ev.pointerId); } });
  boton?.addEventListener('pointermove', (ev) => {
    if (!asa || asa.hecho || Math.abs(ev.clientY - asa.y) < 18) return;
    asa.hecho = true;
    despliega(ev.clientY < asa.y);
  });
  boton?.addEventListener('pointercancel', () => (asa = null));
  lista.addEventListener('click', (ev) => {
    if (ev.target.closest('.mp-despliega')) {
      if (asa?.hecho) return void (asa = null); // ya lo ha movido el arrastre
      asa = null;
      return despliega(!lista.classList.contains('abierto'));
    }
    const cual = ev.target.closest('.mp-pestanas button')?.dataset.lista;
    if (cual) {
      E.lista = cual;
      lista.querySelector('.mp-pestanas').dataset.i = cual === 'viajes' ? 1 : 0;
      for (const b of lista.querySelectorAll('.mp-pestanas button')) { b.classList.toggle('on', b.dataset.lista === cual); b.setAttribute('aria-pressed', String(b.dataset.lista === cual)); }
      for (const l of lista.querySelectorAll('.mp-lista')) l.hidden = l.dataset.lista !== cual;
      return;
    }
    const fila = ev.target.closest('.mp-pais');
    const viaje = fila?.dataset.viaje, iso = fila?.dataset.iso;
    const c = iso && caja(iso);
    if (!viaje && !c) return;
    if (enEntero()) recoge(); else desplaza(() => 0);
    if (viaje) return vuelaViaje(viaje);
    mueve(true);
    encuadra(c, 700);
    tocado = iso;
    // En el mapa pequeño, después del vuelo se abre el panel del país. A pantalla completa se deja ver; el panel sale al tocarlo.
    setTimeout(() => { tocado = null; pinta(); if (vivo() && !enEntero()) al.abrePais(iso); }, quieto.matches ? 0 : 620);
  });
  // La barra de cada país crece al aparecer, hasta su peso respecto al que más.
  const mayor = Math.max(1, ...r.paises.map((p) => p.gastado));
  requestAnimationFrame(() => lista.querySelectorAll('.mp-barra i').forEach((b, i) => (b.style.transform = `scaleX(${r.paises[i].gastado / mayor})`)));
  // Al bajar hacia la lista, el mapa se funde bajo la cabecera en vez de cortarse en línea recta.
  // Se pone en el propio elemento (no en una variable CSS) para no recalcular el estilo de cada país.
  const fundeMax = parseFloat(getComputedStyle(seccion).getPropertyValue('--funde-bajado')) || 0;
  const fundeAlBajar = () => {
    const n = Math.min(seccion.scrollTop, fundeMax);
    const m = n > 0 ? `linear-gradient(to bottom, transparent, #000 ${n}px)` : '';
    seccion.style.webkitMaskImage = m;
    seccion.style.maskImage = m;
  };
  if (E.abierto && !enEntero()) seccion.scrollTop = E.scroll ?? 0;
  fundeAlBajar();
  seccion.addEventListener('scroll', () => { E.scroll = seccion.scrollTop; fundeAlBajar(); }, { passive: true });

  // ---------- Dibujo ----------
  function dibuja(paises) {
    mundo = preparaMundo(paises);
    const conCamino = new Set(misCaminos().flatMap((c) => c.paradas.map((q) => q.pais)));
    nuevos = new Set(r.paises.map((p) => p.iso).filter((iso) => !E.pintados.has(iso)));
    nacen = performance.now();
    for (const p of r.paises) {
      if (!mundo.paises.has(p.iso)) continue;
      const rotulo = document.createElement('div');
      rotulo.className = 'mp-rotulo';
      // De cerca, el país con camino deja hablar a sus paradas (SPEC 3.36): su rótulo se aparta.
      rotulo._en = { x: 0, y: 0, w: 0, iso: p.iso, conCamino: conCamino.has(p.iso) };
      rotulo.innerHTML = `${p.gastado ? `<b>${formato(p.gastado, miMoneda())}</b>` : ''}${esc(nombrePais(p.iso))}`;
      marcas.append(rotulo);
    }
    E.pintados = new Set(r.paises.map((p) => p.iso));
    colocaRotulos();
    ponCiudades();
    ponCaminos();
    if (!mide()) return;
    // Al entrar o salir del ejemplo, el mapa vuela desde donde estaba hasta encuadrar lo nuevo.
    if (!E.encuadrado) { E.encuadrado = true; Object.assign(cam, dentro(cam)); encuadraTodo(E.entra ? 900 : 0); }
    else Object.assign(cam, dentro(cam));
    E.entra = false;
    pinta();
    vuelaPendiente();
    setTimeout(() => vivo() && preparaGlobo(mundo), 900); // así el primer gesto de alejar no espera
  }
  /** Cada rótulo, centrado bajo lo que se encuadra de su país. */
  function colocaRotulos() {
    for (const { _en: en } of marcas.querySelectorAll('.mp-rotulo')) {
      const c = caja(en.iso);
      if (c) Object.assign(en, { x: (c.x0 + c.x1) / 2, y: c.y1, w: c.x1 - c.x0 });
    }
  }
  /** «Verlo» al guardar un viaje en mi mapa (SPEC 3.36): del mundo entero al viaje. */
  function vuelaPendiente() {
    const gid = E.vuelo;
    if (!gid || !ancho) return;
    E.vuelo = null;
    const cajas = [...new Set(misSitios().filter((s) => s.id === gid).map((s) => s.pais))].map(caja).filter(Boolean);
    if (!cajas.length) return;
    setTimeout(() => { if (vivo()) { mueve(true); encuadra(juntas(cajas), quieto.matches ? 0 : 1100); } }, 350);
  }
  /** Un punto por ciudad, que sale al acercarse. Una escrita a mano que no está en la lista cuenta, pero no tiene punto. */
  function ponCiudades() {
    for (const p of r.paises) {
      const c = caja(p.iso);
      let diminuto = !!c && Math.max(c.x1 - c.x0, c.y1 - c.y0) < PAIS_DIMINUTO; // con un punto por país basta
      for (const ciudad of p.ciudades) {
        const pos = posCiudad(p.iso, ciudad);
        if (!pos) continue;
        puntos.push({ iso: p.iso, x: pos[1], y: pos[2], siempre: diminuto });
        diminuto = false;
      }
    }
  }
  /** El camino de cada viaje: una línea que une sus paradas y un punto por parada con su nombre y lo gastado.
      Cada nombre sale en el primer zoom de K_NOMBRES en que no pisa a otro. */
  function ponCaminos() {
    if (rutas.length || puntos.some((p) => p.parada) || !hayCiudades()) return;
    const todos = [];
    for (const c of misCaminos()) {
      const pts = c.paradas.map((p) => ({ ...p, pos: posCiudad(p.pais, p.ciudad) })).filter((p) => p.pos).map((p) => ({ ...p, x: p.pos[1], y: p.pos[2] }));
      if (pts.length > 1) {
        const trazo = new Path2D();
        pts.forEach((p, i) => {
          if (!i) return trazo.moveTo(p.x, p.y);
          const a = pts[i - 1];
          trazo.quadraticCurveTo((a.x + p.x) / 2 - (p.y - a.y) * 0.22, (a.y + p.y) / 2 + (p.x - a.x) * 0.22, p.x, p.y);
        });
        const xs = pts.map((p) => p.x), ys = pts.map((p) => p.y), vuelo = 0.22 * Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
        rutas.push({ trazo, x0: Math.min(...xs) - vuelo, x1: Math.max(...xs) + vuelo, y0: Math.min(...ys) - vuelo, y1: Math.max(...ys) + vuelo });
      }
      const vistas = new Set();
      for (const p of pts) {
        const nuevo = !vistas.has(p.ciudad);
        vistas.add(p.ciudad);
        const cifra = p.mio ? formato(p.mio, miMoneda()) : '';
        todos.push({ ...p, cifra, nuevo, an: nuevo ? Math.max(p.ciudad.length * 6.4, cifra.length * 6) + 4 : 0, al: cifra ? 28 : 14 });
      }
    }
    const nombres = nombresPorZoom(todos.map((p) => ({ x: p.x, y: p.y, an: p.an, al: p.al })), 6, K_NOMBRES);
    const enRuta = new Set();
    todos.forEach((p, i) => {
      const punto1 = { iso: p.pais, x: p.x, y: p.y, parada: true, nombre: null };
      if (nombres[i]) {
        const d = document.createElement('div');
        d.className = 'mp-parada';
        d._en = { iso: p.pais, x: p.x, y: p.y, k: nombres[i].k };
        d.innerHTML = `<span class="mp-pn ${nombres[i].lado}"><b>${esc(p.ciudad)}</b>${p.cifra ? `<small>${p.cifra}</small>` : ''}</span>`;
        marcas.append(d);
        punto1.nombre = d;
      }
      puntos.push(punto1);
      enRuta.add(`${p.x}|${p.y}`);
    });
    // El punto de ciudad de un grupo que ya tiene su parada en el camino se aparta al acercarse.
    for (const p of puntos) if (!p.parada) p.enRuta = enRuta.has(`${p.x}|${p.y}`);
  }
  const vivo = () => yo === turno && lienzo.isConnected;
  mando = { vuelaViaje: (id) => vivo() && vuelaViaje(id) };
  // Para el recorrido automático (tests/recorrido): lo que hay pintado en el lienzo no se puede leer de la página.
  lienzo.mapa = () => ({ ...cam, globo: enGlobo() ? vista().g : 0, ...(ancho ? centro() : {}), paises: mundo ? r.paises.length : 0, caminos: rutas.length, puntos: vistos, tocables });
  if (elMundo()) dibuja(elMundo());
  else cargaMundo().then((m) => vivo() && dibuja(m), () => vivo() && al.avisa(txt('No se ha podido cargar el mapa')));
  cargaCiudades().then(() => {
    if (!vivo() || !elMundo() || puntos.length) return;
    // Las ciudades han llegado después del dibujo: con ellas se sabe qué partes de cada país encuadrar (SPEC 3.37).
    colocaRotulos();
    ponCiudades();
    ponCaminos();
    const a = E.auto;
    if (a && ancho && !anim && Math.abs(cam.k - a.k) < 1e-6 && Math.abs(cam.x - a.x) < 0.5 && Math.abs(cam.y - a.y) < 0.5) encuadraTodo(0); // si nadie ha movido el mapa
    pinta();
  }, () => {});

  vigia?.disconnect();
  vigia = new ResizeObserver(() => {
    if (!vivo() || !elMundo() || !remide()) return;
    // La primera vez que el mapa tiene tamaño (o si cambia mucho, al girar el móvil), se encuadra entero.
    if (!E.encuadrado || Math.abs(ancho - E.ancho) > 40) { E.encuadrado = true; encuadraTodo(0); }
    else if (!anim) Object.assign(cam, dentro(cam));
    E.ancho = ancho; E.alto = alto;
    pinta();
    vuelaPendiente();
  });
  vigia.observe(lienzo);
  tintes?.disconnect();
  tintes = new MutationObserver(() => { colores = null; if (vivo()) pinta(); }); // al cambiar de tema, el lienzo se pinta con los otros colores
  tintes.observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });
}
let tintes = null;

/** Pasa del mapa propio al de ejemplo, o al revés: el siguiente dibujo parte de cero y vuela a encuadrarlo. */
function cambiaDatos(aEjemplo) {
  Object.assign(E, { ejemplo: aEjemplo, entra: true, encuadrado: false, auto: null, abierto: false, scroll: 0, vuelo: null, pintados: new Set(), entero: false, movido: false, lista: 'paises' });
}
/** Prepara el mapa de ejemplo desde fuera del mapa: sin ningún Triki, es la única forma de llegar a él (SPEC 3.38). */
export async function ponMapaDeEjemplo() {
  await cargaCiudades().catch(() => {});
  cambiaDatos(true);
}
/** ¿Está puesto el mapa de ejemplo? */
export const enMapaDeEjemplo = () => E.ejemplo;

/** La próxima vez que se encienda el mapa, vuela a este viaje (SPEC 3.36). */
export function vueloA(gid) {
  E.vuelo = gid;
  E.encuadrado = false;
  E.ejemplo = false; // lo que se va a ver es mi viaje, no el ejemplo
}

/** Al cambiar los grupos con lugar (uno nuevo, otro país), el mapa vuelve a encuadrarlos todos. */
export function reencuadraMapa() {
  E.encuadrado = false;
  E.ejemplo = false;
}
