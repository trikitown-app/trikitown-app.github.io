// Microanimaciones (las 35 que eligió Luis el 22/12/2026, «Otra frase» del recordatorio y «Aprobar»). Regla común: lo que se toca se convierte en el resultado o
// viaja al sitio donde va a vivir. Las fases entre paréntesis (G2, D3…) son las de la skill motion-lab, trasladadas a
// Web Animations porque la app no lleva dependencias.
//
// Cómo funciona: `enciende` envuelve acciones que ya existen en app.js. Primero se hace lo de siempre (el dato se guarda
// y la pantalla se repinta) y después se mueve, con copias sueltas que se quitan solas. Si algo falla, la app sigue igual.
// Con «reducir movimiento» no se anima nada: solo queda «mantener pulsado», que es una forma de confirmar y no un adorno.
// Los tiempos están en tokens.css (--mv-*).
import { esc, cuantos, icono, I, partido } from './html.js?v=0.9.51';
import { recolocaSaldo } from './saldo-arriba.js?v=0.9.51';
import { formato, conSigno, aCentimos } from '../domain/dinero.js?v=0.9.51';
import { importeEscrito } from '../domain/importe.js?v=0.9.51';
import { txt, enIngles } from '../lib/idioma.js?v=0.9.51';
import { saca } from '../domain/sorteo.js?v=0.9.51';

const reduce = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
const OUT = 'cubic-bezier(.23,1,.32,1)', MUEVE = 'cubic-bezier(.65,0,.35,1)', CAJON = 'cubic-bezier(.32,.72,0,1)', MUELLE = 'cubic-bezier(.34,1.5,.64,1)';
const PAPELERA = 'M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13', NUBE = 'M7 18h10a4 4 0 0 0 .5-7.9A6 6 0 0 0 6 9.5 4.3 4.3 0 0 0 7 18z', VUELTA = 'M4 5v5h5M4.6 10A8 8 0 1 1 4 14', GIRA = 'M4 12a8 8 0 0114-5l2 2M20 12a8 8 0 01-14 5l-2-2M20 4v5h-5M4 20v-5h5';

const q = (s, r = document) => r.querySelector(s);
const qa = (s, r = document) => [...r.querySelectorAll(s)];
const caja = (e) => e.getBoundingClientRect();
const espera = (ms) => new Promise((r) => setTimeout(r, ms));
/** Un tiempo de tokens.css, en ms. */
const t = (n) => { const v = getComputedStyle(document.documentElement).getPropertyValue(`--mv-${n}`).trim(); return (parseFloat(v) || 0) * (v.endsWith('ms') ? 1 : 1000); };
const an = (e, k, ms, o = {}) => e.animate(k, { duration: ms, easing: OUT, fill: 'both', ...o });
const luego = (a, f) => a.finished.then(f, f);
const seVe = (r) => r.width > 0 && r.bottom > 0 && r.top < innerHeight;
const pon = (html, padre = document.body) => { const p = document.createElement('template'); p.innerHTML = html.trim(); const e = p.content.firstElementChild; padre.append(e); return e; };
const late = (e, k = 1.14, ms = 260) => e?.animate([{ scale: 1 }, { scale: k }, { scale: 1 }], { duration: ms, easing: OUT });
const funde = (e, ms = 160) => luego(an(e, [{ opacity: 1 }, { opacity: 0 }], ms), () => e.remove());

export { q, qa, espera, an, pon, OUT, MUEVE, MUELLE }; // también las usan las animaciones del ticket (ui/lecturas/)

/** Copia suelta de un elemento, en su mismo sitio, para moverla sin tocar la pantalla. */
function copia(e) {
  const r = caja(e), c = e.cloneNode(true), cs = getComputedStyle(e);
  c.removeAttribute('id');
  c.classList.add('mv-vuelo');
  c.setAttribute('aria-hidden', 'true');
  c.inert = true;
  Object.assign(c.style, { position: 'fixed', right: 'auto', bottom: 'auto', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px`, fontSize: cs.fontSize, fontWeight: cs.fontWeight, fontFamily: cs.fontFamily, lineHeight: cs.lineHeight, letterSpacing: cs.letterSpacing, color: cs.color });
  document.body.append(c);
  return c;
}
/** Lleva el centro de una copia al centro de `d` (un elemento o un rectángulo). `arco`: cuánto sube a mitad de camino. */
function vuela(c, d, ms, { escala = 1, arco = 0, ...o } = {}) {
  const r = caja(c), a = d instanceof Element ? caja(d) : d;
  const x = a.left + a.width / 2 - r.left - r.width / 2, y = a.top + a.height / 2 - r.top - r.height / 2;
  return an(c, [{ transform: 'none' }, ...(arco ? [{ transform: `translate(${x / 2}px,${y / 2 - arco}px) scale(${(1 + escala) / 2})`, offset: 0.5 }] : []), { transform: `translate(${x}px,${y}px) scale(${escala})` }], ms, { easing: arco ? 'ease-in-out' : MUEVE, ...o });
}
function onda(x, y, veces = 1, color = '--acc') {
  for (let i = 0; i < veces; i++) {
    const o = pon(`<i class="mv-onda" style="left:${x}px;top:${y}px;border-color:var(${color})"></i>`);
    luego(an(o, [{ transform: 'scale(.2)', opacity: 1 }, { transform: 'scale(1.7)', opacity: 0 }], 620, { delay: i * 140 }), () => o.remove());
  }
}
/** Céntimos de un importe ya escrito en pantalla, en el idioma de la app. */
function centimos(s) {
  const m = (enIngles() ? /(\d[\d,]*)\.(\d\d)/ : /(\d[\d.]*),(\d\d)/).exec(s);
  return m ? (/[−-]/.test(s) ? -1 : 1) * (Number(m[1].replace(/[.,]/g, '')) * 100 + Number(m[2])) : null;
}
/** Rueda una cifra (G2) de `a` a `b` céntimos. `pinta` la escribe; al acabar queda exactamente `final`. */
function rueda(e, a, b, ms, pinta, final = e.innerHTML) {
  if (a === null || b === null || a === b) return Promise.resolve();
  const t0 = performance.now();
  const turno = (e.mvTurno = (e.mvTurno ?? 0) + 1); // si llega otra cifra a mitad, manda la última
  return new Promise((ok) => {
    (function paso() {
      if (!e.isConnected || e.mvTurno !== turno) return ok();
      const p = Math.min(1, (performance.now() - t0) / ms);
      if (p === 1) { e.innerHTML = final; return ok(); }
      e.innerHTML = pinta(Math.round(a + (b - a) * (1 - (1 - p) ** 3)));
      requestAnimationFrame(paso);
    })();
  });
}
/** FLIP (D4): apunta dónde está cada fila y, tras repintar, la trae desde allí. La hija descuenta lo que ya se mueve su madre. */
function sitios(sel, clave) {
  const antes = new Map(qa(sel).map((e) => [clave(e), caja(e).top]));
  return ({ menos = null, retraso = 0, ms = t('hueco') } = {}) => {
    const mueve = new Map();
    const nuevas = [];
    for (const e of qa(sel)) {
      const k = clave(e);
      if (!antes.has(k)) { nuevas.push(e); continue; }
      const total = antes.get(k) - caja(e).top;
      const madre = e.parentElement?.closest(sel);
      mueve.set(e, total);
      const d = total - (mueve.get(madre) ?? 0);
      if (k !== menos && Math.abs(d) > 0.5) e.animate([{ transform: `translateY(${d}px)` }, { transform: 'none' }], { duration: ms, delay: retraso, easing: OUT, fill: 'backwards' });
    }
    return nuevas;
  };
}

// ---------- La lista de Inicio (SPEC 3.45): filtro y píldora de Archivados ----------

const PILDORA = '#v-inicio .ini-arch', TARJETAS = '#v-inicio .ini-lista .tarjeta';
const claveTarjeta = (e) => q('[data-a="abrir"]', e)?.dataset.v ?? 'pildora';
const centro = (r) => ({ x: r.left + r.width / 2, y: r.top + r.height / 2 });
const enPildora = () => Number(q(`${PILDORA} i`)?.textContent ?? 0);
/** El número de la píldora rueda de `era` al de ahora cuando la tarjeta llega (o en cuanto sale), y la píldora cede. */
function cuentaPildora(era, ms) {
  const p = q(PILDORA), i = p && q('i', p), es = enPildora();
  if (!p || es === era) return;
  if (!era) return void an(p, [{ opacity: 0, transform: 'scale(.9)' }, { opacity: 1, transform: 'none' }], 240, { delay: ms * 0.4, fill: 'backwards' }); // es la primera: aparece
  i.textContent = era;
  setTimeout(() => {
    if (!i.isConnected) return;
    late(p, 1.07, 280);
    i.innerHTML = `<span>${es}</span>`;
    an(i.firstChild, [{ transform: `translateY(${es > era ? 9 : -9}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 200, { fill: 'none' });
  }, ms);
}
/**
 * Se archiva, vuelve una o se filtra: cada tarjeta va a donde va a vivir. `hace` cambia la lista.
 * Con Archivados cerrado, la que se archiva se encoge hasta la píldora y la que vuelve sale de ella; abierto, vuela a su sitio.
 */
function mueveTarjetas(hace, filtra = false) {
  const foto = () => new Map(qa(TARJETAS).map((e) => { const f = q('.grupo', e); return [claveTarjeta(e), { e, f, r: caja(f), archivada: f.classList.contains('archivado') }]; }));
  const antes = foto(), nAntes = enPildora(), pAntes = q(PILDORA);
  for (const x of antes.values()) if (seVe(x.r)) x.c = copia(x.f);
  const cPildora = pAntes && seVe(caja(pAntes)) ? copia(pAntes) : null;
  const recoloca = sitios(`${TARJETAS}, ${PILDORA}`, claveTarjeta);
  hace();
  const ahora = foto(), p = q(PILDORA), rp = p && caja(p), sube = enPildora() > nAntes, baja = enPildora() < nAntes, ms = t('viaje');
  const cambia = [...ahora].find(([k, x]) => antes.has(k) && antes.get(k).archivada !== x.archivada)?.[0] ?? null; // la que pasa de una lista a la otra
  const nuevas = recoloca({ menos: cambia }).filter((e) => e !== p);
  if (cPildora) p ? cPildora.remove() : funde(cPildora, 140);
  for (const [k, { r, c }] of antes) {
    if (!c) continue;
    const a = ahora.get(k);
    if (a && k !== cambia) c.remove(); // sigue en su lista: la ha movido `recoloca`
    else if (a && seVe(a.r)) {
      a.e.style.opacity = 0;
      const x = a.r.left - r.left, y = a.r.top - r.top;
      luego(an(c, [{ transform: 'none' }, { transform: `translate(${x / 2}px,${y * 0.45}px) scale(.88)`, offset: 0.45 }, { transform: `translate(${x}px,${y}px)` }], ms, { easing: MUEVE }), () => { a.e.style.opacity = ''; funde(c, 140); });
    } else if (!filtra && (a || (p && sube))) { // a la píldora o, si no se ve su sitio, hacia él
      const de = centro(r), d = centro(a ? a.r : rp), x = d.x - de.x, y = Math.max(-r.height, Math.min(innerHeight + 40, d.y)) - de.y;
      luego(an(c, [{ transform: 'none', opacity: 1 }, { transform: `translate(${x * 0.45}px,${y * 0.3}px) scale(.82)`, opacity: 1, offset: 0.4 }, { opacity: 1, offset: 0.78 }, { transform: `translate(${x}px,${y}px) scale(.2)`, opacity: 0 }], ms, { easing: MUEVE }), () => c.remove());
    } else luego(an(c, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'scale(.97)' }], 140), () => c.remove());
  }
  nuevas.forEach((e, i) => {
    const r = ahora.get(claveTarjeta(e)).r;
    if (filtra || !baja || !cPildora) return void an(e, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 240, { delay: 60 + Math.min(i, 5) * 30, fill: 'backwards' });
    const de = centro(rp ?? caja(cPildora)), a = centro(r); // sale de la píldora
    e.style.zIndex = 3;
    luego(an(e, [{ transform: `translate(${de.x - a.x}px,${de.y - a.y}px) scale(.2)`, opacity: 0 }, { opacity: 1, offset: 0.3 }, { transform: 'none', opacity: 1 }], ms, { easing: OUT, fill: 'none' }), () => (e.style.zIndex = ''));
  });
  if (!filtra) cuentaPildora(nAntes, sube ? ms * 0.8 : 0);
}
/** Las filas nuevas de la lista: entra igual la que llega de otro móvil que la que apuntas tú. */
const entran = (nuevas) => nuevas.forEach((e) => { if (!e.parentElement.closest('.mv-entra')) e.classList.add('mv-entra'), luego(an(e, [{ opacity: 0, transform: 'translateY(-13px) scale(.97)' }, { opacity: 1, transform: 'none' }], 250), () => e.classList.remove('mv-entra')); });
const claveLista = (e) => e.querySelector('.row')?.dataset.v ?? e.firstElementChild?.textContent;
const LISTA = '#lista > div, #lista .sw';
/** El botón se encoge a un círculo (O4). Devuelve la copia, que es la que se mueve. */
function gota(b, { clase = '', lado = 58 } = {}) {
  const r = caja(b);
  const g = pon(`<div class="mv-gota ${clase}" aria-hidden="true" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px"><span>${esc((b.matches('.op-fila') ? q('b', b) : b).textContent.trim())}</span></div>`); // de una fila con explicación, solo su título
  an(g.firstElementChild, [{ opacity: 1 }, { opacity: 0 }], 120);
  g.lista = an(g, [{ left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }, { left: `${r.left + r.width / 2 - lado / 2}px`, top: `${r.top + r.height / 2 - lado / 2}px`, width: `${lado}px`, height: `${lado}px` }], t('gota'), { easing: MUEVE }).finished;
  return g;
}
const dibuja = (svg, ms = 250) => { const p = q('path', svg), l = p.getTotalLength(); p.style.strokeDasharray = l; return an(p, [{ strokeDashoffset: l }, { strokeDashoffset: 0 }], ms); };

let D = null; // lo que presta app.js: { acciones, A, V, F, app, hoja, haptico, ocupado, pendiente }
let ultimo = { a: '', e: null, t: 0 }; // el último botón tocado
const tocado = (a) => (ultimo.a === a && performance.now() - ultimo.t < 600 && ultimo.e?.isConnected ? ultimo.e : null);
const grupo = () => (D.V.vista === 'grupo' ? D.A.grupo(D.V.gid) : null);
const dinero = (g) => (n) => esc(formato(n, D.A.monedaDe(g)));
/** Lo último que ya se anunció en cada grupo, para no repetirlo en cada visita. Se queda en este dispositivo. */
const anunciado = (g, que) => D.A.ajuste('animado')?.[g.id]?.[que];
const anuncia = (g, que, valor) => { const a = D.A.ajuste('animado') ?? {}; D.A.ponAjuste('animado', { ...a, [g.id]: { ...a[g.id], [que]: valor } }); };

// ---------- Entrar: el botón espera y, si la contraseña no vale, vuelve y lo dice (O4, O5) ----------

let cuenta = null;
function cuentaEspera(b) {
  const r = caja(b), g = gota(b);
  document.documentElement.classList.add('mv-entrando'); // el botón de verdad se esconde aunque se repinte
  cuenta = { g, r, desde: performance.now() };
  g.lista.then(() => { if (cuenta?.g === g && !cuenta.fin) cuenta.orbita = pon(`<div class="mv-orbita">${'<i></i>'.repeat(6)}</div>`, g); });
}
/** Quita el círculo y devuelve el botón. */
export const cuentaQuita = () => { cuenta?.g.remove(); cuenta = null; document.documentElement.classList.remove('mv-entrando'); };
/** Mientras se espera al servidor, la pantalla de acceso no se repinta por debajo. */
export const entrando = () => !!cuenta;
/** La cuenta no ha entrado. `clave`: el servidor ha rechazado la contraseña (y no es la conexión ni el correo). Devuelve si ya lo ha contado en pantalla. */
export function cuentaFalla(texto, clave) {
  if (!cuenta || cuenta.fin) return false;
  const { g, r } = cuenta;
  cuenta.fin = true;
  cuenta.orbita?.remove();
  const b = q('[data-a="entrar-correo"]'), c = q('#ac-clave');
  if (!b || !c) { cuentaQuita(); return false; }
  g.firstElementChild.textContent = b.textContent;
  an(g.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], 200, { delay: 140 });
  luego(an(g, [{}, { left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, height: `${r.height}px` }], t('gota')), cuentaQuita);
  q('.mv-fallo')?.remove();
  c.after(pon(`<p class="peq mv-fallo" role="alert">${esc(texto)}</p>`));
  if (clave) {
    c.classList.add('mv-mal');
    c.animate([0, -7, 6, -4, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: t('no') });
    c.addEventListener('input', () => { c.classList.remove('mv-mal'); q('.mv-fallo')?.remove(); }, { once: true });
    late(q('[data-a="olvido"]'), 1.08, 420);
  }
  return true;
}
/** La petición ha terminado. Si nadie ha entrado ni fallado (falta confirmar el correo), el botón vuelve. */
export const cuentaAcaba = () => { const c = cuenta; if (c) setTimeout(() => cuenta === c && !c.fin && cuentaQuita(), 900); };

// ---------- Invitado (G4, O5) ----------

/** Tu avatar salta a un hueco nuevo de la lista. Se llama con la persona ya guardada; al acabar se entra en el grupo. */
export async function hazSitio(nombre) {
  const de = q('#v-quien .yo .av'), card = q('#v-quien .card');
  if (reduce.matches || !de || !card?.lastElementChild) return;
  const v = copia(de);
  de.style.visibility = 'hidden';
  const f = card.lastElementChild.cloneNode(true);
  q('.g', f).textContent = nombre;
  f.lastElementChild.textContent = txt('Ya estás');
  const a = de.cloneNode(true);
  a.className = a.className.replace('av-44', 'av-36');
  if (!a.matches('.em, .foto')) for (const x of [a, v]) x.textContent = nombre[0].toUpperCase();
  q('.av', f).replaceWith(a);
  card.append(f);
  f.scrollIntoView({ block: 'nearest' });
  const h = caja(f).height, d = caja(a);
  an(f, [{ height: 0, minHeight: 0, opacity: 0 }, { height: `${h}px`, minHeight: 0, opacity: 1 }], t('hueco'));
  an(f.lastElementChild, [{ opacity: 0, transform: 'translateX(10px)' }, { opacity: 1, transform: 'none' }], 240, { delay: 380 });
  await vuela(v, d, t('salto'), { escala: 0.82, arco: 26 }).finished;
  a.style.visibility = '';
  v.remove();
  late(a, 1.2, 320);
  await espera(420);
}
/** «Soy yo» en un nombre que ya se unió: avisa la primera vez y deja entrar la segunda (puede ser su otro móvil). */
function yaEsta(v) {
  const g = D.A.porCodigo(D.V.codigo), f = q(`#v-quien [data-a="soy"][data-v="${CSS.escape(v)}"]`);
  if (!g || !f || f.dataset.avisado || !g.historial.some((h) => h.tipo === 'miembro' && h.autor === v)) return false;
  f.dataset.avisado = '1';
  const s = f.lastElementChild;
  const cambia = async (texto, clase) => {
    if (reduce.matches) return void ((s.textContent = texto), (s.className = clase));
    await an(s, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateY(-10px)' }], 140).finished;
    s.textContent = texto;
    s.className = clase;
    await an(s, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 220).finished;
  };
  if (!reduce.matches) q('.av', f).animate([0, -14, 11, -7, 4, 0].map((r) => ({ transform: `rotate(${r}deg)` })), { duration: t('no') * 1.6 });
  cambia(txt('Ya está dentro'), 'mut t').then(() => espera(1100)).then(() => f.isConnected && cambia(txt('Sí, soy yo'), 'acc t'));
  return true;
}

// ---------- Nuevo gasto: la IA se lo piensa (G3) ----------

let ruedaIA = 0;
/** Repinta la píldora de categoría con `pinta` y, si la IA ha cambiado de idea, hace rodar el icono hasta el nuevo. */
export function categoria(pinta, otros) {
  const antes = q('#f-cat');
  const era = antes?.dataset.cat;
  pinta();
  const b = q('#f-cat'), svg = b && q('svg', b);
  if (reduce.matches || !svg || !antes) return;
  if (b.dataset.cat === era) return void b.replaceWith(antes); // sigue igual: no se corta lo que esté rodando
  // Mientras se escribe, cada letra puede cambiarla: solo rueda la última.
  const turno = ++ruedaIA, nuevo = svg.outerHTML, viejo = q('svg', antes);
  if (viejo) svg.outerHTML = viejo.outerHTML; // hasta que rueda se queda el de antes, para no adelantar el resultado
  setTimeout(() => {
    const p = q('#f-cat'), s = p && q('svg', p);
    if (turno !== ruedaIA || !s) return;
    const r = caja(s), lista = [...otros.sort(() => Math.random() - 0.5).slice(0, 5).map(icono), nuevo];
    const v = pon(`<span class="mv-rueda" style="width:${r.width}px;height:${r.height}px"><span>${lista.join('')}</span></span>`);
    s.replaceWith(v);
    luego(an(v.firstElementChild, [{ transform: 'none' }, { transform: `translateY(${-r.height * (lista.length - 1)}px)` }], t('ia'), { easing: 'cubic-bezier(.3,.1,.2,1)' }), () => {
      if (!v.isConnected) return;
      const fin = v.firstElementChild.lastElementChild;
      v.replaceWith(fin);
      late(fin, 1.25, 320);
    });
  }, 220);
}

// ---------- Gastos ----------

/** Deslizar con tope (D1): el icono crece con el dedo y da un golpe al llegar. El gesto es el de app.js. */
export function desliza(fila, dx, umbral) {
  const caja_ = fila.parentElement, h = q(dx < 0 ? '.hint.hr' : '.hint.hl', caja_);
  if (!h || h.classList.contains('botones-tarjeta') || reduce.matches) return;
  let i = q('.mv-icono', h);
  if (!i) {
    const d = fila.classList.contains('grupo') ? I.archivar : dx < 0 ? PAPELERA : I.editar;
    i = pon(icono(d), h);
    i.classList.add('mv-icono');
    if (dx > 0) h.prepend(i);
  }
  const p = Math.min(1, Math.abs(dx) / umbral);
  i.style.transform = `scale(${0.45 + 0.55 * p}) rotate(${(1 - p) * (dx < 0 ? 30 : -30)}deg)`;
  if (p === 1 && !i.dataset.tope) { i.dataset.tope = '1'; late(i, 1.35, 240); }
  else if (p < 1) delete i.dataset.tope;
}

const vistos = new Map(); // grupo → gastos que ya estaban en pantalla
const vivos = (g) => g.gastos.filter((x) => !x.eliminado && !x.saldada);
/** Llegan cambios de fuera (G4, G2). `pinta` los pone en pantalla; si son gastos nuevos de otra persona, se cuentan. */
export function llegan(pinta) {
  const g = grupo(), sabia = g && vistos.get(g.id);
  const lugar = g && D.V.pestana === 'gastos' && !document.hidden && !D.app.classList.contains('hoja');
  if (reduce.matches || !lugar || !sabia) return pinta();
  const autor = (x) => g.historial.find((h) => h.gasto === x.id)?.autor;
  const nuevos = vivos(g).filter((x) => !sabia.has(x.id) && autor(x) && autor(x) !== g.yo);
  if (!nuevos.length) return pinta();
  const saldo = q('#v-grupo .saldo'), era = saldo && centimos(saldo.textContent), recoloca = sitios(LISTA, claveLista);
  const quien = D.A.miembro(g, autor(nuevos[0])), uno = nuevos.length === 1 ? nuevos[0] : null;
  pinta();
  entran(recoloca());
  const s = q('#v-grupo .saldo'), final = s?.innerHTML, es = s && centimos(s.textContent), moneda = D.A.monedaDe(g);
  const rodara = s && era !== null && es !== null && era !== es && enSuSitio(s);
  if (rodara) s.innerHTML = partido(conSigno(era, moneda));
  const color = `style="--c:var(--av-${quien.color})"`;
  const texto = uno ? txt('{nombre} ha apuntado {concepto}', { nombre: esc(quien.nombre), concepto: esc(uno.concepto) }) : txt('{n} gastos nuevos', { n: nuevos.length });
  const c = pon(`<div class="mv-capsula" role="status"><span class="av av-32${quien.avatar ? ' em' : ''}" ${color}>${esc(quien.avatar || quien.nombre[0].toUpperCase())}</span><span class="g">${texto}</span></div>`);
  (async () => {
    await an(c, [{ transform: 'translateY(-150%)' }, { transform: 'none' }], t('salto'), { easing: CAJON }).finished;
    await espera(t('lee'));
    const i = uno && q(`#lista .row[data-v="${CSS.escape(uno.id)}"] .ic`), r = i && caja(i);
    if (r && seVe(r)) {
      const v = copia(q('.av', c));
      luego(vuela(v, r, t('viaje'), { arco: -20 }), () => { funde(v, 220); late(i, 1.18); });
    }
    luego(an(c, [{ opacity: 1 }, { opacity: 0 }], 200), () => c.remove());
    await espera(t('viaje'));
    if (!rodara || !s.isConnected) return;
    if (enSuSitio(s)) await rueda(s, era, es, t('cifra'), (n) => partido(conSigno(n, moneda)), final);
    else s.innerHTML = final; // se ha bajado mientras tanto
    recolocaSaldo();
  })();
}

/** El anillo del aviso con «Deshacer» dura lo mismo que el aviso (D5). */
export function anillo(aviso, ms) {
  const b = q('[data-a="deshacer"]', aviso);
  if (!b || reduce.matches) return;
  b.insertAdjacentHTML('afterbegin', '<svg class="mv-anillo" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" pathLength="100" stroke-dasharray="100"/></svg>');
  an(q('circle', b), [{ strokeDashoffset: 0 }, { strokeDashoffset: 100 }], ms, { easing: 'linear' });
}

// Guardado sin conexión (O6): mientras un gasto mío no ha subido, su icono lleva una nube.
const nubes = new Map(); // gasto → { gid, vista }
let relojNube = 0;
function pintaNubes() {
  const g = grupo();
  for (const [id, n] of nubes) {
    const gr = D.A.grupo(n.gid);
    const espera_ = gr && D.pendiente(gr);
    const f = g?.id === n.gid ? q(`#lista .row[data-v="${CSS.escape(id)}"]`) : null;
    const ic = f && q('.ic', f);
    let s = ic && q('.mv-nube', ic);
    if (espera_) {
      if (ic && !s) {
        s = pon(`<span class="mv-nube" role="img" aria-label="${esc(txt('Sin subir todavía'))}">${icono(NUBE)}</span>`, ic);
        if (!n.vista) an(s, [{ transform: 'scale(0)' }, { transform: 'none' }], 320, { easing: MUELLE });
      }
      n.vista ||= !!s;
      s?.classList.toggle('sube', navigator.onLine !== false);
      continue;
    }
    nubes.delete(id);
    if (!ic || !n.vista) continue;
    s ??= pon('<span class="mv-nube"></span>', ic);
    s.className = 'mv-nube hecha';
    s.innerHTML = icono(I.hecho);
    dibuja(s);
    late(s, 1.35, 300);
    setTimeout(() => s.isConnected && luego(an(s, [{ transform: 'none', opacity: 1 }, { transform: 'scale(0)', opacity: 0 }], 200), () => s.remove()), 1000);
  }
  if (!nubes.size) relojNube = void clearInterval(relojNube);
}

// ---------- Saldos: mantener y empujar la barra (S3, S4, R4, G2) ----------

let mano = null, tapa = null; // tapa: el dedo que ha completado un «mantener»; al levantarlo no toca lo que haya quedado debajo
function sueltaMano(hecho = false) {
  if (!mano) return;
  const { lleno, a, reloj } = mano;
  mano = null;
  clearTimeout(reloj);
  if (hecho || !lleno) return;
  const c = getComputedStyle(lleno).clipPath;
  a.cancel();
  luego(an(lleno, [{ clipPath: c }, { clipPath: 'inset(0 100% 0 0)' }], 200), () => lleno.remove());
}
function mantiene(ev) {
  const b = ev.target.closest?.('.mv-mantener');
  if (!b || !ev.isPrimary || ev.button) return;
  const m = (mano = { b, x: ev.clientX, y: ev.clientY, id: ev.pointerId });
  // Un toque corto abre el panel de siempre: solo empieza a llenarse si el dedo se queda.
  m.reloj = setTimeout(() => {
    if (mano !== m || !b.isConnected) return;
    m.lleno = pon('<i class="mv-lleno"></i>', b);
    m.a = an(m.lleno, [{ clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0 0 0)' }], t('mantener'), { easing: 'linear' });
    m.a.finished.then(() => {
      if (mano !== m) return;
      sueltaMano(true);
      tapa = { id: m.id, x: m.x, y: m.y, hasta: Infinity };
      D.haptico(true);
      b.style.minWidth = `${caja(b).width}px`;
      b.innerHTML = `<i class="mv-lleno"></i>${icono(I.hecho)}`;
      dibuja(q('svg', b));
      late(b, 1.05);
      setTimeout(() => b.isConnected && D.acciones['pagar-si'](b.dataset.v), 320);
    }, () => {});
  }, 140);
}
function pagado(v, hace) {
  const g = grupo();
  const k = '#v-grupo .mios .deuda', claveD = (e) => e.querySelector('.fila .t')?.textContent ?? e.className + (e.dataset.v ?? e.textContent.slice(0, 14));
  const d = q(`.mios [data-a="pagar"][data-v="${CSS.escape(v)}"]`)?.closest('.deuda');
  const big = d && q('#v-grupo .resumen-yo .big'), era = big && centimos(big.textContent), bar = q('#v-grupo .track.avance i');
  if (!g || !big) return hace();
  const c = copia(q('.av', d)), w0 = bar ? caja(bar).width : 0, neg = big.classList.contains('neg');
  const recoloca = sitios(`${k}, #v-grupo .scroll > :not(.cab):not(.resumen-yo), #v-grupo .contenido > *`, claveD);
  hace();
  // Se mide antes de mover nada: con las filas ya en marcha, la barra estaría en otro sitio.
  const b2 = q('#v-grupo .track.avance'), i2 = b2 && q('i', b2), r = b2 && caja(b2), w1 = i2 ? caja(i2).width : 0;
  recoloca();
  const n = q(`#v-grupo .resumen-yo .big.${neg ? 'neg' : 'pos'}`);
  if (n) rueda(n, era, centimos(n.textContent), t('cifra'), (c) => partido(formato(c, D.A.monedaDe(g))));
  if (!r || !seVe(r) || r.top > (q('#v-grupo nav') ? caja(q('#v-grupo nav')).top : innerHeight)) return void funde(c);
  const y = r.top + r.height / 2;
  const a = an(i2, [{ width: `${w0}px` }, { width: `${w1}px` }], t('cifra'), { delay: t('viaje'), easing: MUELLE });
  luego(vuela(c, { left: r.left + w0 - 11, width: 22, top: y - 11, height: 22 }, t('viaje'), { escala: 0.7, arco: -30 }), async () => {
    const m = new DOMMatrix(getComputedStyle(c).transform);
    await an(c, [{ transform: `translate(${m.e}px,${m.f}px) scale(.7)` }, { transform: `translate(${m.e + w1 - w0}px,${m.f}px) scale(.7)` }], t('cifra'), { easing: MUELLE }).finished;
    onda(r.left + w1, y, 1, '--pos');
    funde(c, 200);
    a.cancel();
  });
}

// ---------- Gráficas ----------

/** El rosco responde (G2): la categoría gira hasta arriba y el centro enseña su total. Desde el centro se abre su desglose. */
function giraRosco(v) {
  const r = q('#v-grupo .rosco'), s = q('svg', r), cs = qa('circle', s), le = qa('#v-grupo .leyenda button'), i = le.findIndex((b) => b.dataset.v === v);
  if (!r || i < 0) return false;
  const et = q('.mut', r), n = q('b', r), g = grupo();
  r.mv ??= { on: -1, giro: 0, total: n.innerHTML, etiqueta: et.textContent };
  const E = r.mv, de = centimos(n.textContent);
  E.on = E.on === i ? -1 : i;
  let hasta = 0;
  if (E.on >= 0) {
    const largo = parseFloat(cs[i].getAttribute('stroke-dasharray')), o = Number(cs[i].getAttribute('stroke-dashoffset'));
    hasta = -(25 - o + largo / 2) * 3.6;
    while (hasta < E.giro - 180) hasta += 360;
    while (hasta > E.giro + 180) hasta -= 360;
  }
  an(s, [{ transform: `rotate(${E.giro}deg)` }, { transform: `rotate(${hasta}deg)` }], t('viaje'), { easing: CAJON });
  E.giro = hasta;
  r.classList.toggle('mv-elige', E.on >= 0);
  cs.forEach((c, k) => c.classList.toggle('on', k === E.on));
  le.forEach((b, k) => { b.classList.toggle('mv-off', E.on >= 0 && k !== E.on); b.setAttribute('aria-pressed', String(k === E.on)); });
  et.textContent = E.on < 0 ? E.etiqueta : le[i].childNodes[1].textContent.trim();
  an(et, [{ opacity: 0, transform: 'translateY(6px)' }, { opacity: 1, transform: 'none' }], 200);
  const total = E.on < 0 ? E.total : dinero(g)(centimos(q('.mut', le[i]).textContent) ?? 0);
  rueda(n, de, E.on < 0 ? centimos(E.total) : centimos(total), t('cifra'), dinero(g), total);
  q('.mv-ver', r)?.remove();
  if (E.on >= 0) pon(`<button class="enlace mv-ver" data-a="categoria-ver" data-v="${esc(v)}">${txt('Ver gastos')}</button>`, n.parentElement);
  return true;
}

/**
 * Parada a parada (S1, G2): el viaje se construye de principio a fin. La línea baja, cae cada parada con su barra y, arriba, la fecha avanza y
 * la cuenta sube hasta donde va el viaje. Una vez por visita a Gráficas, cuando la tarjeta se ve, y con «Repetir».
 */
export function recorre(otra = false) {
  const c = q('#v-grupo .vj'), li = qa('.vj-paradas li', c ?? document), g = grupo();
  if (reduce.matches || !c || !g || li.length < 2) return;
  const dia = q('[data-vj-dia]', c), suma = q('[data-vj-suma]', c), pinta = dinero(g);
  const final = [dia.dataset.fin ??= dia.innerHTML, suma.dataset.fin ??= suma.innerHTML];
  const vez = (c.mvVez = (c.mvVez ?? 0) + 1), sigue = () => c.isConnected && c.mvVez === vez; // «Repetir» a mitad empieza otra vez; si se repinta, queda entero
  const quita = () => { c.classList.remove('mv-monta'); li.forEach((l) => l.classList.remove('mv-paso', 'mv-ya')); };
  quita();
  void c.offsetWidth; // que las animaciones empiecen de cero
  c.classList.add('mv-monta');
  dia.innerHTML = '&nbsp;';
  suma.innerHTML = pinta(0);
  const paso = Math.min(560, Math.max(190, t('viaje-entero') / li.length));
  c.style.setProperty('--paso', `${paso}ms`);
  const monta = async () => {
    await espera(otra ? 120 : 260);
    let va = 0;
    for (const [k, l] of li.entries()) {
      if (!sigue()) return;
      li[k - 1]?.classList.add('mv-ya');
      l.classList.add('mv-paso');
      // El importe de verdad se apunta la primera vez: con «Repetir» a mitad, el texto es una cifra que aún estaba subiendo y se quedaba esa.
      const b = q(':scope > b', l), fin = (b.dataset.fin ??= b.innerHTML), n = centimos(fin), llega = Number(l.dataset.suma);
      if (l.dataset.dia) dia.textContent = l.dataset.dia;
      if (n) rueda(b, 0, n, paso * 1.2, pinta, fin);
      rueda(suma, va, llega, paso * 0.95, pinta, pinta(llega));
      va = llega;
      await espera(paso);
    }
    await espera(paso * 0.6);
    if (!sigue()) return;
    [dia.innerHTML, suma.innerHTML] = final;
    late(suma, 1.06, 320);
    quita();
  };
  if (otra) return void monta();
  const ojo = new IntersectionObserver((es) => {
    if (!es.some((e) => e.isIntersecting && e.intersectionRect.height > 120)) return;
    ojo.disconnect();
    monta();
  }, { threshold: [0, 0.1, 0.2, 0.3, 0.5] });
  ojo.observe(c);
}

// ---------- Invitar ----------

/** El QR se forma desde el centro (A2) en un lienzo encima; debajo está el de verdad, que ya se puede leer al acabar. */
function formaQR() {
  const s = q('#hoja .qr-marco svg'), p = s && q('path:last-of-type', s), W = s?.viewBox.baseVal.width;
  const mods = [...(p?.getAttribute('d') ?? '').matchAll(/M(\d+) (\d+)/g)].map(([, x, y]) => [Number(x), Number(y)]);
  if (!mods.length || !W) return;
  const r = caja(s), k = Math.min(3, devicePixelRatio || 1), c = document.createElement('canvas'), x = c.getContext('2d');
  c.width = r.width * k;
  c.height = r.height * k;
  c.className = 'mv-qr';
  s.parentElement.style.position = 'relative';
  Object.assign(c.style, { left: `${s.offsetLeft ?? 0}px`, width: `${r.width}px`, height: `${r.height}px` });
  s.parentElement.append(c);
  const m = caja(s.parentElement);
  c.style.left = `${r.left - m.left}px`;
  c.style.top = `${r.top - m.top}px`;
  p.style.opacity = 0;
  x.fillStyle = getComputedStyle(p).fill;
  const u = c.width / W, t0 = performance.now(), dura = t('qr') * 0.58, reparte = t('qr') * 0.6;
  s.parentElement.animate([{ transform: 'scale(.86)' }, { transform: 'none' }], { duration: 480, easing: OUT });
  (function paso() {
    if (!c.isConnected) return;
    const ya = performance.now() - t0;
    let fin = true;
    x.clearRect(0, 0, c.width, c.height);
    for (const [a, b] of mods) {
      const dx = a - W / 2, dy = b - W / 2, e = Math.max(0, Math.min(1, (ya - (Math.hypot(dx, dy) / W) * reparte) / dura));
      if (e < 1) fin = false;
      if (!e) continue;
      const v = 1 - (1 - e) ** 3, g = (1 - v) * 2.4, l = u * (0.35 + 0.65 * v) + 0.3;
      x.fillRect((W / 2 + (dx * Math.cos(g) - dy * Math.sin(g)) * v) * u, (W / 2 + (dx * Math.sin(g) + dy * Math.cos(g)) * v) * u, l, l);
    }
    if (!fin) return void requestAnimationFrame(paso);
    p.style.opacity = '';
    c.remove();
  })();
}

// ---------- «¿De dónde sale?»: el dinero va de una cara a otra (S1) ----------

/** Una moneda recorre el arco de cada pago pendiente, de quien paga a quien cobra, y entonces sale el importe. */
function monedas() {
  qa('#hoja .viaje-pago').forEach((e, i) => {
    const m = q('.moneda', e), l = q('path', e), ancho = caja(q('svg', e)).width / 200, n = l.getTotalLength(), delay = 450 + i * 180;
    const puntos = Array.from({ length: 25 }, (_, k) => { const p = l.getPointAtLength((n * k) / 24); return { transform: `translate(${(p.x - 200) * ancho}px,${p.y - 8}px)` }; });
    an(m, puntos, t('moneda'), { delay, easing: MUEVE, fill: 'backwards' });
    an(q('b', e), [{ opacity: 0, transform: 'scale(.7)' }, { opacity: 1, transform: 'none' }], 320, { delay: delay + t('moneda') - 50, easing: MUELLE, fill: 'backwards' });
  });
}

// ---------- Cierre: sale el ticket (G1) ----------

let imprime = false;
async function ticket(b, g) {
  const r = caja(b), k = D.A.cuentas(g), filas = [...k.orden].sort((x, y) => k.pagado[y] - k.pagado[x]).slice(0, 5), H = 40 + 27 * (filas.length + 2), f = dinero(g);
  b.animate([{ transform: 'none' }, { transform: 'translateY(2px)' }, { transform: 'none' }], { duration: 115, iterations: 7 });
  const m = pon(`<div class="mv-papel" aria-hidden="true" style="left:${r.left + 28}px;width:${r.width - 56}px;top:${r.top - H + 6}px;height:${H}px"><div><p><b>${esc(g.nombre)}</b></p>${filas.map((id) => `<p><span>${esc(D.A.miembro(g, id).nombre)}</span><span>${f(k.pagado[id])}</span></p>`).join('')}<p><b>${txt('Total')}</b><b>${f(k.total)}</b></p></div></div>`);
  b.classList.add('mv-ranura');
  const N = 7;
  for (let i = 0; i < N; i++) await an(m.firstElementChild, [{ transform: `translateY(${H * (1 - i / N)}px)` }, { transform: `translateY(${H * (1 - (i + 1) / N)}px)` }], t('papel')).finished;
  await espera(280);
  b.classList.remove('mv-ranura');
  m.classList.add('fuera');
  luego(an(m, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-90px) scale(1.06)', opacity: 0 }], 360), () => m.remove());
}

// ---------- Nuevo gasto a pantalla completa: guardar, error, reparto y moneda ----------

const vivosAntes = () => new Set(grupo()?.gastos.map((x) => x.id));
const saldoDe = (g) => D.A.cuentas(g).saldo[g.yo] ?? 0;

/** El saldo rueda si está en su sitio. Con la lista bajada ya está puesto en la cabecera, con su tamaño (saldo-arriba.js): ahí no se toca. */
const enSuSitio = (s) => (s.closest('.scroll')?.scrollTop ?? 0) < 2;
function ruedaSaldo(s, era, es, ms, m, final = s.innerHTML) {
  if (!enSuSitio(s)) return Promise.resolve();
  s.innerHTML = partido(conSigno(era, m));
  return rueda(s, era, es, ms, (n) => partido(conSigno(n, m)), final).then(recolocaSaldo); // por si se ha bajado mientras rodaba
}
/** El saldo rueda y, donde va el total, dice un momento por qué ha cambiado (G2). */
async function saldoCuenta(era, motivo) {
  const g = grupo(), s = q('#v-grupo .saldo'), linea = q('#v-grupo .linea-yo') ?? s?.nextElementSibling;
  const es = g && saldoDe(g);
  if (!s || era === es) return;
  const m = D.A.monedaDe(g), d = es - era;
  ruedaSaldo(s, era, es, t('cifra') + 130, m);
  if (!linea) return;
  const hijos = [...linea.children];
  // El hueco se marca con una clase: Chrome olvida a veces una animación acabada y, al ir a quitarla, el total se quedaba invisible.
  hijos.forEach((h) => an(h, [{ opacity: 1 }, { opacity: 0 }], 120, { fill: 'none' }));
  linea.classList.add('mv-tapa');
  const c = pon(`<span class="mv-chip" style="--c:var(${d > 0 ? '--pos' : '--neg'})" role="status">${esc(conSigno(d, m))} ${motivo}</span>`, linea);
  await an(c, [{ opacity: 0, transform: 'translate(-50%, 10px)' }, { opacity: 1, transform: 'translate(-50%, 0)' }], 300, { easing: MUELLE, delay: 100 }).finished;
  await espera(t('chip'));
  const manda = qa('.mv-chip', linea).at(-1) === c; // si ha llegado otro cambio, la destapa el último
  funde(c);
  if (!manda) return;
  linea.classList.remove('mv-tapa');
  hijos.forEach((h) => an(h, [{ opacity: 0 }, { opacity: 1 }], 200, { fill: 'none' }));
}

/** Falta el importe (O5): la cifra se sacude y dice qué falta, en el sitio donde se arregla y no en un aviso aparte. */
function faltaImporte() {
  const c = q('#hoja .importe'), p = q('#f-reparto');
  if (!c || !p) return;
  const antes = p.innerHTML, texto = txt('Pon cuánto ha costado');
  c.classList.add('mv-falta');
  p.setAttribute('role', 'alert');
  p.textContent = texto;
  D.haptico(true);
  D.hoja.scrollTo({ top: 0, behavior: 'smooth' });
  c.animate([0, -9, 9, -7, 7, -3, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: t('no') * 1.4 });
  q('#f-importe-in')?.focus({ preventScroll: true });
  const vuelve = () => { c.classList.remove('mv-falta'); p.removeAttribute('role'); if (p.textContent === texto) p.innerHTML = antes; };
  q('#f-importe-in')?.addEventListener('input', vuelve, { once: true });
  setTimeout(vuelve, 1800);
}

/** «Guardar», arriba a la derecha, se vuelve check y viaja a la fila del gasto (O4, G1, G2). Primero se guarda; luego se mueve. */
function guarda(hace) {
  const f = D.F(), g = grupo(), b = tocado('guardar') ?? q('#hoja [data-a="guardar"]');
  if (!f || !g || !b) return hace();
  if (!aCentimos(f.importe) && !aCentimos(importeEscrito(q('#f-importe-in')?.value ?? ''))) return faltaImporte();
  const era = saldoDe(g), antes = vivosAntes(), editado = f.id, recoloca = sitios(LISTA, claveLista);
  const gt = gota(b, { clase: 'bien', lado: 40 });
  hace();
  if (D.app.classList.contains('hoja')) return gt.remove(); // no ha valido (cuadre, foto subiendo…): el aviso lo dice
  D.haptico(true);
  const x = editado ? grupo()?.gastos.find((y) => y.id === editado) : grupo()?.gastos.find((y) => !antes.has(y.id));
  entran(recoloca());
  if (x) saldoCuenta(era, txt('por «{x}»', { x: esc(x.concepto) }));
  const fila = x && q(`#lista .row[data-v="${CSS.escape(x.id)}"]`), ic = fila && q('.ic', fila);
  // La fila puede estar entrando desde arriba al repintar: se mide dónde va a quedarse.
  if (ic) { const sw = fila.closest('.sw'); sw?.classList.remove('por-ver'); ic.style.opacity = 0; }
  (async () => {
    const ok = pon(icono(I.hecho), gt);
    await gt.lista;
    await dibuja(ok, 200).finished;
    const r = ic?.isConnected && caja(ic);
    if (!r || !seVe(r)) { if (ic) ic.style.opacity = ''; return funde(gt); }
    await vuela(gt, r, t('viaje'), { escala: r.width / 40, arco: 24 }).finished;
    ic.style.opacity = '';
    funde(gt, 200);
    late(ic, 1.18, 320);
  })().catch(() => { gt.remove(); if (ic) ic.style.opacity = ''; });
}

/** «8,10 € por persona» rueda con cada cifra que se escribe (G2). */
let porPersona = null;
function ruedaPorPersona() {
  const p = q('#f-reparto'), f = D.F();
  if (!p || !f) return;
  const m = f.moneda ?? D.A.monedaDe(grupo()), final = p.innerHTML, c = centimos(p.textContent), era = porPersona;
  porPersona = c;
  if (c === null || era === null || era === c) return;
  const cifra = formato(c, m);
  if (!p.textContent.includes(cifra)) return;
  const texto = p.textContent;
  rueda(p, era, c, 240, (n) => esc(texto.replace(cifra, formato(n, m))), final);
}

const partesDe = () => new Map(qa('#hoja .reparto .imp[data-parte]').map((e) => [e.dataset.parte, centimos(e.textContent) ?? 0]));
/** Al quitar o poner a alguien, las cifras se recolocan y una barra fina enseña el reparto. Se va sola: la lista queda limpia. */
function recolocaPartes(antes, v) {
  const f = D.F(), ahora = partesDe(), total = [...ahora.values()].reduce((a, c) => a + c, 0), era = [...antes.values()].reduce((a, c) => a + c, 0);
  const m = f?.moneda ?? D.A.monedaDe(grupo());
  qa('#hoja .reparto .imp[data-parte]').forEach((e) => {
    const id = e.dataset.parte, a = antes.get(id) ?? 0, b = ahora.get(id) ?? 0, fila = e.closest('.row');
    if (a !== b && a && b) rueda(e, a, b, 320, (n) => esc(formato(n, m)));
    else if (a !== b) an(e, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 200, { fill: 'none' });
    if (id === v) { late(q('.chk', fila), 1.3, 280); q('.av', fila)?.animate([{ scale: 1 }, { scale: b ? 1.2 : 0.78 }, { scale: 1 }], { duration: 320, easing: OUT }); }
    if (!total) return;
    const i = pon('<i class="mv-parte" aria-hidden="true"></i>', fila);
    luego(an(i, [{ transform: `scaleX(${era ? a / era : 0})`, opacity: 1 }, { transform: `scaleX(${b / total})`, opacity: 1 }], 340), () => luego(an(i, [{ opacity: 1 }, { opacity: 0 }], 260, { delay: 900 }), () => i.remove()));
  });
}

/** Los importes a mano ya suman el total: la línea se pone verde y dibuja el check (O6). */
function cuadraYa() {
  const p = q('#f-cuadre');
  if (!p || p.classList.contains('neg') || p.textContent !== txt('Cuadra con el total')) return;
  p.innerHTML = `<span class="mv-chip fijo" style="--c:var(--pos)">${icono(I.hecho)}${esc(txt('Cuadra con el total'))}</span>`;
  dibuja(q('svg', p));
  late(p.firstElementChild, 1.06, 340);
  D.haptico(true);
}

// ---------- Casa: el fijo que se ha apuntado solo ----------

/** Un fijo que se ha apuntado desde la última visita se anuncia en su fila fina, una vez. */
function fijoSolo(g) {
  if (reduce.matches || D.V.pestana !== 'gastos') return;
  const solos = g.historial.filter((h) => h.auto && h.tipo === 'alta').sort((a, b) => (a.hora < b.hora ? 1 : -1)), ult = solos[0];
  if (!ult) return;
  const era = anunciado(g, 'fijo');
  if (era === ult.hora) return;
  if (!era && Date.now() - new Date(ult.hora).getTime() > 3 * 864e5) return anuncia(g, 'fijo', ult.hora); // ya no es noticia
  const regla = g.gastos.find((x) => x.id === ult.gasto)?.repite, n = regla && q(`#v-grupo .fino[data-v="${CSS.escape(regla)}"]`);
  if (!n) return;
  anuncia(g, 'fijo', ult.hora);
  const punto = q('i', n), s = q('.m', n), texto = s.innerHTML;
  punto.classList.add('mv-solo');
  punto.innerHTML = icono(GIRA);
  s.innerHTML = `<span class="acc">${esc(txt('Se ha apuntado solo'))}</span>`;
  q('svg', punto).animate([{ transform: 'none' }, { transform: 'rotate(360deg)' }], { duration: 850, delay: 350, easing: MUEVE });
  an(s, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 260, { delay: 250, fill: 'backwards' });
  const fila = q(`#lista .row[data-v="${CSS.escape(ult.gasto)}"] .ic`);
  setTimeout(() => {
    const d = fila?.isConnected && caja(fila);
    if (d && seVe(d)) { const v = copia(punto); v.classList.add('mv-solo'); luego(vuela(v, d, t('viaje'), { arco: -14 }), () => { funde(v, 180); late(fila, 1.2, 320); }); }
  }, 1150);
  setTimeout(async () => {
    if (!s.isConnected) return;
    const apaga = an(s, [{ opacity: 1 }, { opacity: 0 }], 160);
    await apaga.finished;
    s.innerHTML = texto; punto.innerHTML = ''; punto.classList.remove('mv-solo');
    apaga.cancel(); // si no, al acabar la de vuelta mandaba esta otra vez y la fila se quedaba sin su texto (23/12/2026)
    an(s, [{ opacity: 0 }, { opacity: 1 }], 200, { fill: 'none' });
  }, 2900);
}

// ---------- Ajustes: la sugerencia cae en el cajón ----------

/** Lo escrito se encoge y vuela al cajón, que da un salto al recibirlo (S1, G2). */
export async function alCajon(texto, cajon) {
  if (reduce.matches || !texto || !cajon) return;
  const c = copia(texto);
  c.value = texto.value; // un campo se copia sin lo que se ha escrito en él
  c.style.whiteSpace = 'pre-wrap';
  texto.style.visibility = 'hidden';
  await vuela(c, cajon, t('viaje'), { escala: 0.06, arco: 26 }).finished;
  c.remove();
  D.haptico(true);
  late(cajon, 1.18, 320);
  await espera(300);
}

// ---------- El ticket que se lee (SPEC 3.49) ----------

// Las animaciones se cargan al leer el primer ticket, con la misma versión que este módulo.
const version = new URL(import.meta.url).search;
let pideLecturas = null;
const cargaLecturas = () => (pideLecturas ??= import(`./lecturas/lecturas.js${version}`).catch((e) => ((pideLecturas = null), Promise.reject(e))));
/** ¿Está la foto a la vista y se sabe dónde está cada línea? Una vez por foto. */
const seLee = (f) => !reduce.matches && !!f?.tk?.renglones?.length && !f.tk.barrido && !!f.ticketUrl;
/** La que toca en el sorteo. No se gasta hasta que se enseña. */
const leeToca = (L) => saca(L.CUALES, D.A.ajuste('lecturas'));

/** Deja preparada la próxima animación, sin prisa, en cuanto están la foto y sus líneas. Se llama al llegar cualquiera de las dos. */
export async function preparaLectura() {
  const f = D?.F(), k = f?.tk;
  if (!seLee(f)) return;
  try {
    const L = await cargaLecturas();
    if (D.F() === f && f.tk === k && seLee(f)) await L.prepara(D.app, f.ticketUrl, k.renglones, leeToca(L).sale);
  } catch (e) { console.error(e); } // sin animación, la lista se abre igual
}
/** Al cerrar el gasto o cambiar la foto: lo preparado ya no sirve. */
export const olvidaLectura = () => void pideLecturas?.then((L) => L.suelta(), () => {});

// ---------- Hay algo por revisar: el aviso de Gastos ----------

let saltando = null; // el aviso que se está moviendo
/** El número del aviso «en revisión» salta cuando sube (G2), también si subió con la app cerrada. */
function saltaRevision(g) {
  const ahora = g.gastos.filter((x) => x.revision && !x.eliminado && !x.saldada).length;
  const era = anunciado(g, 'revision') ?? 0;
  if (ahora <= era) return void (ahora < era && anuncia(g, 'revision', ahora));
  const b = D.V.pestana === 'gastos' && q('#v-grupo .banner'), s = b && q('.g', b);
  if (reduce.matches || !s || b === saltando || !seVe(caja(b))) return;
  saltando = b;
  const texto = s.innerHTML, n = String(ahora);
  if (era) s.innerHTML = cuantos(era, 'gasto en revisión', 'gastos en revisión');
  else s.style.opacity = 0;
  setTimeout(() => {
    if (!s.isConnected) return; // se ha repintado: salta en el aviso nuevo
    anuncia(g, 'revision', ahora);
    s.style.opacity = '';
    s.innerHTML = `<span class="mv-numero">${n}</span>${texto.slice(n.length)}`;
    luego(an(s.firstElementChild, [{ transform: 'translateY(12px) scale(.6)', opacity: 0 }, { transform: 'translateY(-5px) scale(1.25)', opacity: 1 }, { transform: 'none' }], 480, { fill: 'none' }), () => (s.innerHTML = texto));
    an(b, [{ boxShadow: '0 0 0 0 color-mix(in srgb, var(--neg) 55%, transparent)' }, { boxShadow: '0 0 0 12px transparent' }], 900, { fill: 'none' });
  }, 700);
}

// ---------- La rueda de la ruleta ----------

let giroDesde = -Infinity;
/**
 * La rueda que hay junto a «Gastos» da dos vueltas al entrar en el Triki y se queda quieta (Luis, 26/12/2026): ni cada cierto tiempo,
 * ni al volver, ni al cambiar de pestaña. Si llegan datos mientras gira y la pantalla se repinta, sigue por donde iba.
 */
export function giraRueda(raiz, entra) {
  if (entra) giroDesde = performance.now();
  const r = q('.rueda', raiz), ms = t('ruleta'), delay = t('ruleta-espera'), va = performance.now() - giroDesde;
  if (!r || reduce.matches || va >= delay + ms) return;
  an(r, [{ transform: 'rotate(0deg)' }, { transform: 'rotate(720deg)' }], ms, { delay, easing: 'cubic-bezier(.2,.7,.1,1)', fill: 'none' }).currentTime = va;
}

// ---------- Enganche ----------

/** Tras cada repintado: qué gastos se están viendo y qué nubes quedan. */
export function trasPintar() {
  const g = D && grupo();
  if (!g) return;
  vistos.set(g.id, new Set(g.gastos.map((x) => x.id)));
  if (nubes.size) pintaNubes();
  fijoSolo(g);
  saltaRevision(g);
}

export function enciende(dep) {
  D = dep;
  const { acciones: X, V } = D;
  /** Cambia una acción por otra que recibe la original. Si lo nuevo falla antes de llamarla, se hace la de siempre. */
  const envuelve = (nombre, con) => {
    const era = X[nombre];
    if (!era) return;
    X[nombre] = (v) => {
      if (reduce.matches) return era(v);
      let hecho = false, r;
      const hace = () => { if (!hecho) { hecho = true; r = era(v); } return r; };
      try { con(v, hace); } catch (e) { console.error(e); hace(); }
      return r;
    };
  };
  document.addEventListener('click', (ev) => {
    if (tapa && performance.now() < tapa.hasta && Math.hypot(ev.clientX - tapa.x, ev.clientY - tapa.y) < 40) { ev.stopImmediatePropagation(); ev.preventDefault(); tapa = null; return; }
    tapa = null;
    const e = ev.target.closest?.('[data-a]');
    if (e) ultimo = { a: e.dataset.a, e, t: performance.now() };
  }, true);

  envuelve('entrar-correo', (_, hace) => { const b = tocado('entrar-correo') ?? q('[data-a="entrar-correo"]'); q('.mv-fallo')?.remove(); hace(); if (b?.isConnected && D.ocupado() && !cuenta) { document.activeElement?.blur(); cuentaEspera(b); } });
  const soy = X.soy; // sin `envuelve`: el aviso de «Ya está dentro» sale también con movimiento reducido
  X.soy = (v) => (yaEsta(v) ? undefined : soy(v));

  // La lista de Inicio (SPEC 3.45): al filtrar, lo que no toca se va y el resto se recoloca; lo que se archiva entra en su píldora
  envuelve('ini-filtro', (_, hace) => {
    const era = q('#v-inicio .ini-pil')?.offsetWidth;
    mueveTarjetas(hace, true);
    const b = q('#v-inicio .ini-pil');
    if (!b || !era || era === b.offsetWidth) return;
    an(b, [{ width: `${era}px` }, { width: `${b.offsetWidth}px` }], 200, { fill: 'none' });
    an(q('span', b), [{ opacity: 0 }, { opacity: 1 }], 200, { fill: 'none' });
  });
  envuelve('archivar', (_, hace) => {
    const era = enPildora();
    hace();
    cuentaPildora(era, t('viaje')); // al volver a Inicio, cuando la pantalla ya ha entrado
  });
  // Al cajón (D3, D4)
  envuelve('archivar-inicio', (v, hace) => {
    if (q('#v-inicio #ini-lista')) return mueveTarjetas(hace);
    const sel = `[data-a="abrir"][data-v="${CSS.escape(v)}"]`, f = q(sel), clave = (e) => q('[data-a="abrir"]', e)?.dataset.v ?? e.className + e.textContent.slice(0, 9);
    if (!f) return hace();
    const recoloca = sitios('#inicio-cuerpo .tarjeta', clave), c = copia(f), de = caja(f);
    hace();
    recoloca({ menos: v });
    const n = q(sel)?.closest('.tarjeta'), a = n && caja(n);
    if (!a || !seVe(a)) return void funde(c);
    n.style.opacity = 0;
    luego(an(c, [{ transform: 'none' }, { transform: `translate(${(a.left - de.left) / 2}px,${(a.top - de.top) * 0.45}px) scale(.88)`, offset: 0.45 }, { transform: `translate(${a.left - de.left}px,${a.top - de.top}px)` }], t('viaje'), { easing: MUEVE }), () => { n.style.opacity = ''; funde(c, 140); });
  });

  // El botón es la chincheta (A1)
  envuelve('mi-mapa', (_, hace) => {
    const b = tocado('mi-mapa');
    if (!b) return hace();
    const g = gota(b, { clase: 'acento', lado: 46 });
    b.style.visibility = 'hidden';
    if (b.closest('#hoja')) X.cerrar(); // desde los tres puntos: ese panel baja y el del mapa sube, como desde Saldos
    an(pon(icono(I.lugar), g), [{ opacity: 0, transform: 'scale(.5)' }, { opacity: 1, transform: 'none' }], 160, { delay: 180 });
    g.lista.then(async () => {
      hace();
      setTimeout(() => (b.style.visibility = ''), t('caida'));
      for (let i = 0; i < 40 && !q('#vj-mapa .vj-punto'); i++) await espera(25); // el mapa se dibuja al cargar los países
      const p = q('#vj-mapa .vj-punto'), h = D.hoja;
      if (!p) return funde(g);
      const m = new DOMMatrix(getComputedStyle(h).transform), r = caja(p), d = { left: r.left, top: r.top - m.f, width: r.width, height: r.height }; // dónde estará con el panel arriba
      luego(vuela(g, d, t('caida'), { escala: 0.5, arco: 70 }), () => { onda(d.left + d.width / 2, d.top + d.height / 2, 2); funde(g); });
    });
  });

  // Deshacer con reloj (D4, D5)
  envuelve('eliminar-si', (v, hace) => {
    const f = q(`#lista .row[data-v="${CSS.escape(v)}"]`), c = f && seVe(caja(f)) ? copia(f) : null, recoloca = sitios(LISTA, claveLista);
    hace();
    recoloca();
    if (c) luego(an(c, [{ transform: 'none', opacity: 1 }, { transform: 'translateX(-104%)', opacity: 0 }], 200), () => c.remove());
  });
  envuelve('deshacer', (_, hace) => {
    if (q('#v-inicio.on #ini-lista')) return mueveTarjetas(hace);
    const recoloca = sitios(LISTA, claveLista);
    hace();
    if (q('#v-grupo.on #lista')) recoloca().forEach((e) => an(e, [{ opacity: 0, transform: 'translateY(-13px) scale(.97)' }, { opacity: 1, transform: 'none' }], 250, { fill: 'none' }));
  });

  // Guardado sin conexión (O6)
  envuelve('guardar', (_, hace) => {
    const g = D.A.grupo(V.gid), antes = new Set(g?.gastos.map((x) => x.id));
    guarda(hace);
    const nuevo = g && D.A.grupo(g.id)?.gastos.find((x) => !antes.has(x.id));
    if (!nuevo) return;
    // Con buena conexión sube antes de un segundo y no se enseña nada.
    setTimeout(() => {
      if (!D.pendiente(D.A.grupo(g.id) ?? g)) return;
      nubes.set(nuevo.id, { gid: g.id, vista: false });
      pintaNubes();
      relojNube ||= setInterval(pintaNubes, 700);
    }, 900);
  });

  // Mantener para saldar y cada pago empuja (S3, S4)
  document.addEventListener('pointerdown', mantiene);
  document.addEventListener('pointermove', (ev) => { if (mano && ev.pointerId === mano.id && Math.hypot(ev.clientX - mano.x, ev.clientY - mano.y) > 14) sueltaMano(); });
  for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, (ev) => { if (mano && ev.pointerId === mano.id) sueltaMano(); if (tapa?.id === ev.pointerId && tapa.hasta === Infinity) tapa.hasta = performance.now() + 400; }); // una vez: el ratón repite número y se comería el clic siguiente
  // Al soltar, los iconos del gesto se van en cuanto la fila vuelve: la lista queda exactamente como estaba.
  for (const e of ['pointerup', 'pointercancel']) document.addEventListener(e, () => q('.mv-icono') && setTimeout(() => qa('.mv-icono').forEach((i) => i.remove()), 260));
  document.addEventListener('contextmenu', (ev) => ev.target.closest?.('.mv-mantener') && ev.preventDefault()); // la pulsación larga de Android
  envuelve('pagar-si', pagado);

  // Gráficas
  X['categoria-ver'] = X.categoria;
  envuelve('categoria', (v, hace) => { if (!tocado('categoria')?.closest('.leyenda') || !giraRosco(v)) hace(); });

  // Pestañas: parada a parada y el punto te lleva (A1)
  const avisadas = new Set();
  envuelve('pestana', (v, hace) => {
    const b = q(`#v-grupo nav [data-a="pestana"][data-v="${v}"], #v-grupo .nav [data-a="pestana"][data-v="${v}"]`), s = b && q('svg', b), r = s && caja(s), g = grupo(), cambia = V.pestana !== v;
    hace();
    if (!cambia) return;
    if (v === 'graficas') return recorre();
    if (v !== 'actividad' || !r || !g) return;
    const cs = qa('#v-grupo .revision'), nuevas = g.gastos.filter((x) => x.revision && !x.eliminado && !avisadas.has(x.id + x.modificado));
    nuevas.forEach((x) => avisadas.add(x.id + x.modificado));
    if (!nuevas.length) return;
    setTimeout(() => cs.filter((c) => c.isConnected && seVe(caja(c))).forEach((c, i) => {
      const d = caja(c), p = pon(`<i class="mv-punto" style="left:${r.right - 3}px;top:${r.top - 4}px"></i>`);
      luego(vuela(p, { left: d.left + 14, width: 9, top: d.top - 5, height: 9 }, t('caida'), { arco: 20, delay: i * 90 }), () => { funde(p, 200); c.classList.add('mv-marca'); setTimeout(() => c.classList.remove('mv-marca'), 500); });
    }), t('entra'));
  });

  /** Una edición ya decidida: la tarjeta de verdad se va y su copia enseña qué ha pasado. Nada si la tiene que revisar otra persona. */
  const decidida = (que, hace) => {
    const b = tocado(que), f = b?.closest('.revision');
    if (!f || !grupo()) return void hace();
    const alto = caja(f).height, c = copia(f), clave = (e) => e.dataset.mv ?? e.className + e.textContent.slice(0, 24), recoloca = sitios('#v-grupo .revision, #v-grupo [data-mv^="historial"]', clave);
    hace();
    if (f.isConnected) return void c.remove();
    const cierra = () => luego(an(c, [{ clipPath: 'inset(0 0 0 0 round 20px)', opacity: 1 }, { clipPath: `inset(0 0 ${alto}px 0 round 20px)`, opacity: 0 }], 260), () => c.remove());
    return { c, b: q(`[data-a="${que}"]`, c), titulo: q('.t > span:last-child', c), cambios: qa('.cambio-propuesto .fila b', c), recoloca, cierra };
  };
  // Rebobinar (G2, D4): las cifras vuelven a lo de antes.
  envuelve('como-estaba', (_, hace) => {
    const e = decidida('como-estaba', hace), g = grupo();
    if (!e) return;
    const dura = t('rebobina'), giro = gota(e.b, { clase: 'suave', lado: 44 });
    e.recoloca({ retraso: dura + 120 });
    e.b.style.visibility = 'hidden';
    an(pon(icono(VUELTA), giro), [{ opacity: 0, transform: 'none' }, { opacity: 1, transform: 'rotate(-180deg)', offset: 0.3 }, { opacity: 1, transform: 'rotate(-720deg)' }], dura, { easing: MUEVE });
    e.cambios.forEach((x, i) => {
      const antes = centimos(q('.antes', x.parentElement).textContent), ahora = centimos(x.textContent);
      if (antes === null || ahora === null) return;
      rueda(x, ahora, antes, dura * 0.62, dinero(g), dinero(g)(antes));
      if (ahora === centimos(e.titulo.textContent) && !i) rueda(e.titulo, ahora, antes, dura * 0.62, dinero(g), dinero(g)(antes));
    });
    setTimeout(() => { funde(giro, 120); e.cierra(); }, dura);
  });
  // Aprobar (O4, O6): lo de antes se tacha y lo nuevo se queda, en verde.
  envuelve('aprobar', (_, hace) => {
    const e = decidida('aprobar', hace);
    if (!e) return;
    const dura = t('tacha'), giro = gota(e.b, { clase: 'bien', lado: 44 }), ok = pon(icono(I.hecho), giro);
    e.recoloca({ retraso: dura });
    e.b.style.visibility = 'hidden';
    an(q('[data-a="como-estaba"]', e.c), [{ opacity: 1 }, { opacity: 0 }], 160);
    an(ok, [{ opacity: 0 }, { opacity: 1 }], 60, { delay: 200 });
    setTimeout(() => { dibuja(ok, 260); D.haptico(true); }, 200);
    const verde = (x, delay) => {
      if (x.getClientRects().length === 1) x.style.display = 'inline-block'; // para que crezca; si ocupa varias líneas, solo cambia de color
      an(x, [{ color: 'var(--tx)', scale: 1 }, { color: 'var(--pos)', scale: 1.14, offset: 0.5 }, { color: 'var(--pos)', scale: 1 }], 420, { delay });
    };
    e.cambios.forEach((x, i) => {
      const antes = q('.antes', x.parentElement), delay = 240 + i * 110;
      antes.classList.add('mv-tachado');
      an(antes, [{ backgroundSize: '0 1.5px' }, { backgroundSize: '100% 1.5px' }], 260, { delay, easing: MUEVE });
      an(antes, [{ opacity: 1 }, { opacity: 0.55 }], 260, { delay: delay + 100 });
      verde(x, delay + 180);
      if (!i && centimos(x.textContent) !== null && centimos(x.textContent) === centimos(e.titulo.textContent)) verde(e.titulo, delay + 380);
    });
    setTimeout(() => { funde(giro, 120); e.cierra(); }, dura);
  });

  // Invitar (A2, A5)
  envuelve('invita-qr', (_, hace) => { hace(); formaQR(); });
  // «Otra frase», al invitar y al recordar por WhatsApp: la que había sale volando y entra la siguiente.
  for (const otra of ['otra-invita', 'rec-otra']) envuelve(otra, (_, hace) => {
    const m = q('#hoja .mensaje'), c = m && copia(m);
    hace();
    if (!c) return;
    luego(an(c, [{ transform: 'none', opacity: 1 }, { transform: 'translate(-60%,-14px) rotate(-7deg)', opacity: 1, offset: 0.55 }, { transform: 'translate(-110%,10px) rotate(-12deg)', opacity: 0 }], t('carta'), { easing: 'ease-in' }), () => c.remove());
    q('#hoja .mensaje')?.animate([{ transform: 'scale(.93) translateY(10px)', opacity: 0.3 }, { transform: 'none', opacity: 1 }], { duration: 380, delay: 90, easing: MUELLE, fill: 'backwards' });
  });

  envuelve('explica', (_, hace) => { hace(); monedas(); });

  // El ticket se lee (O1): la primera vez que se abre el reparto por líneas de una foto, con la animación que toque.
  envuelve('tk-abre', (_, hace) => {
    const f = D.F(), k = f?.tk;
    if (!seLee(f) || f.participantes.length < 2) return hace();
    k.barrido = true; // una vez por foto
    document.activeElement?.blur?.();
    const vale = () => D.F() === f && f.tk === k, abre = () => { if (vale() && q('#f-lineas')) hace(); };
    cargaLecturas().then((L) => {
      const { sale, bolsa } = leeToca(L);
      D.A.ponAjuste('lecturas', bolsa);
      return L.lectura({ raiz: D.app, url: f.ticketUrl, lineas: k.renglones, cual: sale, abre, vale });
    }).catch((e) => { console.error(e); abre(); });
  });

  // Amanece (A1). Donde no hay View Transitions, cambia de golpe como antes.
  envuelve('tema', (_, hace) => {
    const b = tocado('tema');
    if (!document.startViewTransition || !b) return hace();
    const r = caja(b), x = r.left + r.width / 2, y = r.top + r.height / 2, R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y)), raiz = document.documentElement;
    raiz.classList.add('mv-tema');
    const v = document.startViewTransition(() => hace());
    v.ready.then(() => raiz.animate({ clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: t('amanece'), easing: MUEVE, pseudoElement: '::view-transition-new(root)' }), () => {});
    luego({ finished: v.finished }, () => raiz.classList.remove('mv-tema'));
  });

  // Se nota (R1)
  envuelve('aj-vibra', (v, hace) => {
    hace();
    const f = q(`[data-a="aj-vibra"][data-v="${v}"]`)?.closest('.row');
    if (!f || v !== 'si') return;
    setTimeout(() => D.haptico(true), 200);
    f.animate([0, -3, 3, -3, 3, -2, 2, 0].map((x) => ({ transform: `translateX(${x}px)` })), { duration: 260, delay: 200, easing: 'linear' });
  });

  // Sale el ticket (G1)
  envuelve('informe', (_, hace) => {
    const b = tocado('informe'), g = grupo(), donde = V.pestana;
    if (!b || !g) return hace();
    if (imprime) return;
    imprime = true;
    ticket(b, g).catch(() => {}).then(() => { imprime = false; if (grupo()?.id === g.id && V.pestana === donde && !D.app.classList.contains('hoja')) hace(); }); // si ya mira otra cosa, no se le abre encima
  });

  // ---------- Nuevo gasto a pantalla completa ----------
  // Van en window: así corren después de que app.js haya apuntado lo escrito.
  window.addEventListener('input', (ev) => {
    if (!D.F() || reduce.matches) return;
    if (ev.target.id === 'f-importe-in') ruedaPorPersona();
    if (ev.target.dataset?.fijo) cuadraYa();
  });
  /** El panel sale del sitio que se ha tocado, sin su subida de siempre. */
  const sinSubida = (hace) => { D.hoja.style.transition = 'none'; hace(); D.hoja.getBoundingClientRect(); requestAnimationFrame(() => (D.hoja.style.transition = '')); return caja(D.hoja); };
  // El + se abre en la hoja (A1)
  envuelve('nuevo', (_, hace) => {
    porPersona = 0;
    const b = tocado('nuevo'), r = b && caja(b);
    if (!r) return hace();
    const h = sinSubida(hace), p = `${r.left + r.width / 2 - h.left}px ${r.top + r.height / 2 - h.top}px`;
    an(D.hoja, [{ clipPath: `circle(${r.width / 2}px at ${p})` }, { clipPath: `circle(${Math.hypot(h.width, h.height)}px at ${p})` }], t('abre'), { easing: 'cubic-bezier(.4,0,.2,1)', fill: 'none' });
    const g = pon(`<div class="mv-gota" aria-hidden="true" style="left:${r.left}px;top:${r.top}px;width:${r.width}px;height:${r.height}px">${icono(I.mas)}</div>`);
    luego(an(g, [{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'rotate(90deg) scale(1.6)' }], 240), () => g.remove());
  });
  // Quién paga: la marca salta de una cara a la otra (G4)
  envuelve('fpaga', (v, hace) => {
    const de = q('#hoja [data-a="fpaga"][aria-pressed="true"]'), ok = de && q('.cara-av i', de), c = ok && de.dataset.v !== v ? copia(ok) : null;
    c?.classList.add('mv-cara');
    hace();
    const a = q('#hoja [data-a="fpaga"][aria-pressed="true"]'), n = a && q('.cara-av i', a), era = de && q(`#hoja [data-a="fpaga"][data-v="${CSS.escape(de.dataset.v)}"] .av`);
    if (!c || !n) return c?.remove();
    n.style.visibility = 'hidden';
    if (era) an(era, [{ opacity: 1 }, { opacity: getComputedStyle(era).opacity }], 260, { fill: 'none' });
    late(q('.av', a), 1.14, 380);
    luego(vuela(c, n, 320, { arco: 26 }), () => { n.style.visibility = ''; c.remove(); late(n, 1.3, 220); });
  });
  // Quitar o poner a alguien (R1, G2)
  envuelve('fparte', (v, hace) => { const antes = partesDe(); hace(); recolocaPartes(antes, v); });
  // La moneda da la vuelta (A2)
  envuelve('fmoneda-es', (_, hace) => {
    const antes = q('#hoja .chip-mon')?.innerHTML;
    hace();
    const c = q('#hoja .chip-mon'), ahora = c?.innerHTML;
    if (!c || !antes || antes === ahora) return;
    c.innerHTML = antes;
    luego(an(c, [{ transform: 'none' }, { transform: 'rotateY(90deg)' }], 150, { fill: 'none' }), () => { c.innerHTML = ahora; an(c, [{ transform: 'rotateY(-90deg)' }, { transform: 'rotateY(14deg)' }, { transform: 'none' }], 300, { fill: 'none' }); });
    const l = q('#f-cambio');
    if (l) an(l, [{ opacity: 0, transform: 'translateY(-10px)' }, { opacity: 1, transform: 'none' }], 280, { delay: 150, fill: 'backwards' });
  });
  // La fila crece hasta ser su detalle (A1)
  envuelve('detalle', (_, hace) => {
    const f = tocado('detalle'), r = f && caja(f);
    if (!r || D.app.classList.contains('hoja')) return hace();
    const h = sinSubida(hace), p = (x, radio) => ({ left: `${x.left}px`, top: `${x.top}px`, width: `${x.width}px`, height: `${x.height}px`, borderRadius: radio });
    const c = pon('<div class="mv-crece" aria-hidden="true"></div>', D.app);
    an(D.hoja, [{ opacity: 0 }, { opacity: 0, offset: 0.5 }, { opacity: 1 }], 440, { fill: 'none' });
    an(c, [p(r, '12px'), p(h, '28px 28px 0 0')], 380, { easing: CAJON });
    luego(an(c, [{ opacity: 1 }, { opacity: 1, offset: 0.65 }, { opacity: 0 }], 480), () => c.remove());
  });
  // Viaje, plan o casa: cada dibujo responde a su manera
  envuelve('ng-tipo', (v, hace) => {
    hace();
    const ic = q(`#hoja [data-a="ng-tipo"][data-v="${v}"] svg`), k = { viaje: [{ transform: 'translateX(-12px) rotate(-14deg)' }, { transform: 'translateX(4px) rotate(6deg)' }, { transform: 'none' }], plan: [{ transform: 'rotate(0)' }, { transform: 'rotate(-18deg)' }, { transform: 'rotate(12deg)' }, { transform: 'none' }], casa: [{ transform: 'translateY(-10px) scale(1.1,.9)' }, { transform: 'translateY(0) scale(1.15,.82)' }, { transform: 'none' }] }[v];
    if (ic && k) ic.animate(k, { duration: 460, easing: OUT });
    for (const e of [q('#modo-frase'), q('#ng-extra')]) if (e) an(e, [{ opacity: 0, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], 260, { fill: 'none' });
    late(q('#ng-cara'), 1.08, 320);
  });
}
