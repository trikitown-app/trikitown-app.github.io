// Mapa de Trikis (SPEC 3.21): el mundo con los países donde tengo grupos y lo que llevo gastado en cada uno.
// El mapa se mueve como algo físico: sigue al dedo, conserva la velocidad al soltar y da la vuelta al globo de lado a lado.
import { miMoneda } from '../ajustes/ajustes.js?v=0.9.35';
import * as A from '../../lib/almacen.js?v=0.9.35';
import { formato } from '../../domain/dinero.js?v=0.9.35';
import { porPais, piezasDe, cajaDePuntos, sitiosDelRecuerdo } from '../../domain/mapa.js?v=0.9.35';
import { nombresPorZoom, cifrasParadas, sitiosDelViaje, tramos } from '../../domain/viaje.js?v=0.9.35';
import { partesDe } from '../../domain/saldos.js?v=0.9.35';
import { cambioEntre } from '../../domain/monedas.js?v=0.9.35';
import { guardados, cambios } from '../../lib/cambio.js?v=0.9.35';
import { esc, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.35';
import { nombrePais, bandera, cargaMundo, cargaCiudades, elMundo, posCiudad, hayCiudades } from '../../lib/lugares.js?v=0.9.35';
import { txt } from '../../lib/idioma.js?v=0.9.35';
import { mapaDeEjemplo } from './mapa-ejemplo.js?v=0.9.35';

const SVG = 'http://www.w3.org/2000/svg';
/** Las partes de cada país (islas, exclaves), leídas de su dibujo una sola vez. */
const partes = new Map();
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const FLECHA = 'M6 9l6 6 6-6';
const ENCUADRA = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';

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

// ---------- HTML ----------

/** La vista Mapa de Inicio. Lo que se mueve lo pone `enciendeMapa` cuando ya está en la página. */
export function pintaMapa() {
  const r = porPais(misSitios());
  if (sinCambio.length) cambios(); // para la próxima vez que se pinte
  const nombre = (id) => A.grupo(id)?.nombre ?? recuerdo(id)?.nombre ?? '';
  const filas = r.paises.map((p) => `<button class="mp-pais" data-iso="${p.iso}"><em>${bandera(p.iso)}</em>
      <span class="g"><span class="t">${esc(nombrePais(p.iso))}</span>
      <span class="mut">${cuantos(p.grupos.length, 'Triki', 'Trikis')}${p.ciudades.length ? ` · ${esc(p.ciudades.join(', '))}` : ''}</span>
      <span class="mp-barra"><i></i></span></span>
      <span class="mp-cifra">${formato(p.gastado, miMoneda())}</span></button>`).join('');
  // Lo que en un viaje de varios países no es de ninguno (SPEC 3.37): cuenta arriba, en «Gastado», y aquí tiene su fila.
  const resto = r.todo.gastado ? `<div class="mp-pais mp-resto"><em aria-hidden="true">🌍</em>
      <span class="g"><span class="t">${txt('Todo el viaje')}</span><span class="mut">${txt('Lo que no es de un solo país')}</span></span>
      <span class="mp-cifra">${formato(r.todo.gastado, miMoneda())}</span></div>` : '';
  const verEjemplo = `<button class="enlace mp-ver-ejemplo" id="mp-ver-ejemplo">${txt('Ver un mapa de ejemplo')}</button>`;
  return `<section id="mapa"${E.ejemplo ? ' class="de-ejemplo"' : r.paises.length ? '' : ' class="vacio"'} aria-label="${E.ejemplo ? txt('Mapa de ejemplo') : txt('Mapa de tus Trikis')}">
    <div class="mp-caja">
      <div class="mp-lienzo" id="mp-lienzo">
        <svg id="mp-svg" aria-hidden="true"><defs><filter id="mp-difumina" filterUnits="userSpaceOnUse" x="-3000" y="-3000" width="9000" height="9000"><feGaussianBlur id="mp-difumina-r" stdDeviation="0.4"/></filter><mask id="mp-huecos" maskUnits="userSpaceOnUse" x="-3000" y="-3000" width="9000" height="9000"><rect x="-3000" y="-3000" width="9000" height="9000" fill="#fff"/><g filter="url(#mp-difumina)"></g></mask></defs><g id="mp-mundo"><g id="mp-tierra"></g><g id="mp-halo"></g><g id="mp-mios"></g><g id="mp-rutas" mask="url(#mp-huecos)"></g></g><use id="mp-copia" href="#mp-mundo"/></svg>
        <div id="mp-marcas"></div>
      </div>
      ${r.paises.length ? `<dl class="mp-resumen">
        <div><dt>${txt('Gastado')}</dt><dd>${formato(r.total, miMoneda())}</dd></div>
        <div><dt>${r.paises.length === 1 ? txt('País') : txt('Países')}</dt><dd>${r.paises.length}</dd></div>
        <div><dt>${r.ciudades === 1 ? txt('Ciudad') : txt('Ciudades')}</dt><dd>${r.ciudades}</dd></div></dl>` : ''}
      <button class="round mp-todo" id="mp-todo" aria-label="${txt('Ver todos mis Trikis')}"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${ENCUADRA}"/></svg></button>
      ${E.ejemplo ? `<div class="mp-ejemplo"><span>${txt('Mapa de ejemplo')}</span><button class="enlace" id="mp-volver">${txt('Volver al mío')}</button></div>` : ''}
    </div>
    <div class="mp-paises${E.abierto && r.paises.length ? ' abierto' : ''}" id="mp-paises">${r.paises.length
      ? `<button class="mp-despliega" aria-expanded="${E.abierto}">${txt('Por país')} <small>${r.paises.length}</small><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${FLECHA}"/></svg></button>
        <div class="mp-plegable"><div><div class="mp-lista">${filas}${resto}</div>
        ${sinCambio.length ? `<p class="mp-nota">${txt('{length} en otra moneda no suman: falta el cambio del BCE. Se trae con conexión.', { length: cuantos(sinCambio.length, 'Triki', 'Trikis') })}</p>` : ''}
        ${r.sinLugar.length ? `<p class="mp-nota">${txt('{length} sin lugar: {nombre}', { length: cuantos(r.sinLugar.length, 'Triki', 'Trikis'), nombre: esc(r.sinLugar.map(nombre).join(', ')) })}</p>` : ''}
        ${E.ejemplo ? '' : `<p class="mp-pie">${verEjemplo}</p>`}</div></div>`
      : `<p class="mp-nota">${txt('Lleva un viaje a tu mapa y se iluminará aquí. Al cerrar el Triki, o en Saldos con «Llevar a mi mapa».')}</p>${verEjemplo}`}</div>
  </section>`;
}

/** Panel de un país: sus grupos y lo gastado en cada uno. Tocar uno lo abre. */
export function hojaPais(iso) {
  const sitios = misSitios();
  const p = porPais(sitios).paises.find((x) => x.iso === iso);
  if (!p) return '';
  const todos = A.grupos();
  return `<div class="grab"></div><div class="fila"><span class="mp-bandera" aria-hidden="true">${bandera(iso)}</span><div class="g"><h1>${esc(nombrePais(iso))}</h1>
    <p class="mut peq">${txt('{length} · {importe} gastados', { length: cuantos(p.grupos.length, 'Triki', 'Trikis'), importe: formato(p.gastado, miMoneda()) })}</p></div></div>
    ${E.ejemplo ? `<p class="mut peq mp-aviso">${txt('Es un mapa de ejemplo: estos viajes no se abren.')}</p>` : ''}
    <div class="card">${p.grupos.map((id, i) => {
      // Un viaje del ejemplo (SPEC 3.38) no es un Triki: se ve, pero no se abre.
      const v = E.ejemplo ? ejemplo().viajes.get(id) : null;
      if (v) {
        const s = sitios.find((x) => x.id === id && x.pais === iso);
        return `<div class="row mp-de-ejemplo">${letraGrupo(v, i)}
          <span class="g"><span class="t">${esc(v.nombre)}</span><span class="mut">${s?.ciudades?.length ? `${esc(s.ciudades.join(', '))} · ` : ''}${cuantos(v.personas, 'persona', 'personas')}</span></span>
          <span class="r"><span class="t">${formato(s?.suyo ?? 0, miMoneda())}</span><span class="mut">${txt('gastado')}</span></span></div>`;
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
const HUECO = { arriba: 84, abajo: 60, lado: 28 }; // lo que ocupan las cifras de arriba y los fundidos
// Cuánto hay que acercarse (píxeles por unidad del mundo) para ver el camino de los viajes y, después, los nombres y lo gastado.
// Encuadrar un país grande como la India deja unos 4: ahí ya se ve el camino. Los nombres salen al acercarse más,
// cada uno en el primer zoom en que cabe sin pisar a otro (las ciudades apiñadas, más tarde).
// De lejos no hay puntos, solo países: salen pequeños desde K_PUNTOS y crecen con los nombres.
const K_PUNTOS = 1.8, K_CAMINO = 2.6, K_NOMBRES = [6, 9, 13, 19, 27];
/** Un país más pequeño que esto (en unidades del mundo: Malta, Maldivas) no se vería de lejos: conserva un punto. */
const PAIS_DIMINUTO = 4;
const E = { cam: { k: 1, x: 0, y: 0 }, vuelo: null, encuadrado: false, auto: null, abierto: false, pintados: new Set(), alto: 0, ancho: 0, ejemplo: false, entra: false }; // `auto`: a dónde llevó el mapa el último «Ver todos»
let vigia = null; // el que avisa de cambios de tamaño del mapa anterior
let anim = 0;
let turno = 0;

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
  const seccion = $('#mapa'), capa = $('#mp-mundo'), copia = $('#mp-copia'), marcas = $('#mp-marcas'), tierra = $('#mp-tierra'), lista = $('#mp-paises');
  const cam = E.cam;
  const r = porPais(misSitios());
  const gastado = new Map(r.paises.map((p) => [p.iso, p.gastado]));
  let ancho = 0, alto = 0, pie = 0, kMin = 1, kMax = 1, pendiente = false;
  cancelAnimationFrame(anim);
  anim = 0;

  function mide() {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    const cartel = $('.mp-ejemplo'); // el mapa puede subir lo que ocupa, para que Australia no se quede debajo
    pie = cartel ? alto - cartel.offsetTop : 0;
    kMin = Math.max(ancho / ANCHO_MUNDO, alto / (MUNDO.y1 - MUNDO.y0)) || 1;
    kMax = kMin * 28;
    return ancho > 0 && alto > 0;
  }
  /** De lado a lado el mapa no tiene tope: da la vuelta. Solo hay límites arriba y abajo. */
  const limites = (k) => ({ yMin: alto - pie - MUNDO.y1 * k, yMax: -MUNDO.y0 * k });
  function dentro(c) {
    const k = Math.min(kMax, Math.max(kMin, c.k)), l = limites(k);
    return { k, x: c.x, y: Math.min(l.yMax, Math.max(l.yMin, c.y)) };
  }
  /** Pasado el borde de arriba o de abajo, el mapa sigue al dedo cada vez menos. */
  const cede = (sobra, dim) => (sobra * dim * 0.55) / (dim + 0.55 * Math.abs(sobra));
  function conGoma(x, y, k) {
    const l = limites(k);
    if (y > l.yMax) y = l.yMax + cede(y - l.yMax, alto);
    else if (y < l.yMin) y = l.yMin + cede(y - l.yMin, alto);
    return { x, y };
  }
  function pinta() {
    if (pendiente) return;
    pendiente = true;
    requestAnimationFrame(() => {
      pendiente = false;
      // Dos copias del mundo, una a continuación de la otra: la primera empieza siempre a la izquierda de la pantalla.
      const vuelta = ANCHO_MUNDO * cam.k, ox = ((cam.x % vuelta) + vuelta) % vuelta - vuelta;
      capa.setAttribute('transform', `translate(${ox} ${cam.y}) scale(${cam.k})`);
      copia.setAttribute('transform', `translate(${vuelta} 0)`);
      lienzo.classList.toggle('mp-puntos', cam.k >= K_PUNTOS);
      lienzo.classList.toggle('mp-cerca', cam.k >= K_CAMINO);
      lienzo.classList.toggle('mp-grandes', cam.k >= K_NOMBRES[0]);
      const rotulos = []; // sitio que ocupan los que se ven: el punto que caiga debajo se esconde, para que la cifra se lea
      const pone = (m) => {
        let x = +m.dataset.x * cam.k + ox;
        if (Math.abs(x + vuelta - ancho / 2) < Math.abs(x - ancho / 2)) x += vuelta; // la copia más cercana al centro
        const y = +m.dataset.y * cam.k + cam.y;
        // Con el mapa acercado del todo salen todos los nombres: en una pantalla pequeña el tope queda por debajo de los últimos escalones.
        if (m.dataset.k) hueco(m, cam.k >= K_CAMINO && cam.k >= Math.min(+m.dataset.k, kMax * 0.97));
        if (m.classList.contains('mp-rotulo')) {
          m.style.transform = `translate(${x}px, ${y}px) translate(-50%, 8px)`;
          const fuera = +m.dataset.w * cam.k < 64;
          m.classList.toggle('fuera', fuera);
          if (fuera || (cam.k >= K_CAMINO && m.classList.contains('con-camino'))) return;
          m._mide ??= { w: m.offsetWidth / 2 + 4, h: m.offsetHeight + 4 };
          rotulos.push({ x, y: y + 8, ...m._mide });
        } else {
          m.style.transform = `translate(${x}px, ${y}px)`;
          m.classList.toggle('bajo-rotulo', rotulos.some((o) => Math.abs(x - o.x) < o.w && y > o.y - 4 && y < o.y + o.h));
        }
      };
      const todas = [...marcas.children], esRotulo = (m) => m.classList.contains('mp-rotulo');
      todas.filter(esRotulo).forEach(pone);
      todas.filter((m) => !esRotulo(m)).forEach(pone);
    });
  }
  /** Donde se ve el nombre de una parada, el camino se apaga por debajo con el borde difuminado, como en un mapa impreso.
      El hueco se mide una vez (en píxeles, desde el punto) y se dibuja en unidades del mundo para el zoom de ahora. */
  function hueco(m, visible) {
    m.classList.toggle('con-nombre', visible);
    const r = m._hueco;
    if (!r) return;
    if (!visible) { r.setAttribute('width', 0); return; }
    if (!m._caja) {
      const a = m.getBoundingClientRect(), b = m.firstElementChild.getBoundingClientRect(), c = 5;
      m._caja = { x: b.left - (a.left + a.width / 2) - c, y: b.top - (a.top + a.height / 2) - c, w: b.width + 2 * c, h: b.height + 2 * c };
    }
    const k = cam.k, q = m._caja;
    r.setAttribute('x', +m.dataset.x + q.x / k); r.setAttribute('y', +m.dataset.y + q.y / k);
    r.setAttribute('width', q.w / k); r.setAttribute('height', q.h / k); r.setAttribute('rx', 6 / k);
    $('#mp-difumina-r')?.setAttribute('stdDeviation', 1.5 / k);
  }
  const para = () => { cancelAnimationFrame(anim); anim = 0; };

  /** Lleva la cámara a un destino. Parte siempre de donde está, así que se puede interrumpir con el dedo. */
  function vuela(destino, ms = 700) {
    para();
    const fin = dentro(destino);
    const ini = { ...cam }, t0 = performance.now();
    // Se interpola el punto del mundo que queda en el centro y el zoom en escala logarítmica: el viaje se ve recto.
    const cx0 = (ancho / 2 - ini.x) / ini.k, cy0 = (alto / 2 - ini.y) / ini.k;
    let cx1 = (ancho / 2 - fin.x) / fin.k;
    const cy1 = (alto / 2 - fin.y) / fin.k;
    cx1 += ANCHO_MUNDO * Math.round((cx0 - cx1) / ANCHO_MUNDO); // por el lado más corto del globo
    if (quieto.matches || ms === 0) {
      Object.assign(cam, fin, { x: ancho / 2 - cx1 * fin.k });
      return pinta();
    }
    const paso = (ahora) => {
      const p = Math.min(1, (ahora - t0) / ms), e = 1 - (1 - p) ** 4;
      cam.k = Math.exp(Math.log(ini.k) + (Math.log(fin.k) - Math.log(ini.k)) * e);
      cam.x = ancho / 2 - (cx0 + (cx1 - cx0) * e) * cam.k;
      cam.y = alto / 2 - (cy0 + (cy1 - cy0) * e) * cam.k;
      pinta();
      anim = p < 1 ? requestAnimationFrame(paso) : 0;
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
    const puntos = (r.paises.find((x) => x.iso === iso)?.ciudades ?? []).map((c) => posCiudad(iso, c)).filter(Boolean).map((c) => [c[1], c[2]]);
    return cajaDePuntos(partes.get(iso), puntos) ?? { x0: p[1], y0: p[2], x1: p[3], y1: p[4] };
  };
  /** Encuadra una caja del mundo en la parte del lienzo que no tapan la cifra ni los fundidos. */
  function encuadra(c, ms) {
    const w = Math.max(c.x1 - c.x0, 8), h = Math.max(c.y1 - c.y0, 8);
    const libreW = ancho - 2 * HUECO.lado, libreH = alto - HUECO.arriba - HUECO.abajo;
    const k = Math.min(kMax / 3, Math.max(kMin, Math.min(libreW / w, libreH / h)));
    vuela({ k, x: HUECO.lado + libreW / 2 - ((c.x0 + c.x1) / 2) * k, y: HUECO.arriba + libreH / 2 - ((c.y0 + c.y1) / 2) * k }, ms);
  }
  function encuadraTodo(ms) {
    const cajas = r.paises.map((p) => caja(p.iso)).filter(Boolean);
    // Sin Trikis en el mapa, Europa y África en el centro.
    E.auto = null;
    if (!cajas.length) return vuela({ k: kMin, x: ancho / 2 - 520 * kMin, y: -MUNDO.y0 * kMin }, ms);
    encuadra(cajas.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })), ms);
    // Dónde ha quedado el mapa de verdad (el vuelo lo ajusta a los bordes y al lado corto del globo). Volando no se apunta: aún no ha llegado.
    if (ms === 0 || quieto.matches) E.auto = { ...cam };
  }
  function zoomEn(px, py, factor, ms = 260) {
    const k = Math.min(kMax, Math.max(kMin, cam.k * factor));
    const mx = (px - cam.x) / cam.k, my = (py - cam.y) / cam.k;
    vuela({ k, x: px - mx * k, y: py - my * k }, ms);
  }

  // ---------- Gestos ----------
  const dedos = new Map();
  let gesto = null, rastro = [], ultimoToque = 0;
  let ancla = null; // el punto de la pantalla que hay bajo los dedos: al soltar con el zoom pasado, el mapa vuelve sin moverlo
  const punto = (ev) => { const c = lienzo.getBoundingClientRect(); return { x: ev.clientX - c.left, y: ev.clientY - c.top }; };
  function empiezaGesto() {
    const ps = [...dedos.values()];
    // Al levantar uno de los dos dedos el ancla sigue en el centro del pellizco, salvo que el que queda arrastre.
    if (ps.length >= 2) ancla = { x: (ps[0].x + ps[1].x) / 2, y: (ps[0].y + ps[1].y) / 2 };
    else if (ps.length && !gesto) ancla = { ...ps[0] };
    if (ps.length === 1) gesto = { tipo: 'mueve', px: ps[0].x, py: ps[0].y, x: cam.x, y: cam.y, movido: gesto ? 99 : 0, t0: performance.now() };
    else if (ps.length >= 2) {
      const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      gesto = { tipo: 'pellizco', d0: Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1, k0: cam.k, wx: (mx - cam.x) / cam.k, wy: (my - cam.y) / cam.k, movido: 99 };
    }
  }
  lienzo.addEventListener('pointerdown', (ev) => {
    para(); // coger el mapa en pleno vuelo lo detiene donde está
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
      Object.assign(cam, conGoma(gesto.x + dx, gesto.y + dy, cam.k));
      ancla = p;
      rastro.push({ x: p.x, y: p.y, t: performance.now() });
      if (rastro.length > 6) rastro.shift();
    } else if (ps.length >= 2) {
      const mx = (ps[0].x + ps[1].x) / 2, my = (ps[0].y + ps[1].y) / 2;
      const d = Math.hypot(ps[0].x - ps[1].x, ps[0].y - ps[1].y) || 1;
      let k = (gesto.k0 * d) / gesto.d0;
      // Fuera de los límites el zoom cede en vez de pararse en seco.
      if (k < kMin) k = kMin * (k / kMin) ** 0.35;
      else if (k > kMax) k = kMax * (k / kMax) ** 0.35;
      cam.k = k; cam.x = mx - gesto.wx * k; cam.y = my - gesto.wy * k;
      ancla = { x: mx, y: my };
    }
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
    if (d0.k !== cam.k || Math.abs(d0.y - cam.y) > 0.5) {
      // Vuelve a sus límites sin mover lo que hay bajo los dedos. Con el zoom pasado del tope, conservar x e y
      // y cambiar solo el zoom lo mandaba a otro punto del mundo: acercando la India al máximo acababa en el mar.
      const a = ancla ?? { x: ancho / 2, y: alto / 2 }, wx = (a.x - cam.x) / cam.k, wy = (a.y - cam.y) / cam.k;
      return vuela({ k: d0.k, x: a.x - wx * d0.k, y: a.y - wy * d0.k }, 380);
    }
    if (quieto.matches || Math.hypot(vx, vy) < 0.05) return;
    // Inercia: el mapa sigue a la velocidad del dedo y frena solo.
    let t = ahora;
    const paso = (n) => {
      const dt = Math.min(32, n - t);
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
    const p = punto(ev);
    zoomEn(p.x, p.y, Math.exp(-ev.deltaY * (ev.ctrlKey ? 0.012 : 0.0022)), 0);
  }, { passive: false });

  /** País bajo un punto de la pantalla. Se busca en coordenadas del mundo para que valga en cualquier vuelta. */
  function paisEn(px, py) {
    const wx = ((((px - cam.x) / cam.k) % ANCHO_MUNDO) + ANCHO_MUNDO) % ANCHO_MUNDO, wy = (py - cam.y) / cam.k;
    const p = new DOMPoint(wx, wy);
    for (const trazo of tierra.children) {
      const c = (trazo.caja ??= trazo.getBBox());
      if (wx < c.x || wx > c.x + c.width || wy < c.y || wy > c.y + c.height) continue;
      if (trazo.isPointInFill(p)) return trazo.dataset.iso;
    }
  }
  function toque(ev) {
    const p = punto(ev), ahora = performance.now();
    if (ahora - ultimoToque < 300) { ultimoToque = 0; return zoomEn(p.x, p.y, 2.2); } // doble toque: acerca
    ultimoToque = ahora;
    const iso = paisEn(p.x, p.y);
    if (!iso) return;
    if (gastado.has(iso)) al.abrePais(iso);
    else al.avisa(E.ejemplo ? txt('En el ejemplo no hay viajes a {iso}', { iso: nombrePais(iso) }) : txt('Aún no tienes Trikis en {iso}', { iso: nombrePais(iso) }));
  }
  $('#mp-todo').addEventListener('click', () => encuadraTodo(700));
  // Entrar en el mapa de ejemplo y volver al mío (SPEC 3.38): se pinta de nuevo el mapa entero, con los otros datos.
  // Antes hacen falta las ciudades: sin ellas no hay caminos ni se sabe qué parte de cada país encuadrar.
  function cambiaMapa(aEjemplo) {
    cargaCiudades().catch(() => {}).then(() => {
      if (!vivo()) return;
      cambiaDatos(aEjemplo);
      if (!aEjemplo && !A.grupos().some((g) => g.yo)) return al.aLista(); // sin Trikis no hay un «mío» al que volver (SPEC 3.38)
      seccion.outerHTML = pintaMapa();
      enciendeMapa(raiz, al);
    });
  }
  $('#mp-ver-ejemplo')?.addEventListener('click', () => { al.veEjemplo(); cambiaMapa(true); });
  $('#mp-volver')?.addEventListener('click', () => cambiaMapa(false));

  // ---------- «Por país» ----------
  /** Lleva la vista a una altura. A mano, porque el desplazamiento suave de Safari se corta al abrir un panel.
      El destino se recalcula en cada paso: mientras la lista se despliega, la página va creciendo. */
  let desplazando = 0;
  function desplaza(destino, ms = 300, alAcabar) {
    const desde = seccion.scrollTop, t0 = performance.now(), vez = ++desplazando;
    if (quieto.matches) { seccion.scrollTop = destino(); return alAcabar?.(); }
    const paso = (n) => {
      if (vez !== desplazando || !seccion.isConnected) return;
      const p = Math.min(1, (n - t0) / ms);
      seccion.scrollTop = desde + (destino() - desde) * (1 - (1 - p) ** 3);
      if (p < 1) requestAnimationFrame(paso);
      else alAcabar?.();
    };
    requestAnimationFrame(paso);
  }
  function despliega(abrir) {
    const boton = lista.querySelector('.mp-despliega');
    boton?.setAttribute('aria-expanded', abrir);
    E.abierto = abrir;
    if (abrir) {
      lista.classList.add('abierto');
      desplaza(() => Math.max(0, boton.offsetTop - 120), 420);
    } else desplaza(() => 0, 300, () => lista.classList.remove('abierto'));
  }
  lista.addEventListener('click', (ev) => {
    if (ev.target.closest('.mp-despliega')) return despliega(!lista.classList.contains('abierto'));
    const iso = ev.target.closest('.mp-pais')?.dataset.iso;
    const c = iso && caja(iso);
    if (!c) return;
    desplaza(() => 0);
    encuadra(c, 700);
    const trazo = $(`#mp-mios [data-iso="${iso}"]`);
    trazo?.classList.add('toca');
    setTimeout(() => { trazo?.classList.remove('toca'); if (yo === turno) al.abrePais(iso); }, quieto.matches ? 0 : 520);
  });
  // La barra de cada país crece al aparecer, hasta su peso respecto al que más.
  const mayor = Math.max(1, ...r.paises.map((p) => p.gastado));
  requestAnimationFrame(() => lista.querySelectorAll('.mp-barra i').forEach((b, i) => (b.style.transform = `scaleX(${r.paises[i].gastado / mayor})`)));
  // Al bajar hacia «Por país», el mapa se funde bajo la cabecera en vez de cortarse en línea recta.
  // Se pone en el propio elemento (no en una variable CSS) para no recalcular el estilo de cada país.
  const fundeMax = parseFloat(getComputedStyle(seccion).getPropertyValue('--funde-bajado')) || 0;
  const funde = () => {
    const n = Math.min(seccion.scrollTop, fundeMax);
    const m = n > 0 ? `linear-gradient(to bottom, transparent, #000 ${n}px)` : '';
    seccion.style.webkitMaskImage = m;
    seccion.style.maskImage = m;
  };
  if (E.abierto) seccion.scrollTop = E.scroll ?? 0;
  funde();
  seccion.addEventListener('scroll', () => { E.scroll = seccion.scrollTop; funde(); }, { passive: true });

  // ---------- Dibujo ----------
  function dibuja(mundo) {
    const trozos = [];
    for (const iso in mundo) trozos.push(`<path data-iso="${iso}" d="${mundo[iso][0]}"/>`);
    tierra.innerHTML = trozos.join('');
    const halo = $('#mp-halo'), mios = $('#mp-mios');
    const conCamino = new Set(misCaminos().flatMap((c) => c.paradas.map((q) => q.pais)));
    for (const p of r.paises) {
      if (!mundo[p.iso]) continue;
      for (const padre of [halo, mios]) {
        const t = document.createElementNS(SVG, 'path');
        t.setAttribute('d', mundo[p.iso][0]);
        t.dataset.iso = p.iso;
        if (!E.pintados.has(p.iso)) t.classList.add('nuevo');
        padre.append(t);
      }
      const rotulo = document.createElement('div');
      // De cerca, el país con camino deja hablar a sus paradas (SPEC 3.36): su rótulo se aparta.
      rotulo.className = `mp-rotulo fuera${conCamino.has(p.iso) ? ' con-camino' : ''}`;
      rotulo.dataset.iso = p.iso;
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
  }
  /** Cada rótulo, centrado bajo lo que se encuadra de su país. */
  function colocaRotulos() {
    for (const rotulo of marcas.querySelectorAll('.mp-rotulo')) {
      const c = caja(rotulo.dataset.iso);
      if (c) Object.assign(rotulo.dataset, { x: (c.x0 + c.x1) / 2, y: c.y1, w: c.x1 - c.x0 });
    }
  }
  /** «Verlo» al guardar un viaje en mi mapa (SPEC 3.36): del mundo entero al viaje. */
  function vuelaPendiente() {
    const gid = E.vuelo;
    if (!gid || !ancho) return;
    E.vuelo = null;
    const cajas = [...new Set(misSitios().filter((s) => s.id === gid).map((s) => s.pais))].map(caja).filter(Boolean);
    if (!cajas.length) return;
    const c = cajas.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) }));
    setTimeout(() => vivo() && encuadra(c, quieto.matches ? 0 : 1100), 350);
  }
  /** Un punto por ciudad, que sale al acercarse. Una escrita a mano que no está en la lista cuenta, pero no tiene punto. */
  function ponCiudades() {
    for (const p of r.paises) {
      const c = caja(p.iso);
      let diminuto = !!c && Math.max(c.x1 - c.x0, c.y1 - c.y0) < PAIS_DIMINUTO; // con un punto por país basta
      for (const ciudad of p.ciudades) {
        const pos = posCiudad(p.iso, ciudad);
        if (!pos) continue;
        const d = document.createElement('div');
        d.className = `mp-ciudad${diminuto ? ' siempre' : ''}`; d.dataset.x = pos[1]; d.dataset.y = pos[2];
        diminuto = false;
        marcas.append(d);
      }
    }
  }
  /** El camino de cada viaje: líneas en el dibujo del mundo y un punto por parada con su nombre y lo gastado.
      Cada nombre sale en el primer zoom de K_NOMBRES en que no pisa a otro. */
  function ponCaminos() {
    const rutas = $('#mp-rutas');
    if (!rutas || rutas.childElementCount || marcas.querySelector('.mp-parada') || !hayCiudades()) return;
    const todos = [];
    for (const c of misCaminos()) {
      const pts = c.paradas.map((p) => ({ ...p, pos: posCiudad(p.pais, p.ciudad) })).filter((p) => p.pos).map((p) => ({ ...p, x: p.pos[1], y: p.pos[2] }));
      if (pts.length > 1) {
        const linea = document.createElementNS(SVG, 'path');
        linea.setAttribute('d', pts.map((p, i) => {
          if (!i) return `M${p.x} ${p.y}`;
          const a = pts[i - 1], cx = (a.x + p.x) / 2 - (p.y - a.y) * 0.22, cy = (a.y + p.y) / 2 + (p.x - a.x) * 0.22;
          return `Q${cx.toFixed(2)} ${cy.toFixed(2)} ${p.x} ${p.y}`;
        }).join(' '));
        rutas.append(linea);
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
      const d = document.createElement('div');
      d.className = 'mp-parada'; d.dataset.x = p.x; d.dataset.y = p.y;
      if (nombres[i]) {
        d.dataset.k = nombres[i].k;
        d._hueco = document.createElementNS(SVG, 'rect');
        d._hueco.setAttribute('width', 0);
        $('#mp-huecos g')?.append(d._hueco);
        d.innerHTML = `<span class="mp-pn ${nombres[i].lado}"><b>${esc(p.ciudad)}</b>${p.cifra ? `<small>${p.cifra}</small>` : ''}</span>`; }
      marcas.append(d);
      enRuta.add(`${p.x}|${p.y}`);
    });
    // El punto de ciudad de un grupo que ya tiene su parada en el camino se aparta al acercarse.
    for (const m of marcas.querySelectorAll('.mp-ciudad')) m.classList.toggle('en-ruta', enRuta.has(`${m.dataset.x}|${m.dataset.y}`));
  }
  const vivo = () => yo === turno && lienzo.isConnected;
  if (elMundo()) dibuja(elMundo());
  else cargaMundo().then((m) => vivo() && dibuja(m), () => vivo() && al.avisa(txt('No se ha podido cargar el mapa')));
  cargaCiudades().then(() => {
    if (!vivo() || !elMundo() || marcas.querySelector('.mp-ciudad, .mp-parada')) return;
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
    if (!vivo() || !elMundo() || !mide()) return;
    // La primera vez que el mapa tiene tamaño (o si cambia mucho, al girar el móvil), se encuadra entero.
    if (!E.encuadrado || Math.abs(ancho - E.ancho) > 40) { E.encuadrado = true; encuadraTodo(0); }
    else Object.assign(cam, dentro(cam));
    E.ancho = ancho; E.alto = alto;
    pinta();
    vuelaPendiente();
  });
  vigia.observe(lienzo);
}

/** Pasa del mapa propio al de ejemplo, o al revés: el siguiente dibujo parte de cero y vuela a encuadrarlo. */
function cambiaDatos(aEjemplo) {
  Object.assign(E, { ejemplo: aEjemplo, entra: true, encuadrado: false, auto: null, abierto: false, scroll: 0, vuelo: null, pintados: new Set() });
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
