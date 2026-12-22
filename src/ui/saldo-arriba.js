// Saldo arriba al bajar (SPEC 3.2, variante «Viaja» de prototype/saldo-arriba/, elegida por Luis el 16/12/2026).
// Al bajar por Gastos la cifra del saldo sube con el dedo, encoge y se posa centrada entre los botones de la cabecera;
// el nombre del grupo, «Tu saldo» y la línea del total se desvanecen. La cabecera y la cifra son `position: sticky`,
// así que las mueve el propio scroll del iPhone y no van con retraso: aquí solo se frena la llegada y se cambia el tamaño.
// Si se suelta a medio camino, termina de subir o vuelve. Tocar el saldo pequeño vuelve arriba del todo.
// Con movimiento reducido la cifra no viaja: el saldo pequeño aparece en su sitio, en la cabecera.

const lim = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mezcla = (a, b, t) => a + (b - a) * t;
const suave = (t) => t * t * (3 - 2 * t);
const REPOSO = 130; // ms sin moverse (y sin dedo) para dar el scroll por terminado; no es una animación

/**
 * Cómo va la cifra con la lista bajada `y` px. Funciona sin pantalla, para probarlo.
 * @param {number} y lo bajado
 * @param {{ posa: number, freno: number, sFin: number, kFin: number, wC: number }} m medidas en reposo:
 *   `posa` lo que hay que bajar para que la cifra llegue a la cabecera, `freno` los px en los que frena antes y después,
 *   `sFin` su tamaño final, `kFin` cuánto crecen los céntimos para quedar igual que los euros y `wC` el ancho de los céntimos;
 *   `wM` el del símbolo pequeño que va delante en inglés («+€287.39»), que crece igual (0 en español)
 */
export function pose(y, m) {
  const falta = m.posa - y;
  // Lejos, la cifra va con el scroll; cerca de la cabecera frena, para que no choque en seco.
  const queda = falta >= m.freno ? falta : falta <= -m.freno ? 0 : (falta + m.freno) ** 2 / (4 * m.freno);
  const p = lim(y / (m.posa + m.freno));
  const e = suave(p);
  const k = mezcla(1, m.kFin, e);
  const wM = m.wM ?? 0;
  const x = (m.wC + wM - k * (m.wC + wM)) / 2; // lo pequeño crece y todo se corre para seguir centrado
  const quita = lim((p - 0.14) / 0.28); // el nombre va centrado: se aparta antes de que llegue la cifra
  return {
    p,
    dy: queda - Math.max(falta, 0),
    s: y < 0 ? 1 + Math.min(0.1, -y / 900) : mezcla(1, m.sFin, e), // al estirar arriba del todo crece un poco
    k,
    x,
    xd: x + (k - 1) * wM, // los euros y los céntimos, detrás del símbolo que ha crecido
    eti: 1 - lim(y / (m.posa * 0.45)),
    sub: 1 - lim((y - m.posa * 0.5) / (m.posa * 0.6)),
    nombre: 1 - quita,
    nombreY: -10 * quita,
    velo: suave(lim((p - 0.45) / 0.5)),
  };
}

/** A dónde va la lista si se suelta a medio camino: arriba del todo o con la cifra ya posada. */
export function destino(y, fin) {
  if (y <= 1 || y >= fin - 1) return null;
  return y > fin * 0.45 ? fin : 0;
}

const sinMovimiento = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: true };
let M = null; // medidas y piezas de la pantalla encendida
let anim = 0;
let reposo = 0;
let dedo = false;

const ms = (sc, nombre) => parseFloat(getComputedStyle(sc).getPropertyValue(nombre)) || 0;

/** Medidas en reposo. Se toman al pintar la pantalla, al cambiar su tamaño o al cambiar la cifra; nunca a cada paso. */
function mide() {
  const sc = M?.sc;
  if (!sc?.isConnected) return (M = null);
  const { fila, nombre, saldo, eti, sub, velo, mini } = M;
  for (const el of [saldo, eti, sub, nombre, velo, M.ent, M.cen, M.pre, M.mon]) {
    if (!el) continue;
    el.style.transform = '';
    el.style.opacity = '';
  }
  const quieto = sinMovimiento.matches;
  sc.classList.toggle('quieto', quieto);
  // Dónde está la cifra sin pegarse: se suelta un momento para medirla.
  saldo.style.position = 'relative';
  saldo.style.top = '';
  const y0 = saldo.offsetTop;
  saldo.style.position = '';
  // `sticky` cuenta desde el relleno de la lista (que deja sitio a la isla del iPhone), no desde su borde.
  const relleno = parseFloat(getComputedStyle(sc).paddingTop) || 0;
  const supFila = relleno + (parseFloat(getComputedStyle(fila).top) || 0);
  const centro = supFila + fila.offsetHeight / 2;
  const alto = saldo.offsetHeight;
  const arriba = centro - alto / 2;
  const fs = parseFloat(getComputedStyle(saldo).fontSize) || 1;
  const fsC = M.cen ? parseFloat(getComputedStyle(M.cen).fontSize) || fs : fs;
  const kFin = fs / fsC;
  const wE = (M.ent?.offsetWidth ?? saldo.offsetWidth) + (M.pre?.offsetWidth ?? 0);
  const wC = M.cen?.offsetWidth ?? 0;
  const wM = M.mon?.offsetWidth ?? 0;
  // Cabe entre los botones: a cada lado, como en el lado con dos botones redondos, para que quede centrada.
  const toque = ms(sc, '--touch');
  const cabe = sc.clientWidth - 2 * (ms(sc, '--pad-screen') + 2 * toque + 12 + 8);
  const fin = ms(sc, '--fs-saldo-arriba');
  for (const el of [M.cen, M.mon]) {
    if (!el) continue;
    const base = el.querySelector('i');
    el.style.transformOrigin = `0 ${base ? base.offsetTop : el.offsetHeight}px`; // crecen sobre la línea de la cifra
  }
  const sFin = Math.min(fin / fs, cabe / (wE + kFin * (wC + wM)));
  // Si entre la cabecera y el saldo hay algo (el aviso del grupo de ejemplo o archivado), el cristal sale
  // en cuanto ese algo pasa por debajo de la cabecera, para que no se mezcle con el nombre del grupo.
  // Con movimiento reducido nada se desvanece: el cristal sale en cuanto lo primero que haya llega a la cabecera.
  const antes = fila.nextElementSibling;
  const esHeroe = antes?.classList.contains('heroe');
  const primero = esHeroe && quieto ? antes.firstElementChild : esHeroe ? null : antes;
  const tapa = primero ? primero.offsetTop - (supFila + fila.offsetHeight) : Infinity;
  Object.assign(M, {
    texto: saldo.textContent,
    quieto,
    tapa,
    posa: quieto ? y0 + alto - (supFila + fila.offsetHeight) : y0 - arriba,
    freno: ms(sc, '--freno-saldo'),
    sFin,
    kFin,
    wC,
    wM,
    iman: ms(sc, '--t-iman'),
    alPrincipio: ms(sc, '--t-arriba'),
  });
  saldo.style.top = quieto ? '' : `${arriba - relleno}px`;
  if (mini) mini.style.fontSize = `${fs * sFin}px`; // el mismo tamaño al que llegaría la cifra viajando
  pinta();
}

/** Coloca cada pieza según lo bajado. Va una vez por fotograma, con el aviso de scroll. */
function pinta() {
  const m = M;
  if (!m?.sc.isConnected) return;
  if (m.saldo.textContent !== m.texto) return mide(); // la cifra ha cambiado (cuenta al entrar, otro gasto)
  const y = m.sc.scrollTop;
  if (m.quieto) {
    const puesto = y > m.posa;
    m.sc.classList.toggle('posado', puesto);
    if (m.velo) m.velo.style.opacity = puesto ? 1 : lim((y - m.tapa) / 16);
    return;
  }
  const q = pose(y, m);
  m.saldo.style.transform = `translate3d(0, ${q.dy}px, 0) scale(${q.s})`;
  if (m.pre) m.pre.style.transform = `translateX(${q.x}px)`;
  if (m.mon) m.mon.style.transform = `translateX(${q.x}px) scale(${q.k})`;
  if (m.ent) m.ent.style.transform = `translateX(${q.xd}px)`;
  if (m.cen) m.cen.style.transform = `translateX(${q.xd}px) scale(${q.k})`;
  if (m.eti) m.eti.style.opacity = q.eti;
  if (m.sub) m.sub.style.opacity = q.sub;
  if (m.nombre) {
    m.nombre.style.opacity = q.nombre;
    m.nombre.style.transform = `translateY(${q.nombreY}px)`;
  }
  if (m.velo) m.velo.style.opacity = Math.max(q.velo, lim((y - m.tapa) / 16));
  m.sc.classList.toggle('posado', q.p >= 1);
}

function paraTodo() {
  cancelAnimationFrame(anim);
  anim = 0;
}

/** Lleva la lista a `hasta` en `t` ms, frenando al llegar. Con movimiento reducido, salta. */
function lleva(hasta, t) {
  paraTodo();
  const sc = M?.sc;
  if (!sc) return;
  if (sinMovimiento.matches || !t) return void (sc.scrollTop = hasta);
  const de = sc.scrollTop;
  const t0 = performance.now();
  const paso = (ahora) => {
    const q = lim((ahora - t0) / t);
    sc.scrollTop = mezcla(de, hasta, 1 - (1 - q) ** 4);
    anim = q < 1 ? requestAnimationFrame(paso) : 0;
  };
  anim = requestAnimationFrame(paso);
}

/** Si se suelta a medio camino, la cifra termina de subir o vuelve a su sitio. */
function atrae() {
  if (dedo || anim || !M || M.quieto || !M.sc.isConnected) return;
  const fin = M.posa + M.freno;
  if (M.sc.scrollHeight - M.sc.clientHeight < fin) return; // con pocos gastos la cifra no llega a posarse: va solo con el dedo
  const a = destino(M.sc.scrollTop, fin);
  if (a !== null) lleva(a, M.iman);
}

/** La cifra se ha escrito de nuevo (ha rodado): se mide y se coloca otra vez. */
export const recolocaSaldo = () => M && mide();

/** Tocar el saldo pequeño vuelve arriba del todo. */
export function alPrincipio() {
  if (M?.sc.isConnected && M.sc.scrollTop > 1) lleva(0, M.alPrincipio);
}

/** Engancha la pantalla que haya en `raiz` (una `.scroll.con-viaja`). Se llama tras cada repintado. */
export function enciendeSaldo(raiz) {
  const sc = raiz?.querySelector('.scroll.con-viaja') ?? null;
  if (!sc) {
    if (M && !M.sc.isConnected) M = null;
    return;
  }
  if (M?.sc !== sc) paraTodo();
  const saldo = sc.querySelector('.heroe .saldo');
  if (!saldo) return;
  M = {
    sc,
    saldo,
    fila: sc.querySelector(':scope > .fila.cab'),
    nombre: sc.querySelector(':scope > .cab > .g'),
    eti: sc.querySelector('.heroe > :first-child'),
    sub: saldo.nextElementSibling,
    velo: sc.querySelector(':scope > .velo > i'),
    mini: sc.querySelector('.saldo-mini'),
    get ent() { return saldo.querySelector(':scope > span:not(.pre)'); },
    get cen() { return saldo.querySelector(':scope > small:not(.mon)'); },
    get pre() { return saldo.querySelector(':scope > .pre'); }, // en inglés: el signo
    get mon() { return saldo.querySelector(':scope > .mon'); }, // en inglés: el símbolo pequeño, delante
  };
  vigila(sc);
  mide();
}

let ojo = null;
function vigila(sc) {
  if (typeof ResizeObserver !== 'function') return;
  ojo ??= new ResizeObserver(() => M && mide());
  ojo.disconnect();
  ojo.observe(sc);
}

if (typeof document !== 'undefined') {
  const dentro = (ev) => M && ev.target instanceof Node && M.sc.contains(ev.target);
  // El scroll no burbujea: se escucha en captura, como la barra de abajo.
  document.addEventListener('scroll', (ev) => {
    if (ev.target !== M?.sc) return;
    pinta();
    clearTimeout(reposo);
    reposo = setTimeout(atrae, REPOSO);
  }, { capture: true, passive: true });
  document.addEventListener('touchstart', (ev) => {
    if (!dentro(ev)) return;
    dedo = true;
    paraTodo();
  }, { capture: true, passive: true });
  const suelta = () => {
    if (!dedo) return;
    dedo = false;
    clearTimeout(reposo);
    reposo = setTimeout(atrae, REPOSO);
  };
  document.addEventListener('touchend', suelta, { capture: true, passive: true });
  document.addEventListener('touchcancel', suelta, { capture: true, passive: true });
  document.addEventListener('wheel', (ev) => dentro(ev) && paraTodo(), { capture: true, passive: true });
  sinMovimiento.addEventListener?.('change', () => M && mide());
}
