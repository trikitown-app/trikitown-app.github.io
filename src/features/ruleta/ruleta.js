// La ruleta (24/12/2026): se entra por la rueda que hay junto a «Gastos». Dos modos: «Pagar» (quien salga adelanta y se reparte)
// y «Invitar» (lo paga todo quien salga), que va por eliminación: cada tirada libra a alguien y sube la probabilidad de los demás.
// Tocar la ruleta es jugar; «Probar» enseña quién habría salido y no deja rastro; «Tirar» queda en Actividad. Nadie recibe un aviso si no se pulsa el botón.
import * as A from '../../lib/almacen.js?v=0.9.47';
import { ESTILOS, estiloValido, pesos, porcentajes, sortea, ordenDeSalvados, rondas } from '../../domain/ruleta.js?v=0.9.47';
import { avatar, esc, icono, I } from '../../ui/html.js?v=0.9.47';
import { FORMAS } from './formas.js?v=0.9.47';
import { mini } from './minis.js?v=0.9.47';
import { txt, txtN, enIngles } from '../../lib/idioma.js?v=0.9.47';

const NOMBRES = { feria: txt('De feria'), cuenta: txt('La cuenta caliente'), botella: txt('La botella'), foco: txt('El foco'), tragaperras: txt('La tragaperras') };
const FRASES = {
  paga: [txt('Lo ha dicho la ruleta. No hay VAR.'), txt('Saca la tarjeta con dignidad.'), txt('El resto ya puede pedir postre.'), txt('La suerte es así de generosa.')],
  invita: [txt('Un aplauso para quien invita.'), txt('Ahora sí: pedid postre.'), txt('Generosidad obligatoria, pero generosidad.'), txt('Hoy se bebe a tu salud.')],
};
/** En corto, para la lista de «Estilo». */
const CORTOS = { feria: txt('Feria'), cuenta: txt('Tique'), botella: txt('Botella'), foco: txt('Foco'), tragaperras: txt('Tragaperras') };
const DADO = 'M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1zM8.5 8.5h.01M15.5 8.5h.01M12 12h.01M8.5 15.5h.01M15.5 15.5h.01';
const BALANZA = 'M12 4v16M7.5 20h9M5 7h14M5 7l-3 6a3 3 0 006 0zM19 7l-3 6a3 3 0 006 0z';
const CONFETI = ['#8C9EFF', '#F2F1EC', '#5B6FE6', '#5FD4A8', '#FF6E6E'];

const estilo = () => estiloValido(A.ajuste('ruleta'));
export const nombreRuleta = () => NOMBRES[estilo()];

/** Ajustes › Ruleta: cuál sale al abrirla. */
export function hojaRuletas() {
  return `<div class="grab"></div><h1>${txt('Ruleta')}</h1><p class="mut peq">${txt('Cuál sale en tu móvil al sortear quién paga.')}</p>
    <div class="card" role="listbox" aria-label="${txt('Ruleta')}">${ESTILOS.map((e) => `<button class="row aj" role="option" aria-selected="${e === estilo()}" data-a="aj-ruleta-es" data-v="${e}"><span class="g">${NOMBRES[e]}</span>${e === estilo() ? icono(I.hecho) : ''}</button>`).join('')}</div>`;
}

/**
 * Las acciones de la ruleta. `al`: lo que le presta app.js (el panel, el grupo abierto, vibrar, avisar y apuntar un gasto).
 * @param {{ hoja: HTMLElement, muestraHoja: (html: string) => void, cierraHoja: () => void, haptico: (fuerte?: boolean) => void, aviso: (t: string) => void,
 *   grupo: () => any, quieto: () => boolean, abierta: () => boolean, apunta: (quien: string, invita: boolean) => void }} al
 */
export function creaRuleta(al) {
  const { hoja, haptico } = al;
  const $ = (s) => hoja.querySelector(s);
  const $$ = (s) => [...hoja.querySelectorAll(s)];

  let gid = null; // de qué grupo son las elecciones de abajo
  let fuera = new Set(); // quienes no juegan
  let invita = false;
  let memoria = false;
  let bandeja = false; // la lista de estilos, abierta en el sitio de los botones
  let pieza = null; // la ruleta dibujada
  let girando = false;
  let deVerdad = false;
  let prisa = false; // «Saltar»: lo que queda de animación, de golpe
  let turno = 0; // cambia al empezar otra tirada o al irse: la animación anterior se corta
  let ajuste = 0; // lo mismo, para el reajuste de la probabilidad
  let vistos = []; // los pesos que se están enseñando
  let tiradas = 0;
  let frase = 0;

  const gente = () => al.grupo().miembros.filter((m) => !fuera.has(m.id));
  const papeletas = (l) => pesos(l.map((m) => m.id), A.cuentas(al.grupo()).saldo, memoria);
  const viva = (t) => t === turno && al.abierta() && !!$('.ru');

  // ---------- Tiempo ----------

  /** Lleva un número de 0 a 1 durante `ms`. Se rompe si se cierra el panel o empieza otra tirada. */
  function anda(ms, f) {
    const t = turno;
    const t0 = performance.now();
    return new Promise((ok, corta) => {
      const paso = () => {
        if (!viva(t)) return corta(new Error('cortada'));
        const p = prisa ? 1 : Math.min(1, (performance.now() - t0) / ms);
        f(p);
        if (p < 1) requestAnimationFrame(paso);
        else ok();
      };
      requestAnimationFrame(paso);
    });
  }
  const espera = (ms) => anda(ms, () => {});
  const cx = { anda, espera, tic: () => haptico(), juega: () => juega(), para: () => turno++, ocupada: () => girando, get invita() { return invita; } };

  // ---------- El panel ----------

  /** Cómo se reparte la suerte, en una línea que se toca para cambiarla. */
  const linea = () => `<button class="ru-linea" role="switch" aria-checked="${memoria}" aria-label="${txt('Con memoria')}. ${txt('Quien más debe tiene más papeletas')}" data-a="ru-memoria">${icono(BALANZA)}<span>${memoria ? txt('Quien más debe, más papeletas') : txt('Todos con la misma suerte')}</span><b>${txt('Cambiar')}</b></button>`;
  /** Los cinco estilos: la ruleta sigue a la vista y cambia al tocar. */
  const estilos = () => `<div class="ru-estilos" role="group" aria-label="${txt('Estilo')}"><header><b>${txt('Estilo')}</b><button data-a="ru-estilos">${txt('Hecho')}</button></header>
          <div>${ESTILOS.map((e) => `<button data-a="ru-estilo" data-v="${e}" aria-label="${NOMBRES[e]}" aria-pressed="${e === estilo()}">${mini(e, 54)}<span>${CORTOS[e]}</span></button>`).join('')}</div></div>`;

  function pinta() {
    const g = al.grupo();
    const l = gente();
    const lado = $('.ru-gente')?.scrollLeft ?? 0;
    ajuste++;
    turno++;
    vistos = papeletas(l);
    hoja.innerHTML = `<div class="grab"></div><div class="ru${invita ? ' invita' : ''}">
      <div class="gasto-barra"><button data-a="cerrar">${txt('Cerrar')}</button><div class="ru-modo" role="group" aria-label="${txt('Qué se sortea')}"><button data-a="ru-modo" data-v="paga" aria-pressed="${!invita}">${txt('Pagar')}</button><button data-a="ru-modo" data-v="invita" aria-pressed="${invita}">${enIngles() ? 'Treat' : 'Invitar'}</button></div><button class="ru-salta" data-a="ru-salta" hidden>${txt('Saltar')}</button></div>
      <div class="ru-centro">${invita ? '<div class="ru-rayos" aria-hidden="true"></div>' : ''}<div class="ru-lema" role="status">${invita ? txt('¿Quién se libra?') : ''}</div><div class="ru-esc" data-a="ru-juega"></div>
        <div class="ru-que">${invita ? txt('Cada tirada libra a alguien. Quien quede, lo paga todo.') : txt('Quien salga adelanta el pago y luego se reparte.')}</div>${invita ? '' : `<div class="ru-pista">${txt('Tócala para jugar: no cuenta')}</div>`}</div>
      <div class="ru-pie"><div class="ru-gente" role="group" aria-label="${txt('Quién juega')}">${g.miembros.map((m) => `<button data-a="ru-quien" data-v="${m.id}" aria-pressed="${!fuera.has(m.id)}">${avatar(m, 36)}<span>${esc(m.nombre)}</span><small data-pc="${m.id}"></small></button>`).join('')}</div>
        ${linea()}
        <div class="ru-tres"><button class="ru-h" data-a="ru-prueba">${icono(DADO)}<span>${txt('Probar')}</span></button><button class="ru-tirar" data-a="ru-verdad">${txt('Tirar')}</button><button class="ru-h" data-a="ru-estilos" aria-expanded="${bandeja}">${mini(estilo(), 30)}<span>${txt('Estilo')}</span></button></div>
        ${bandeja ? estilos() : ''}</div></div>`;
    $('.ru-gente').scrollLeft = lado;
    encaja();
    pieza = FORMAS[estilo()]($('.ru-esc'), l, vistos, cx);
    cifras(l, vistos);
    if (bandeja) for (const x of $('.ru-pie').children) x.inert = !x.matches('.ru-estilos');
  }

  /** La ruleta mide 348 px; si el hueco es menor (móvil pequeño, mucha gente), encoge entera. El margen de arriba es de la chincheta, que asoma por encima. */
  function encaja() {
    const c = $('.ru > .ru-centro');
    if (!c) return;
    c.classList.toggle('justo', c.clientHeight < 260);
    const textos = [...c.children].filter((x) => !x.matches('.ru-esc, .ru-rayos') && x.offsetHeight).reduce((a, x) => a + x.offsetHeight + 6, 0);
    const alto = c.clientHeight - parseFloat(getComputedStyle(c).paddingTop);
    const k = Math.max(0.36, Math.min(1, c.clientWidth / 348, (alto - textos - 8) / 348));
    $('.ru-esc').style.cssText = k < 1 ? `transform:scale(${k});margin:${-174 * (1 - k)}px` : '';
  }
  addEventListener('resize', () => al.abierta() && encaja());

  /** La probabilidad de cada persona, en pequeño bajo su cara. Quien no juega, una raya; quien se ha librado, dicho. */
  function cifras(l, w) {
    const pc = porcentajes(w);
    for (const e of $$('[data-pc]')) {
      const i = l.findIndex((m) => m.id === e.dataset.pc);
      e.textContent = i < 0 ? '—' : w[i] < 0.001 ? txt('libre') : `${pc[i]} %`;
    }
  }

  /** La probabilidad pasa de una a otra a la vista: los trozos se estiran y las cifras corren. */
  async function reajusta(a, ms = 1100) {
    const l = gente();
    const n = ++ajuste;
    const de = vistos;
    const sd = de.reduce((x, y) => x + y, 0);
    const sa = a.reduce((x, y) => x + y, 0);
    const parte = (i) => a[i] / sa - de[i] / sd;
    l.forEach((m, i) => {
      const e = $(`[data-pc="${m.id}"]`);
      e.classList.remove('sube', 'baja');
      void e.offsetWidth; // para que la animación vuelva a empezar
      if (Math.abs(parte(i)) > 0.005) e.classList.add(parte(i) > 0 ? 'sube' : 'baja');
    });
    const t0 = performance.now();
    return new Promise((ok) => {
      const paso = () => {
        if (n !== ajuste || !$('.ru') || !al.abierta()) return ok();
        const p = prisa || al.quieto() ? 1 : Math.min(1, (performance.now() - t0) / ms);
        const k = 1 - (1 - p) ** 3 * Math.cos(p * 7); // se pasa un poco y vuelve
        vistos = p === 1 ? a : de.map((x, i) => (a[i] === 0 && x === 0 ? 0 : Math.max(0.0001, x / sd + parte(i) * k)));
        cifras(l, vistos);
        pieza.reparte?.(vistos);
        if (p < 1) requestAnimationFrame(paso);
        else ok();
      };
      paso();
    });
  }

  // ---------- Tirar ----------

  function lema(texto, clase = '') {
    const e = $('.ru-lema');
    e.textContent = texto;
    e.className = `ru-lema ${clase}`;
    e.animate([{ transform: 'scale(.7)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: 0.6 }, { transform: 'none' }], { duration: 380, easing: 'ease-out' });
  }

  /** «Invitar»: se van librando de uno en uno, hasta que quedan dos y se la juegan. */
  async function eliminatoria(l, w, gana) {
    const todas = rondas(ordenDeSalvados(l.length, gana));
    const quedan = [...w];
    const salva = $('.ru-que');
    for (const ronda of todas.slice(0, -1)) {
      lema(txt('¿Quién se libra?'));
      await pieza.gira(ronda[0], { ms: 1500, vueltas: 2 });
      haptico(true);
      for (const i of ronda) {
        quedan[i] = 0;
        lema(ronda.length > 1 ? txtN(ronda.length, 'Se libra {n}', 'Se libran {n} de golpe') : txt('¡{nombre} se libra!', { nombre: l[i].nombre }), 'bien');
        pieza.libra(i);
        $(`[data-v="${l[i].id}"]`).classList.add('libre');
      }
      const siguen = quedan.filter((x) => x > 0).length;
      salva.textContent = txt('Quedan {n} y sube la probabilidad', { n: siguen });
      await reajusta([...quedan], 700);
      await espera(250);
    }
    // El final: dos personas, y a quien señale le toca.
    const otra = todas.at(-1)[0];
    const [a, b] = [gana, otra].sort((x, y) => x - y);
    pieza.duelo?.(a, b);
    $('.ru').classList.add('duelo');
    lema(txt('{a} o {b}', { a: l[a].nombre, b: l[b].nombre }), 'final');
    salva.textContent = txt('La final: a quien señale, invita');
    await espera(900);
    await pieza.gira(gana, { ms: 4600, vueltas: 5 });
    quedan[otra] = 0;
    haptico(true);
    await reajusta([...quedan], 450); // se queda con toda la rueda
    await espera(250);
  }

  /** Tocar la ruleta es solo jugar (Luis, 24/12/2026): gira, se para y ya está. Ni resultado ni nada guardado. Otro toque la lanza otra vez. */
  async function juega() {
    if (girando) return;
    turno++;
    prisa = false;
    const l = gente();
    await pieza.gira(Math.floor(Math.random() * l.length), al.quieto() ? { ms: 1 } : { ms: 3200, vueltas: 4 }).catch(() => {});
  }

  async function tira(verdad) {
    if (girando) return;
    const l = gente();
    const w = papeletas(l);
    const gana = sortea(w);
    const t = ++turno;
    girando = true;
    deVerdad = verdad;
    prisa = false;
    ajuste++; // si la probabilidad se estaba reajustando, se queda ya en su sitio
    vistos = w;
    cifras(l, w);
    pieza.reparte?.(w);
    $('.ru').classList.add('gira');
    $('.ru-salta').hidden = al.quieto();
    try {
      if (!al.quieto()) {
        if (invita) await eliminatoria(l, w, gana);
        else {
          await pieza.gira(gana);
          await espera(550);
        }
      }
    } catch {
      if (t === turno) girando = false; // se ha cerrado a medias: no cuenta
      return;
    }
    if (!viva(t)) return;
    girando = false;
    haptico(true);
    resultado(l[gana], l);
  }

  // ---------- Lo que ha salido ----------

  function resultado(m, l) {
    const g = al.grupo();
    if (deVerdad) {
      A.anotaRuleta(g.id, m.id, invita);
      tiradas++;
    }
    const yo = m.id === g.yo;
    const lista = FRASES[invita ? 'invita' : 'paga'];
    const dicho = !deVerdad ? txt('Era una prueba. Aquí no ha pasado nada.') : tiradas > 1 ? txt('Tirada {n}. Queda en Actividad.', { n: tiradas }) : lista[frase++ % lista.length];
    const toca = invita
      ? deVerdad ? (yo ? txt('invitas a todos') : txt('invita a todos')) : yo ? txt('habrías invitado') : txt('habría invitado')
      : deVerdad ? txt('te toca pagar') : txt('te habría tocado');
    const sello = deVerdad ? '' : `<div class="sello">${txt('DE PRUEBA')}</div>`;
    const resto = l.filter((x) => x.id !== m.id).slice(0, 7);
    const centro = invita
      ? `<div class="ru-rayos" aria-hidden="true"></div><div class="ru-gana"><div class="cara">${avatar(m, 64)}</div><h2 tabindex="-1">${esc(m.nombre)}</h2><div class="toca">${toca}</div><p>${dicho}</p>${sello}</div>
        <div class="ru-corro" aria-hidden="true">${resto.map((x, i) => `<span style="--i:${i}">${avatar(x, 36)}</span>`).join('')}</div>`
      : `<div class="ru-tk"><p>${esc(g.nombre)} · ${txt('la próxima ronda')}</p><hr>${avatar(m, 64)}<h2 tabindex="-1">${esc(m.nombre)}</h2><div class="toca">${toca}</div><hr><p>${dicho}</p>${sello}</div>`;
    const pie = deVerdad
      ? `<p class="ru-nota" role="status" hidden></p><button class="btn pri alto" data-a="ru-avisa" data-v="${m.id}">${invita ? txt('Contárselo al grupo') : yo ? txt('Avisar al grupo') : txt('Avisar a {nombre}', { nombre: esc(m.nombre) })}</button>
        <div class="ru-dos"><button class="btn alto" data-a="ru-verdad">${txt('Tirar otra vez')}</button><button class="btn alto" data-a="ru-gasto" data-v="${m.id}">${txt('Apuntar gasto')}</button></div>`
      : `<div class="ru-dos lanza"><button class="btn alto" data-a="ru-vuelve">${txt('Probar otra')}</button><button class="btn pri alto" data-a="ru-verdad">${txt('Tirar')}</button></div>`;
    const ru = $('.ru');
    ru.classList.remove('gira', 'duelo');
    for (const x of ru.children) x.inert = true;
    ru.insertAdjacentHTML('beforeend', `<div class="ru-res${invita ? ' fiesta' : ''}"><div class="gasto-barra"><button data-a="ru-vuelve">${txt('Volver')}</button></div><div class="ru-centro">${centro}</div><div class="ru-pie">${pie}</div></div>`);
    $('.ru-res h2').focus({ preventScroll: true });
    if (al.quieto()) return;
    $('.ru-res').animate([{ opacity: 0 }, { opacity: 1 }], 220);
    if (invita) {
      $('.ru-gana .cara').animate([{ transform: 'scale(0) rotate(-200deg)' }, { transform: 'scale(1.25) rotate(12deg)', offset: 0.6 }, { transform: 'none' }], { duration: 760, easing: 'cubic-bezier(.2,.8,.2,1)' });
      $('.ru-gana h2').animate([{ transform: 'scale(2.6)', opacity: 0 }, { transform: 'scale(.94)', opacity: 1, offset: 0.7 }, { transform: 'none' }], { duration: 480, delay: 260, easing: 'ease-in', fill: 'backwards' });
      if (deVerdad) for (const [x, cuando] of [[50, 200], [12, 650], [88, 900]]) confeti(x, cuando, 34);
    } else if (deVerdad) {
      $('.ru-tk').animate([{ transform: 'translateY(-420px) rotate(-9deg)' }, { transform: 'translateY(14px) rotate(2deg)', offset: 0.7 }, { transform: 'none' }], { duration: 620, easing: 'cubic-bezier(.2,.8,.2,1)' });
      confeti(50, 260, 40);
    }
  }

  /** Una ráfaga de papelitos desde `x` (en % del ancho). */
  function confeti(x, cuando, cuantos) {
    for (let i = 0; i < cuantos; i++) {
      const c = document.createElement('i');
      c.className = 'ru-conf';
      c.style.cssText = `left:${x}%;background:${CONFETI[i % CONFETI.length]}`;
      $('.ru-res').append(c);
      const dx = (Math.random() - 0.5) * 420;
      const dy = -120 - Math.random() * 240;
      const quita = () => c.remove();
      c.animate([
        { transform: 'none', opacity: 1 },
        { transform: `translate(${dx * 0.7}px,${dy}px) rotate(${dx}deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' },
        { transform: `translate(${dx}px,${dy + 620}px) rotate(${dx * 5}deg)`, opacity: 0 },
      ], { duration: 1700 + Math.random() * 900, delay: cuando, easing: 'cubic-bezier(.1,.8,.3,1)', fill: 'both' }).finished.then(quita, quita);
    }
  }

  /** Lo que se cuenta por WhatsApp si el aviso no puede llegar. */
  function mensaje(m) {
    const g = al.grupo();
    const vars = { grupo: g.nombre, nombre: m.nombre };
    if (invita) return m.id === g.yo ? txt('La ruleta de «{grupo}» ha hablado: hoy invito yo.', vars) : txt('La ruleta de «{grupo}» ha hablado: hoy invita {nombre}.', vars);
    return m.id === g.yo ? txt('La ruleta de «{grupo}» ha hablado: me toca pagar.', vars) : txt('La ruleta de «{grupo}» ha hablado: {nombre}, te toca pagar.', vars);
  }

  const acciones = {
    ruleta: () => {
      const g = al.grupo();
      if (gid !== g.id) {
        gid = g.id;
        fuera = new Set();
        invita = memoria = false;
      }
      turno++;
      girando = bandeja = false;
      tiradas = 0;
      fuera = new Set([...fuera].filter((id) => g.miembros.some((m) => m.id === id)));
      if (gente().length < 2) fuera.clear();
      al.muestraHoja('');
      pinta();
    },
    'ru-modo': (v) => {
      if (girando || invita === (v === 'invita')) return;
      invita = v === 'invita';
      tiradas = 0;
      haptico();
      pinta();
      if (!al.quieto()) $('.ru > .ru-centro').animate([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 280, easing: 'ease-out' });
    },
    'ru-quien': (v) => {
      if (girando) return;
      if (fuera.has(v)) fuera.delete(v);
      else if (gente().length > 2) fuera.add(v);
      else return al.aviso(txt('Hacen falta al menos dos'));
      pinta();
    },
    'ru-memoria': () => {
      if (girando) return;
      memoria = !memoria;
      $('.ru-linea').outerHTML = linea();
      $('.ru-linea').focus({ preventScroll: true });
      haptico();
      reajusta(papeletas(gente()));
    },
    'ru-estilos': () => {
      if (girando) return;
      bandeja = !bandeja;
      haptico();
      pinta();
      $(bandeja ? '.ru-estilos [aria-pressed="true"]' : '.ru-tres [data-a="ru-estilos"]').focus({ preventScroll: true });
      if (bandeja && !al.quieto()) $('.ru-estilos').animate([{ transform: 'translateY(50%)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 300, easing: 'cubic-bezier(.2,.8,.2,1)' });
    },
    // Al elegir, la ruleta cambia y da una vuelta para verla.
    'ru-estilo': (v) => {
      if (girando) return;
      A.ponAjuste('ruleta', v);
      haptico();
      pinta();
      $(`.ru-estilos [data-v="${v}"]`).focus({ preventScroll: true });
      if (!al.quieto()) juega();
    },
    'ru-juega': () => juega(),
    'ru-salta': () => (prisa = true),
    // Del resultado se vuelve a «Pagar / Invitar» sin tirar (Luis, 24/12/2026).
    'ru-vuelve': () => {
      pinta();
      $('.ru-modo [aria-pressed="true"]').focus({ preventScroll: true });
      if (!al.quieto()) $('.ru').animate([{ opacity: 0 }, { opacity: 1 }], 220);
    },
    // «Tirar otra vez» desde el resultado: se vuelve a dibujar la ruleta y, un instante después, gira.
    'ru-prueba': () => otra(false),
    'ru-verdad': () => otra(true),
    'ru-avisa': async (v) => {
      const boton = $('.ru-res [data-a="ru-avisa"]');
      const g = al.grupo();
      const m = A.miembro(g, v);
      if (!boton || boton.disabled) return;
      boton.disabled = true;
      boton.textContent = txt('Avisando…');
      const n = await A.avisaRuleta(g.id, v, invita).catch(() => null);
      if (!boton.isConnected) return;
      if (n > 0) {
        haptico(true);
        boton.textContent = txt('Aviso enviado');
        return;
      }
      const nota = $('.ru-nota');
      nota.hidden = false;
      nota.textContent = n === null ? txt('El aviso no ha podido salir. Cuéntalo por WhatsApp.') : invita || v === g.yo ? txt('Nadie más tiene los avisos activados.') : txt('{nombre} no tiene los avisos activados.', { nombre: m.nombre });
      boton.disabled = false;
      boton.dataset.a = 'ru-wa';
      boton.innerHTML = `${icono(I.whatsapp)}${txt('Decirlo por WhatsApp')}`;
    },
    'ru-wa': (v) => window.open(`https://wa.me/?text=${encodeURIComponent(mensaje(A.miembro(al.grupo(), v)))}`, '_blank', 'noopener'),
    'ru-gasto': (v) => al.apunta(v, invita),
  };

  function otra(verdad) {
    if (girando) return;
    if (!$('.ru-res')) return void tira(verdad);
    pinta();
    const t = turno;
    setTimeout(() => viva(t) && tira(verdad), al.quieto() ? 0 : 350);
  }
  return acciones;
}
