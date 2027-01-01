// El muñeco que baila encima del nombre, para la cuenta que lo lleva (`app_metadata.muneco`): sale de detrás del nombre, baila encima de las letras, celebra y se esconde.
// app.js solo carga este fichero si la cuenta lo tiene. Es un dibujo SVG movido por huesos (dos por pierna y por brazo); no usa vídeo ni imágenes.
const COMPAS = 500;      // cada patada, como en el vídeo
const PATADAS = 8;       // 4 s de baile
const FIESTA = 1300;     // brazos arriba y confeti
const SALE = 260, SE_VA = 240;
const ALTO = 46;         // alto del muñeco en píxeles
const mezcla = (a, b, q) => a + (b - a) * q;
const suave = (q) => q * q * (3 - 2 * q);

/** Valor de una lista [[momento, valor], …] en el momento p. */
function pista(lista, p) {
  for (let i = 1; i < lista.length; i++) {
    const [a, va] = lista[i - 1], [b, vb] = lista[i];
    if (p <= b) return mezcla(va, vb, suave(Math.max(0, (p - a) / (b - a))));
  }
  return lista.at(-1)[1];
}
/** La articulación del medio entre dos puntos, con dos huesos de largo `l`, doblada hacia `lado`. */
function codo(ax, ay, bx, by, l, lado) {
  const d = Math.min(Math.hypot(bx - ax, by - ay), l * 1.99) || 1;
  const h = Math.sqrt(l * l - (d * d) / 4);
  return [(ax + bx) / 2 + (lado * h * (by - ay)) / d, (ay + by) / 2 - (lado * h * (bx - ax)) / d];
}

const DIBUJO = `<svg viewBox="-215 -430 430 436" aria-hidden="true">
  <defs><clipPath id="mu-recorte"><path d="M-50-4h100l-14 138h-72z"/></clipPath></defs>
  <g fill="none" stroke-linecap="round" stroke-linejoin="round" stroke-width="42"><path data-p="pd" stroke="#4453c4"/><path data-p="pi" stroke="#4f60dc"/></g>
  <g data-p="zd"><path d="M-28 0v-8q2-24 28-24t28 24v8z" fill="#f2f0ec"/><path d="M-28-7h56v8h-56z" fill="#8C9EFF"/></g>
  <g data-p="zi"><path d="M-28 0v-8q2-24 28-24t28 24v8z" fill="#f2f0ec"/><path d="M-28-7h56v8h-56z" fill="#8C9EFF"/></g>
  <g data-p="cuerpo">
    <g clip-path="url(#mu-recorte)"><path d="M-60-10h120v150h-120z" fill="#fff"/><path d="M-60 12h120v14h-120zM-60 112h120v13h-120z" fill="#0b3bb5"/></g>
    <g data-p="estrella" fill="none" stroke="#0b3bb5" stroke-width="6"><path d="M0-28 24 14h-48zM0 28 24-14h-48z"/></g>
    <path d="M-15-16h30v24a15 15 0 0 1-30 0z" fill="#cf9a74"/>
    <g data-p="brazos" fill="none" stroke-linecap="round" stroke-linejoin="round"></g>
    <g data-p="cabeza">
      <circle cx="-59" cy="-62" r="15" fill="#e0aa82"/><circle cx="59" cy="-62" r="15" fill="#e0aa82"/>
      <path d="M-54-75q0-52 54-52t54 52q0 73-54 73t-54-73z" fill="#e6b088"/>
      <path d="M-63-76q-2-68 63-68t61 68l-8-2q-4-26-22-30-36 4-86 30z" fill="#3b2822"/>
      <circle cx="-37" cy="-43" r="10" fill="#f09a80" opacity=".75"/><circle cx="37" cy="-43" r="10" fill="#f09a80" opacity=".75"/>
      <g stroke="#1d1512" stroke-width="6" fill="none" stroke-linecap="round"><path d="M-37-88l20-6M17-94l20 6" stroke="#3b2822"/>
        <g data-p="rie"><path d="M-35-64q10-15 20 0M15-64q10-15 20 0"/></g></g>
      <g data-p="abre" fill="#1d1512"><ellipse cx="-24" cy="-67" rx="6" ry="9"/><ellipse cx="24" cy="-67" rx="6" ry="9"/></g>
      <path d="M-20-40h40q0 26-20 26t-20-26z" fill="#6b1b2c"/><path d="M-18-40h36v8h-36z" fill="#fff"/>
    </g>
  </g></svg>`;

/** El brazo y la manga: cruzados mientras baila, arriba en la fiesta. `q` va de 0 a 1. */
function brazos(q, agita) {
  const uno = (s) => {
    const mx = mezcla(s * -26, s * 108, q), my = mezcla(s > 0 ? 50 : 62, -92 + agita, q);
    const [cx, cy] = [mezcla(s * 62, s * 78, q), mezcla(56, -6, q)];
    const hx = s * 42, hy = 12;
    const px = mezcla(hx, cx, 0.72), py = mezcla(hy, cy, 0.72);
    return `<path d="M${cx} ${cy}L${mx} ${my}" stroke="#3a2418" stroke-width="28"/><path d="M${px} ${py}L${cx} ${cy}L${mx} ${my}" stroke="#e6b088" stroke-width="23"/>
      <path d="M${hx} ${hy}L${px} ${py}" stroke="#fff" stroke-width="34"/><path d="M${mezcla(hx, px, 0.98)} ${mezcla(hy, py, 0.98)}l.1 .1" stroke="#0b3bb5" stroke-width="30"/>
      <path d="M${hx} ${hy}L${mezcla(hx, px, 0.72)} ${mezcla(hy, py, 0.72)}" stroke="#fff" stroke-width="34"/>`;
  };
  return uno(-1) + uno(1);
}

/** Coloca al muñeco. `t`: milisegundos de baile; `fiesta`: de 0 a 1, cuánto ha levantado los brazos. */
function pose(P, t, fiesta) {
  const n = Math.floor(t / COMPAS), p = (t % COMPAS) / COMPAS, lado = n % 2 ? 1 : -1;
  const bota = Math.abs(Math.sin((t / COMPAS) * Math.PI)) * 20;
  const salto = mezcla(pista([[0, 0], [0.5, 0], [0.76, 24], [1, 0]], p), bota, fiesta);
  const cadera = mezcla(-74, -138, fiesta) - salto;
  const giro = pista([[0, 0], [0.25, lado * -5], [0.7, lado * -3], [1, 0]], p) * (1 - fiesta);
  for (const s of [-1, 1]) {
    const patea = s === lado;
    let x = s * 28, y = -pista([[0, 0], [0.5, 0], [0.76, 12], [1, 0]], p), g = 0;
    if (patea) {
      x = s * pista([[0, 28], [0.24, 186], [0.52, 186], [0.78, 138], [1, 28]], p);
      y = pista([[0, 0], [0.24, -66], [0.52, -66], [0.78, -52], [1, 0]], p);
      g = s * -pista([[0, 0], [0.24, 58], [0.52, 58], [0.78, 36], [1, 0]], p);
    }
    x = mezcla(x, s * 66, fiesta); y = mezcla(y, 0, fiesta); g *= 1 - fiesta;
    const hx = s * 26, tx = x - s * 4, ty = y - 24;
    const [kx, ky] = codo(hx, cadera, tx, ty, 82, patea && fiesta < 0.5 && p < 0.6 ? s : -s * -1);
    const k = s < 0 ? 'i' : 'd';
    P['p' + k].setAttribute('d', `M${hx} ${cadera}L${kx} ${ky}L${tx} ${ty}`);
    P['z' + k].setAttribute('transform', `translate(${x} ${y}) rotate(${g})`);
  }
  P.cuerpo.setAttribute('transform', `translate(0 ${cadera - 118}) rotate(${giro} 0 118)`);
  P.cabeza.setAttribute('transform', `rotate(${giro * 0.9 + Math.sin(t / 160) * 3 * fiesta}) translate(0 ${-Math.sin(p * Math.PI) * 3})`);
  P.estrella.setAttribute('transform', `translate(0 ${mezcla(88, 66, fiesta)}) scale(${mezcla(0.68, 1, fiesta)})`);
  P.brazos.innerHTML = brazos(fiesta, Math.sin(t / 70) * 8);
  const rie = fiesta > 0.3 || p < 0.45;
  P.rie.style.display = rie ? '' : 'none';
  P.abre.style.display = rie ? 'none' : '';
}

function confeti(caja, x, y) {
  const colores = ['#8C9EFF', '#FF8FB1', '#FFD98A', '#5fd6a4', '#ffffff'];
  for (let i = 0; i < 22; i++) {
    const c = document.createElement('i');
    c.style.cssText = `position:absolute;z-index:4;left:${x}px;top:${y}px;width:3px;height:5px;border-radius:1px;background:${colores[i % 5]};pointer-events:none`;
    caja.append(c);
    const a = -Math.PI * (0.08 + 0.84 * Math.random()), v = 22 + Math.random() * 34, dx = Math.cos(a) * v * 1.5, dy = Math.sin(a) * v * 0.7;
    c.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${dx}px,${dy}px) rotate(200deg)`, opacity: 1, offset: 0.35, easing: 'ease-in' }, { transform: `translate(${dx * 1.25}px,${dy + 62}px) rotate(620deg)`, opacity: 0 }], { duration: 1100 + Math.random() * 400, easing: 'cubic-bezier(.1,.8,.3,1)' }).finished.then(() => c.remove(), () => c.remove());
  }
}

let vivo = null;
/** El muñeco sale de detrás de `wm`, baila y se va. `caja` es la pantalla que lo contiene. */
export function baila(caja, wm) {
  vivo?.quita();
  const b = caja.getBoundingClientRect(), r = wm.getBoundingClientRect();
  const ancho = ALTO * (430 / 436), suelo = r.top - b.top + r.height * 0.27; // la parte de arriba de las letras
  const centro = r.left - b.left + r.width * 0.56;
  const marco = document.createElement('div');
  marco.className = 'muneco';
  marco.style.cssText = `position:absolute;z-index:3;overflow:hidden;pointer-events:none;left:${centro - ancho / 2}px;top:${suelo - ALTO}px;width:${ancho}px;height:${ALTO}px`;
  marco.innerHTML = DIBUJO;
  const svg = marco.firstElementChild;
  svg.style.cssText = 'display:block;width:100%;height:100%;overflow:visible';
  caja.append(marco);
  const P = Object.fromEntries([...svg.querySelectorAll('[data-p]')].map((n) => [n.dataset.p, n]));
  const fin = PATADAS * COMPAS;
  let cuadro = 0, ultima = -1, lanzado = false;
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const inicio = performance.now();
  const yo = (vivo = { quita() { cancelAnimationFrame(cuadro); marco.remove(); if (vivo === yo) vivo = null; } });
  wm.closest('.scroll')?.addEventListener('scroll', yo.quita, { once: true, passive: true }); // el nombre se va con la lista
  const paso = (ahora) => {
    const t = Math.max(0, ahora - inicio - SALE), total = fin + FIESTA;
    if (quieto) { pose(P, 0, 1); cuadro = 0; setTimeout(yo.quita, 2500); return; }
    const entra = Math.min(1, Math.max(0, ahora - inicio) / SALE), sale = Math.max(0, (t - total) / SE_VA);
    if (sale >= 1) return yo.quita();
    const q = 1 - entra;
    svg.style.transform = `translateY(${(sale ? sale * sale : q * q * q) * 100}%)`;
    pose(P, t, suave(Math.min(1, Math.max(0, (t - fin) / 180))));
    // Cada vez que pisa, el nombre se hunde un pelín.
    const n = Math.floor(t / COMPAS);
    if (t > 0 && n !== ultima && t < total) {
      ultima = n;
      wm.animate([{ transform: 'none' }, { transform: 'translateY(1.5px) scaleY(.94)', offset: 0.3 }, { transform: 'none' }], { duration: 220, easing: 'ease-out' });
    }
    if (t >= fin + 120 && !lanzado) { lanzado = true; confeti(caja, centro, suelo - ALTO * 0.75); }
    cuadro = requestAnimationFrame(paso);
  };
  cuadro = requestAnimationFrame(paso);
}
