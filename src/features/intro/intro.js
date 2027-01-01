// Animación de entrada (SPEC 3.13), variante A del comparador elegida por Luis:
// "TrikiTown" se escribe centrado como en una máquina de escribir, las demás letras caen por gravedad,
// la T y la k se aceleran y chocan con un clic, la k pasa a K y aparece detrás el cuadrado del icono.
// Completa la primera vez (unos 3 s); después, solo el icono, que aparece con un pequeño salto. Tocar la salta.
// Al final (variante B4 «cámara lenta», elegida por Luis el 20-dic-2026): si se llega a Inicio, la T y la K
// vuelan en curva hasta el logotipo de arriba a la izquierda; la T se queda, «riki» sale de detrás de ella
// y la K se funde en la T de «Town», de la que sale «own». El cuadrado del icono se deshace y aparece la app.
// Todo se mueve con muelles y gravedad en cada fotograma; los tiempos entre fases salen de tokens.css.

const css = getComputedStyle(document.documentElement);
const ms = (nombre) => parseFloat(css.getPropertyValue(nombre)) || 0;
const T = {
  inicio: ms('--t-intro-inicio'),
  tecla: ms('--t-intro-tecla'),
  pausa: ms('--t-intro-pausa'),
  junta: ms('--t-intro-junta'),
  vuelo: ms('--t-intro-vuelo'),
  quieto: ms('--t-intro-quieto'),
  sale: ms('--t-intro-sale'),
  corta: ms('--t-intro-corta'),
  arranque: ms('--t-intro-arranque') || 1450,
  deshace: ms('--t-intro-deshace') || 520,
  aterriza: ms('--t-intro-aterriza') || 380,
  escalon: ms('--t-intro-escalon') || 28,
};
// El vuelo hasta el logotipo: x e y con curvas distintas para que la trayectoria sea un arco.
const CURVA = { x: 'cubic-bezier(.65,0,.15,1)', y: 'cubic-bezier(.75,0,.25,1)', escala: 'cubic-bezier(.7,0,.2,1)' };
const SALIDA = css.getPropertyValue('--ease-out').trim();

const reloj = (t) => new Promise((r) => setTimeout(r, t));
const acelera = (t) => t * t * t;

/**
 * Motor mínimo: tareas que avanzan cada fotograma con el tiempo transcurrido y devuelven true al acabar.
 * Al pararlo, lo pendiente termina ya y lo nuevo termina al momento (así "saltar" no deja nada colgado).
 * @param {() => void} pinta
 */
function motor(pinta) {
  /** @type {Set<{ fn: (dt: number) => boolean | void, ok: () => void }>} */
  const tareas = new Set();
  let ultimo = performance.now();
  let parado = false;
  const tick = (/** @type {number} */ ahora) => {
    if (parado) return;
    const dt = Math.min(0.034, (ahora - ultimo) / 1000);
    ultimo = ahora;
    for (const t of [...tareas]) if (t.fn(dt)) (tareas.delete(t), t.ok());
    pinta();
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
  /** @param {(dt: number) => boolean | void} fn */
  const tarea = (fn) => (parado ? Promise.resolve() : new Promise((ok) => tareas.add({ fn, ok })));
  return {
    tarea,
    espera: (/** @type {number} */ t) => {
      let v = 0;
      return tarea((dt) => (v += dt * 1000) >= t);
    },
    para() {
      parado = true;
      for (const t of tareas) t.ok();
      tareas.clear();
    },
  };
}

// ---------- Sonido y vibración del choque ----------
// Sin un toque previo el navegador no deja sonar ni vibrar (y avisa con un error): solo si ya se ha tocado.
let audio = null;
function clic() {
  if (!navigator.userActivation?.hasBeenActive) return;
  try {
    audio ??= new AudioContext();
    const t0 = audio.currentTime;
    const n = Math.round(audio.sampleRate * 0.04);
    const buf = audio.createBuffer(1, n, audio.sampleRate);
    const d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.exp(-i / (n * 0.09));
    const ruido = audio.createBufferSource();
    ruido.buffer = buf;
    const filtro = audio.createBiquadFilter();
    filtro.type = 'bandpass';
    filtro.frequency.value = 3200;
    filtro.Q.value = 1.2;
    const g = audio.createGain();
    g.gain.value = 0.7;
    ruido.connect(filtro).connect(g).connect(audio.destination);
    ruido.start(t0);
    const golpe = audio.createOscillator();
    const gg = audio.createGain();
    golpe.frequency.setValueAtTime(170, t0);
    golpe.frequency.exponentialRampToValueAtTime(60, t0 + 0.09);
    gg.gain.setValueAtTime(0.5, t0);
    gg.gain.exponentialRampToValueAtTime(0.001, t0 + 0.1);
    golpe.connect(gg).connect(audio.destination);
    golpe.start(t0);
    golpe.stop(t0 + 0.11);
  } catch {
    /* sin audio */
  }
  navigator.vibrate?.(12);
}

/**
 * Pinta y anima la entrada dentro de `el` y lo quita al terminar.
 * @param {HTMLElement | null} el capa a pantalla completa (#intro)
 * @param {{ completa: boolean, rotulo?: string }} op completa la primera vez, corta las demás; `rotulo`, la palabra delante
 *   de «Town» si la cuenta lleva otra: entonces chocan su inicial y la T de «Town» (en «TrikiTown», la T y la k)
 */
export async function intro(el, { completa, rotulo = 'Triki' }) {
  if (!el) return;
  const PALABRA = [...[...rotulo].map((c) => [c, 0]), ...[...'Town'].map((c) => [c, 1])];
  const iSegunda = rotulo === 'Triki' ? 3 : [...rotulo].length;
  const SEGUNDA = rotulo === 'Triki' ? 'K' : 'T';
  el.innerHTML = '<div class="i-escena"><span class="i-cuadro"></span></div>';
  el.classList.add('vivo');
  const escena = /** @type {HTMLElement} */ (el.firstElementChild);
  const W = el.clientWidth || innerWidth;
  const H = el.clientHeight || innerHeight;
  // El tamaño de tokens.css, algo menor si la pantalla es muy estrecha.
  const fs = Math.round(Math.min(ms('--fs-intro') || 46, W * 0.135));
  escena.style.setProperty('--fs-intro', `${fs}px`);
  const peso = css.getPropertyValue('--fw-intro').trim() || '800';

  // La medida de las letras necesita la tipografía cargada (sin esperar más de medio segundo).
  await Promise.race([document.fonts?.load(`${peso} ${fs}px Sora`), reloj(500)]).catch(() => {});
  const medidor = /** @type {CanvasRenderingContext2D} */ (document.createElement('canvas').getContext('2d'));
  medidor.font = `${peso} ${fs}px Sora`;
  const espacio = (parseFloat(css.getPropertyValue('--ls-logo')) || 0) * fs;
  const ancho = (/** @type {string} */ ch) => medidor.measureText(ch).width + espacio;

  // ---------- Escena ----------
  const total = PALABRA.reduce((a, [c]) => a + ancho(String(c)), 0);
  const arriba = H / 2 - fs * 0.54;
  let x = W / 2 - total / 2;
  const letras = PALABRA.map(([ch, a]) => {
    const nodo = document.createElement('span');
    nodo.className = `i-l${a ? ' a' : ''}`;
    nodo.textContent = String(ch);
    escena.append(nodo);
    const L = { el: nodo, w: ancho(String(ch)), x, y: arriba, base: arriba, r: 0, sx: 1, sy: 1, o: 0, lift: 0 };
    x += L.w;
    return L;
  });
  const [t, k] = [letras[0], letras[iSegunda]];
  const otras = letras.filter((L) => L !== t && L !== k);
  // Posición final del logotipo: la K pisa un poco la T, como en el icono.
  const solape = fs * 0.05;
  const anchoLogo = ancho(t.el.textContent) + ancho(SEGUNDA) - solape;
  const fin = { t: W / 2 - anchoLogo / 2, k: W / 2 - anchoLogo / 2 + ancho(t.el.textContent) - solape };
  const lado = fs * 2.3;
  const cuadro = { el: /** @type {HTMLElement} */ (escena.firstElementChild), x: W / 2 - lado / 2, y: H / 2 - lado / 2, s: 0.62, o: 0 };
  const estado = { linea: 0, camX: 0, camY: 0 };

  const pinta = () => {
    escena.style.transform = `translate(${estado.camX}px, ${estado.camY}px)`;
    for (const L of letras) {
      const s = 1 + L.lift * 0.22;
      L.el.style.transform = `translate(${L.x + estado.linea}px, ${L.y}px) rotate(${L.r}deg) scale(${L.sx * s}, ${L.sy * s})`;
      L.el.style.opacity = String(L.o);
      L.el.style.filter = `drop-shadow(0 ${1 + L.lift * 18}px ${1.5 + L.lift * 16}px rgb(0 0 0 / ${0.75 - L.lift * 0.3}))`;
    }
    cuadro.el.style.transform = `translate(${cuadro.x}px, ${cuadro.y}px) scale(${cuadro.s})`;
    cuadro.el.style.opacity = String(cuadro.o);
  };
  const M = motor(pinta);

  // ---------- Movimientos ----------
  /** Muelle: k rigidez, c amortiguación. Sigue desde la velocidad que traiga la propiedad; uno nuevo releva al anterior. */
  function muelle(o, prop, a, { k: rigidez = 400, c = 26, v = undefined } = {}) {
    const vk = `v_${prop}`;
    if (v !== undefined) o[vk] = v;
    o[vk] ??= 0;
    const id = (o[`t_${prop}`] = Symbol(prop));
    return M.tarea((dt) => {
      if (o[`t_${prop}`] !== id) return true;
      const h = dt / 6;
      for (let i = 0; i < 6; i++) {
        o[vk] += (-rigidez * (o[prop] - a) - c * o[vk]) * h;
        o[prop] += o[vk] * h;
      }
      if (Math.abs(o[prop] - a) < 0.01 && Math.abs(o[vk]) < 0.05) {
        o[prop] = a;
        o[vk] = 0;
        return true;
      }
    });
  }
  /** De un valor a otro en `duracion` ms con una curva. */
  function tramo(o, prop, a, duracion, curva = acelera) {
    const desde = o[prop];
    let q = 0;
    const id = (o[`t_${prop}`] = Symbol(prop));
    return M.tarea((dt) => {
      if (o[`t_${prop}`] !== id) return true;
      q = Math.min(1, q + (dt * 1000) / duracion);
      o[prop] = desde + (a - desde) * curva(q);
      return q >= 1;
    });
  }
  /** Caída libre con giro; acaba al salir por abajo. */
  function cae(o, { vx = 0, vy = -200, vr = 0, g = 2600 }) {
    return M.tarea((dt) => {
      vy += g * dt;
      o.x += vx * dt;
      o.y += vy * dt;
      o.r += vr * dt;
      if (o.y > H * 0.25 + arriba) o.o = Math.max(0, o.o - dt * 5);
      return o.y > H || o.o <= 0;
    });
  }
  /** La pantalla tiembla un instante con el choque. */
  function tiembla(amplitud) {
    let q = 0;
    return M.tarea((dt) => {
      q += dt;
      const d = amplitud * Math.exp(-q * 16);
      estado.camX = d * Math.sin(q * 95);
      estado.camY = d * Math.cos(q * 71) * 0.6;
      if (q > 0.45) {
        estado.camX = estado.camY = 0;
        return true;
      }
    });
  }
  /** Tecla: la letra cae sobre el papel con un golpe y queda un pelín torcida, como en una máquina de verdad. */
  function tecla(L) {
    Object.assign(L, { o: 1, y: L.base - fs * 0.14, sx: 0.92, sy: 1.12, lift: 0.35, r: Math.random() * 4 - 2 });
    muelle(L, 'y', L.base + (Math.random() * 1.2 - 0.6), { k: 1400, c: 38 });
    muelle(L, 'sx', 1, { k: 900, c: 22 });
    muelle(L, 'sy', 1, { k: 900, c: 22 });
    muelle(L, 'lift', 0, { k: 900, c: 50 });
    muelle(L, 'r', L.r * 0.3, { k: 600, c: 30 });
  }
  function aplasta(L) {
    Object.assign(L, { sx: 0.84, sy: 1.1 });
    muelle(L, 'sx', 1, { k: 700, c: 13 });
    muelle(L, 'sy', 1, { k: 700, c: 13 });
  }
  /** Choque: clic, temblor, la k se hace K, rebotan a su sitio y aparece el cuadrado detrás. */
  async function choque() {
    k.el.textContent = SEGUNDA;
    k.el.classList.add('a');
    for (const L of [t, k]) L.el.classList.add('logo');
    clic();
    tiembla(4);
    aplasta(t);
    aplasta(k);
    muelle(t, 'x', fin.t, { k: 520, c: 16, v: -160 });
    muelle(k, 'x', fin.k, { k: 520, c: 16, v: 160 });
    for (const L of [t, k]) {
      muelle(L, 'lift', 0, { k: 900, c: 40 });
      muelle(L, 'r', 0, { k: 600, c: 30 });
    }
    tramo(cuadro, 'o', 1, 90, (q) => q);
    await muelle(cuadro, 's', 1, { k: 420, c: 19 });
  }

  // ---------- Salida ----------
  /** Fundido: al saltar la animación, con «reducir movimiento» o si no se llega a Inicio. */
  const funde = async () => {
    escena.animate([{ scale: 1 }, { scale: 1.06 }], { duration: T.sale, easing: SALIDA, fill: 'forwards' });
    await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.sale, easing: SALIDA, fill: 'forwards' }).finished.catch(() => {});
  };

  /**
   * La T y la K vuelan en curva hasta el logotipo de Inicio y lo completan.
   * La app ya se puede tocar mientras: el primer toque acaba la animación con un fundido corto y llega a la app.
   */
  async function vuelaAlLogo(/** @type {HTMLElement} */ wm) {
    M.para();
    const base = el.getBoundingClientRect();
    const estilo = getComputedStyle(wm);
    // Copia del logotipo: cada letra en el sitio exacto de la del logotipo de verdad (que se esconde mientras),
    // medida con Range y con su misma tipografía, para que al quitar la capa no se mueva ni cambie nada.
    const logo = document.createElement('div');
    logo.className = 'i-wm';
    for (const p of /** @type {const} */ (['fontFamily', 'fontWeight', 'fontSize', 'fontStyle', 'fontStretch', 'fontFeatureSettings', 'fontVariationSettings', 'fontKerning'])) logo.style[p] = estilo[p];
    /** Las letras del logotipo de verdad, con su caja en pantalla (medida con Range, letra a letra). */
    const letrasDe = (/** @type {HTMLElement} */ w) => {
      /** @type {{ c: string, acento: boolean, r: DOMRect }[]} */
      const lista = [];
      const recorre = document.createTreeWalker(w, NodeFilter.SHOW_TEXT);
      for (let n = /** @type {Text | null} */ (recorre.nextNode()); n; n = /** @type {Text | null} */ (recorre.nextNode())) {
        for (let i = 0; i < n.data.length; i++) {
          if (!n.data[i].trim()) continue;
          const rango = document.createRange();
          rango.setStart(n, i);
          rango.setEnd(n, i + 1);
          lista.push({ c: n.data[i], acento: n.parentElement !== w, r: rango.getBoundingClientRect() });
        }
      }
      return lista;
    };
    const destino = letrasDe(wm).map(({ c, acento }) => {
      const letra = document.createElement('i');
      if (acento) letra.className = 'a';
      letra.textContent = c;
      return letra;
    });
    const iK = destino.filter((d) => !d.classList.contains('a')).length;
    /** Pone cada letra de la copia encima de la suya. Se repite antes de aterrizar: al arrancar, Inicio aún puede estar entrando. */
    const coloca = () => {
      const ahora = /** @type {HTMLElement} */ (document.querySelector('#v-inicio.on .wm') ?? wm);
      const medidas = letrasDe(ahora);
      if (medidas.length !== destino.length) return;
      destino.forEach((d, i) => {
        const { r } = medidas[i];
        Object.assign(d.style, { left: `${r.left - base.left}px`, top: `${r.top - base.top}px`, lineHeight: `${r.height}px` });
      });
    };
    coloca();
    logo.append(...destino);
    el.append(logo);
    // El logotipo de verdad se esconde con una clase en <html> (y no en el elemento), porque Inicio puede
    // volver a pintarse mientras vuelan las letras (al sincronizar) y el logotipo nuevo saldría visible.
    const raiz = document.documentElement;
    raiz.classList.add('intro-logo');
    const e = parseFloat(estilo.fontSize) / fs;
    const V = T.arranque;
    const anima = (/** @type {Element} */ n, /** @type {Keyframe[]} */ f, /** @type {KeyframeAnimationOptions} */ o) => n.animate(f, { fill: 'forwards', ...o });

    // La app debajo ya responde; el primer toque, esté donde esté, acaba la animación.
    let tocado = false;
    /** @type {() => void} */
    let avisa = () => {};
    const toque = new Promise((/** @type {(v?: unknown) => void} */ ok) => (avisa = () => { tocado = true; ok(); }));
    el.style.pointerEvents = 'none';
    document.addEventListener('pointerdown', avisa, { capture: true, once: true });
    const espera = (/** @type {number} */ t) => Promise.race([reloj(t), toque]);

    try {
      // Las dos letras se sueltan de la física y vuelan: x e y por separado (arco), se encogen y bajan al peso del logotipo.
      for (const [L, d] of [[t, destino[0]], [k, destino[iK]]]) {
        if (!d) continue;
        const a = L.el.getBoundingClientRect();
        const b = d.getBoundingClientRect();
        Object.assign(L.el.style, { transform: 'none', transformOrigin: '0 0', left: `${a.left - base.left}px`, top: `${a.top - base.top}px`, filter: 'none' });
        const dx = b.left + b.width / 2 - (a.left + (a.width * e) / 2);
        const dy = b.top + b.height / 2 - (a.top + (a.height * e) / 2);
        anima(L.el, [{ marginLeft: '0px' }, { marginLeft: `${dx}px` }], { duration: V, easing: CURVA.x });
        anima(L.el, [{ marginTop: '0px' }, { marginTop: `${dy}px` }], { duration: V, easing: CURVA.y });
        anima(L.el, [{ transform: 'scale(1)' }, { transform: `scale(${e})` }], { duration: V, easing: CURVA.escala });
        anima(L.el, [{ filter: 'blur(0px)' }, { filter: 'blur(1.6px)', offset: 0.45 }, { filter: 'blur(0px)' }], { duration: V });
        anima(L.el, [{ fontWeight: peso, offset: 0.55 }, { fontWeight: estilo.fontWeight }], { duration: V, easing: CURVA.escala });
      }
      // El cuadrado del icono se deshace y la app aparece debajo.
      anima(cuadro.el, [{ transform: cuadro.el.style.transform, opacity: 1 }, { transform: `${cuadro.el.style.transform} scale(1.35)`, opacity: 0 }], { duration: T.deshace, easing: SALIDA });
      anima(el, [{ backgroundColor: getComputedStyle(el).backgroundColor }, { backgroundColor: 'transparent' }], { duration: T.deshace, delay: T.escalon * 2, easing: SALIDA });
      wm.closest('.view')?.animate([{ transform: 'scale(1.035)' }, { transform: 'none' }], { duration: T.aterriza * 2, delay: T.escalon * 4, easing: SALIDA });

      // Aterrizaje: la T se funde en la del logotipo y «riki» sale de detrás; la K se funde en la T de «Town» y sale «own».
      await espera(V - T.escalon * 2);
      if (tocado) return;
      coloca();
      const funde = T.aterriza / 3;
      destino.forEach((d, i) => {
        const suya = destino[i < iK ? 0 : iK];
        if (d === suya) return;
        const detras = i < iK ? i : i - iK;
        anima(d, [{ opacity: 0, transform: `translateX(${suya.offsetLeft - d.offsetLeft}px)` }, { opacity: 1, transform: 'none' }], { duration: T.aterriza, delay: (i < iK ? 0 : T.escalon * 4) + T.escalon * detras, easing: SALIDA });
      });
      anima(destino[0], [{ opacity: 0 }, { opacity: 1 }], { duration: funde });
      anima(t.el, [{ opacity: 1 }, { opacity: 0 }], { duration: funde });
      anima(k.el, [{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(3px)' }], { duration: funde * 2 });
      if (destino[iK]) anima(destino[iK], [{ opacity: 0, filter: 'blur(3px)' }, { opacity: 1, filter: 'blur(0px)' }], { duration: funde * 2 });
      const ultimas = Math.max(iK, destino.length - iK) - 1;
      await espera(T.escalon * (4 + ultimas) + T.aterriza);
      // Las letras quedan quietas y sin animaciones pegadas (un desenfoque a 0 o un transform dejan una capa
      // que WebKit dibuja con otro redondeo), para que la copia se vea igual que el logotipo de verdad.
      for (const d of destino) {
        d.style.opacity = '1';
        d.getAnimations().forEach((a) => a.cancel());
      }
    } finally {
      document.removeEventListener('pointerdown', avisa, { capture: true });
      // El logotipo de verdad vuelve debajo de la copia y la capa se funde: sin cambio brusco ni al acabar ni al tocar.
      raiz.classList.remove('intro-logo');
      await el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.sale / 2, easing: SALIDA, fill: 'forwards' }).finished.catch(() => {});
    }
  }

  /** @type {Promise<void> | null} */
  let saliendo = null;
  const fuera = (rapido = false) =>
    (saliendo ??= (async () => {
      const wm = /** @type {HTMLElement | null} */ (document.querySelector('#v-inicio.on .wm'));
      const r = wm?.getBoundingClientRect();
      const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (!rapido && !quieto && wm && r && r.width > 0 && r.bottom > 0 && r.top < innerHeight) await vuelaAlLogo(wm).catch(funde);
      else await funde();
      document.documentElement.classList.remove('intro-logo');
      M.para();
      el.remove();
    })());
  // Tocar salta la animación: se funde ya.
  el.addEventListener('pointerdown', () => fuera(true), { once: true });

  // Con "reducir movimiento": el logotipo quieto y un fundido, sin desplazamientos.
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    k.el.textContent = SEGUNDA;
    k.el.classList.add('a');
    for (const L of [t, k]) Object.assign(L, { o: 1 });
    Object.assign(t, { x: fin.t });
    Object.assign(k, { x: fin.k });
    Object.assign(cuadro, { o: 1, s: 1 });
    for (const L of [t, k]) L.el.classList.add('logo');
    await M.espera(T.quieto * 2);
    return fuera();
  }

  if (completa) {
    // 1. Máquina de escribir: lo escrito queda siempre centrado y crece por igual a los dos lados.
    await M.espera(T.inicio);
    estado.linea = (total - t.w) / 2;
    let escrito = 0;
    for (const L of letras) {
      escrito += L.w;
      tecla(L);
      muelle(estado, 'linea', (total - escrito) / 2, { k: 900, c: 30 });
      await M.espera(T.tecla + (Math.random() * 22 - 11));
    }
    await muelle(estado, 'linea', 0, { k: 900, c: 30 });
    await M.espera(T.pausa);
    // 2. Las demás letras caen; la T y la k se levantan del papel.
    for (const o of otras) {
      const hacia = (o.x - W / 2) / W;
      cae(o, { vx: hacia * 260, vy: -260 - Math.random() * 160, vr: (Math.random() * 2 - 1) * 420 });
    }
    for (const L of [t, k]) muelle(L, 'lift', 1, { k: 320, c: 22 });
    await M.espera(T.junta);
    // 3. La T y la k se aceleran una hacia la otra hasta chocar.
    await Promise.all([tramo(t, 'x', fin.t + 3, T.vuelo), tramo(k, 'x', fin.k - 3, T.vuelo)]);
    await choque();
    await M.espera(T.quieto);
  } else {
    // Versión corta: sale el icono (cuadrado con la T y la K) con un pequeño salto.
    k.el.textContent = SEGUNDA;
    k.el.classList.add('a');
    for (const L of [t, k]) {
      L.el.classList.add('logo');
      Object.assign(L, { x: L === t ? fin.t : fin.k, sx: 0.72, sy: 0.72 });
      tramo(L, 'o', 1, T.corta * 0.5, (q) => q);
      muelle(L, 'sx', 1, { k: 520, c: 22 });
      muelle(L, 'sy', 1, { k: 520, c: 22 });
    }
    cuadro.s = 0.72;
    tramo(cuadro, 'o', 1, T.corta * 0.5, (q) => q);
    await muelle(cuadro, 's', 1, { k: 520, c: 22 });
    await M.espera(T.quieto / 3);
  }
  await fuera();
}
