// Mapa de Trikis (SPEC 3.21): el mundo con los países donde tengo grupos y lo que llevo gastado en cada uno.
// El mapa se mueve como algo físico: sigue al dedo, conserva la velocidad al soltar y da la vuelta al globo de lado a lado.
import { miMoneda } from '../ajustes/ajustes.js?v=0.9.16';
import * as A from '../../lib/almacen.js?v=0.9.16';
import { formato } from '../../domain/dinero.js?v=0.9.16';
import { porPais } from '../../domain/mapa.js?v=0.9.16';
import { cambioEntre } from '../../domain/monedas.js?v=0.9.16';
import { guardados, cambios } from '../../lib/cambio.js?v=0.9.16';
import { esc, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.16';
import { nombrePais, bandera, cargaMundo, cargaCiudades, elMundo, posCiudad } from '../../lib/lugares.js?v=0.9.16';
import { txt } from '../../lib/idioma.js?v=0.9.16';

const SVG = 'http://www.w3.org/2000/svg';
const quieto = matchMedia('(prefers-reduced-motion: reduce)');
const FLECHA = 'M6 9l6 6 6-6';
const ENCUADRA = 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5';

// ---------- Datos ----------

/** Mis grupos (también los archivados: son viajes que he hecho), con su lugar y lo que llevo gastado yo. El ejemplo nunca cuenta (SPEC 3.22). */
function misSitios() {
  // Lo gastado se suma en «tu moneda» (SPEC 3.25): los grupos en otra moneda, al último cambio del BCE guardado.
  const tabla = guardados()?.tabla;
  sinCambio = [];
  const grupos = A.grupos().filter((g) => g.yo && !A.esEjemplo(g)).map((g) => {
    const lugar = A.lugarDe(g);
    const mio = A.cuentas(g).parte[g.yo] ?? 0;
    const x = cambioEntre(A.monedaDe(g), miMoneda(), tabla);
    if (!x && lugar) sinCambio.push(g.id);
    return { id: g.id, pais: lugar?.pais ?? null, ciudad: lugar?.ciudad ?? null, mio: Math.round(mio * x) };
  });
  // Los recuerdos (grupos eliminados solo de la lista, SPEC 3.22) cuentan igual; su id lleva «r:» delante.
  const vivos = new Set(grupos.map((s) => s.id));
  const idos = A.recuerdos().filter((r) => !vivos.has(r.id)).map((r) => ({ id: `r:${r.id}`, pais: r.pais, ciudad: r.ciudad ?? null, mio: r.mio }));
  return [...grupos, ...idos];
}
/** Grupos en otra moneda que no suman porque no hay cambio guardado. */
let sinCambio = [];
const recuerdo = (id) => (id.startsWith('r:') ? A.recuerdos().find((r) => r.id === id.slice(2)) ?? null : null);
/** Países en los que ya tengo Trikis. */
export const misPaises = () => porPais(misSitios()).paises.map((p) => p.iso);

// ---------- HTML ----------

/** La vista Mapa de Inicio. Lo que se mueve lo pone `enciendeMapa` cuando ya está en la página. */
export function pintaMapa() {
  const r = porPais(misSitios());
  if (sinCambio.length) cambios(); // para la próxima vez que se pinte
  const nombre = (id) => A.grupo(id)?.nombre ?? recuerdo(id)?.nombre ?? '';
  const filas = r.paises.map((p) => `<button class="mp-pais" data-iso="${p.iso}"><em>${bandera(p.iso)}</em>
      <span class="g"><span class="t">${esc(nombrePais(p.iso))}</span>
      <span class="mut">${cuantos(p.grupos.length, txt('Triki'), txt('Trikis'))}${p.ciudades.length ? ` · ${esc(p.ciudades.join(', '))}` : ''}</span>
      <span class="mp-barra"><i></i></span></span>
      <span class="mp-cifra">${formato(p.gastado, miMoneda())}</span></button>`).join('');
  return `<section id="mapa" aria-label="${txt('Mapa de tus Trikis')}">
    <div class="mp-caja">
      <div class="mp-lienzo" id="mp-lienzo">
        <svg id="mp-svg" aria-hidden="true"><g id="mp-mundo"><g id="mp-tierra"></g><g id="mp-halo"></g><g id="mp-mios"></g></g><use id="mp-copia" href="#mp-mundo"/></svg>
        <div id="mp-marcas"></div>
      </div>
      ${r.paises.length ? `<dl class="mp-resumen">
        <div><dt>${txt('Gastado')}</dt><dd>${formato(r.total, miMoneda())}</dd></div>
        <div><dt>${r.paises.length === 1 ? txt('País') : txt('Países')}</dt><dd>${r.paises.length}</dd></div>
        <div><dt>${r.ciudades === 1 ? txt('Ciudad') : txt('Ciudades')}</dt><dd>${r.ciudades}</dd></div></dl>` : ''}
      <button class="round mp-todo" id="mp-todo" aria-label="${txt('Ver todos mis Trikis')}"><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${ENCUADRA}"/></svg></button>
    </div>
    <div class="mp-paises${E.abierto && r.paises.length ? ' abierto' : ''}" id="mp-paises">${r.paises.length
      ? `<button class="mp-despliega" aria-expanded="${E.abierto}">${txt('Por país')} <small>${r.paises.length}</small><svg class="ico" aria-hidden="true" viewBox="0 0 24 24"><path d="${FLECHA}"/></svg></button>
        <div class="mp-plegable"><div><div class="mp-lista">${filas}</div>
        ${sinCambio.length ? `<p class="mp-nota">${txt('{length} en otra moneda no suman: falta el cambio del BCE. Se trae con conexión.', { length: cuantos(sinCambio.length, 'Triki', 'Trikis') })}</p>` : ''}
        ${r.sinLugar.length ? `<p class="mp-nota">${txt('{length} sin lugar: {nombre}', { length: cuantos(r.sinLugar.length, 'Triki', 'Trikis'), nombre: esc(r.sinLugar.map(nombre).join(', ')) })}</p>` : ''}</div></div>`
      : `<p class="mp-nota">${txt('Pon un lugar a un grupo y se iluminará en el mapa. Se elige al crearlo o, si lo creaste tú, en sus opciones.')}</p>`}</div>
  </section>`;
}

/** Panel de un país: sus grupos y lo gastado en cada uno. Tocar uno lo abre. */
export function hojaPais(iso) {
  const p = porPais(misSitios()).paises.find((x) => x.iso === iso);
  if (!p) return '';
  const todos = A.grupos();
  return `<div class="grab"></div><div class="fila"><span class="mp-bandera" aria-hidden="true">${bandera(iso)}</span><div class="g"><h1>${esc(nombrePais(iso))}</h1>
    <p class="mut peq">${txt('{length} · {importe} gastados', { length: cuantos(p.grupos.length, 'Triki', 'Trikis'), importe: formato(p.gastado, miMoneda()) })}</p></div></div>
    <div class="card">${p.grupos.map((id) => {
      const r = recuerdo(id);
      // Un recuerdo no se abre: el grupo ya no existe. Se puede quitar del mapa.
      if (r) return `<div class="row mp-recuerdo">${letraGrupo(r, 0)}
        <span class="g"><span class="t">${esc(r.nombre)}</span><span class="mut"><span class="etiqueta">${txt('Eliminado')}</span>${r.ciudad ? esc(r.ciudad) : ''}</span></span>
        <span class="r"><span class="t">${formato(r.mio, miMoneda())}</span><span class="mut">gastado</span></span>
        <button class="round mp-quita" data-a="quitar-recuerdo" data-v="${esc(r.id)}" aria-label="${txt('Quitar «{nombre}» del mapa', { nombre: esc(r.nombre) })}">${icono(I.quitar)}</button></div>`;
      const g = A.grupo(id);
      const lugar = A.lugarDe(g);
      return `<button class="row" data-a="abrir-del-mapa" data-v="${g.id}">${letraGrupo(g, todos.indexOf(g))}
        <span class="g"><span class="t">${esc(g.nombre)}</span><span class="mut">${lugar?.ciudad ? `${esc(lugar.ciudad)} · ` : ''}${cuantos(g.miembros.length, 'persona', 'personas')}</span></span>
        <span class="r"><span class="t">${formato(A.cuentas(g).parte[g.yo] ?? 0, A.monedaDe(g))}</span><span class="mut">gastado</span></span></button>`;
    }).join('')}</div>`;
}

// ---------- Cámara: pantalla = mundo · k + t ----------
// El estado vive aquí, fuera de la página: Inicio se repinta a menudo y el mapa debe seguir donde estaba.

const MUNDO = { x0: 0, x1: 1000, y0: 30, y1: 700 };
const ANCHO_MUNDO = MUNDO.x1 - MUNDO.x0;
const HUECO = { arriba: 84, abajo: 60, lado: 28 }; // lo que ocupan las cifras de arriba y los fundidos
const E = { cam: { k: 1, x: 0, y: 0 }, encuadrado: false, abierto: false, pintados: new Set(), alto: 0, ancho: 0 };
let vigia = null; // el que avisa de cambios de tamaño del mapa anterior
let anim = 0;
let turno = 0;

/**
 * Pone en marcha el mapa recién pintado: dibuja el mundo, coloca la cámara y escucha los gestos.
 * @param {HTMLElement} raiz la pantalla de Inicio
 * @param {{ abrePais: (iso: string) => void, avisa: (texto: string) => void }} al qué hacer al tocar un país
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
  let ancho = 0, alto = 0, kMin = 1, kMax = 1, pendiente = false;
  cancelAnimationFrame(anim);
  anim = 0;

  function mide() {
    ancho = lienzo.clientWidth; alto = lienzo.clientHeight;
    kMin = Math.max(ancho / ANCHO_MUNDO, alto / (MUNDO.y1 - MUNDO.y0)) || 1;
    kMax = kMin * 28;
    return ancho > 0 && alto > 0;
  }
  /** De lado a lado el mapa no tiene tope: da la vuelta. Solo hay límites arriba y abajo. */
  const limites = (k) => ({ yMin: alto - MUNDO.y1 * k, yMax: -MUNDO.y0 * k });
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
      for (const m of marcas.children) {
        let x = +m.dataset.x * cam.k + ox;
        if (Math.abs(x + vuelta - ancho / 2) < Math.abs(x - ancho / 2)) x += vuelta; // la copia más cercana al centro
        const y = +m.dataset.y * cam.k + cam.y;
        if (m.classList.contains('mp-rotulo')) {
          m.style.transform = `translate(${x}px, ${y}px) translate(-50%, 8px)`;
          m.classList.toggle('fuera', +m.dataset.w * cam.k < 64);
        } else m.style.transform = txt('translate({x}px, {y}px)', { x, y });
      }
    });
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
  /** Caja de la parte más grande de un país (para no encuadrar islas lejanas). */
  const caja = (iso) => { const p = elMundo()?.[iso]; return p ? { x0: p[1], y0: p[2], x1: p[3], y1: p[4] } : null; };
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
    if (!cajas.length) return vuela({ k: kMin, x: ancho / 2 - 520 * kMin, y: -MUNDO.y0 * kMin }, ms);
    encuadra(cajas.reduce((a, b) => ({ x0: Math.min(a.x0, b.x0), y0: Math.min(a.y0, b.y0), x1: Math.max(a.x1, b.x1), y1: Math.max(a.y1, b.y1) })), ms);
  }
  function zoomEn(px, py, factor, ms = 260) {
    const k = Math.min(kMax, Math.max(kMin, cam.k * factor));
    const mx = (px - cam.x) / cam.k, my = (py - cam.y) / cam.k;
    vuela({ k, x: px - mx * k, y: py - my * k }, ms);
  }

  // ---------- Gestos ----------
  const dedos = new Map();
  let gesto = null, rastro = [], ultimoToque = 0;
  const punto = (ev) => { const c = lienzo.getBoundingClientRect(); return { x: ev.clientX - c.left, y: ev.clientY - c.top }; };
  function empiezaGesto() {
    const ps = [...dedos.values()];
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
    if (d0.k !== cam.k || Math.abs(d0.y - cam.y) > 0.5) return vuela(cam, 380); // vuelve a su sitio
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
    else al.avisa(txt('Aún no tienes Trikis en {iso}', { iso: nombrePais(iso) }));
  }
  $('#mp-todo').addEventListener('click', () => encuadraTodo(700));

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
    const m = n > 0 ? txt('linear-gradient(to bottom, transparent, #000 {n}px)', { n }) : '';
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
    for (const p of r.paises) {
      if (!mundo[p.iso]) continue;
      for (const padre of [halo, mios]) {
        const t = document.createElementNS(SVG, 'path');
        t.setAttribute('d', mundo[p.iso][0]);
        t.dataset.iso = p.iso;
        if (!E.pintados.has(p.iso)) t.classList.add('nuevo');
        padre.append(t);
      }
      const c = caja(p.iso);
      const rotulo = document.createElement('div');
      rotulo.className = 'mp-rotulo fuera';
      rotulo.dataset.x = (c.x0 + c.x1) / 2; rotulo.dataset.y = c.y1; rotulo.dataset.w = c.x1 - c.x0;
      rotulo.innerHTML = `<b>${formato(p.gastado, miMoneda())}</b>${esc(nombrePais(p.iso))}`;
      marcas.append(rotulo);
    }
    E.pintados = new Set(r.paises.map((p) => p.iso));
    ponCiudades();
    if (!mide()) return;
    if (!E.encuadrado) { E.encuadrado = true; encuadraTodo(0); }
    else Object.assign(cam, dentro(cam));
    pinta();
  }
  /** Un punto por ciudad. Una escrita a mano que no está en la lista cuenta, pero no tiene punto. */
  function ponCiudades() {
    for (const p of r.paises) for (const ciudad of p.ciudades) {
      const pos = posCiudad(p.iso, ciudad);
      if (!pos) continue;
      const d = document.createElement('div');
      d.className = 'mp-ciudad'; d.dataset.x = pos[1]; d.dataset.y = pos[2];
      marcas.append(d);
    }
  }
  const vivo = () => yo === turno && lienzo.isConnected;
  if (elMundo()) dibuja(elMundo());
  else cargaMundo().then((m) => vivo() && dibuja(m), () => vivo() && al.avisa(txt('No se ha podido cargar el mapa')));
  cargaCiudades().then(() => { if (vivo() && elMundo() && !marcas.querySelector('.mp-ciudad')) { ponCiudades(); pinta(); } }, () => {});

  vigia?.disconnect();
  vigia = new ResizeObserver(() => {
    if (!vivo() || !elMundo() || !mide()) return;
    // La primera vez que el mapa tiene tamaño (o si cambia mucho, al girar el móvil), se encuadra entero.
    if (!E.encuadrado || Math.abs(ancho - E.ancho) > 40) { E.encuadrado = true; encuadraTodo(0); }
    else Object.assign(cam, dentro(cam));
    E.ancho = ancho; E.alto = alto;
    pinta();
  });
  vigia.observe(lienzo);
}

/** Al cambiar los grupos con lugar (uno nuevo, otro país), el mapa vuelve a encuadrarlos todos. */
export function reencuadraMapa() {
  E.encuadrado = false;
}
