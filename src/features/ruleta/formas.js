// Las cinco ruletas. Cada una se dibuja en `e` con la gente `l` y sus papeletas `w`, y devuelve:
//   gira(i, { ms, vueltas })  la animación que acaba señalando a la persona `i`, que ya ha salido en el sorteo
//   reparte(pesos)            (opcional) redibuja los trozos mientras cambia la probabilidad
//   libra(i)                  en «Invitar», esa persona se ha librado
//   duelo(a, b)               (opcional) quedan dos
// `cx`: { anda, espera, tic, juega, para, ocupada, invita } del panel (ruleta.js). Elegidas por Luis el 24/12/2026: sale la de feria.
import { avatar, esc } from '../../ui/html.js?v=0.9.56';
import { porcentajes } from '../../domain/ruleta.js?v=0.9.56';
import { txt } from '../../lib/idioma.js?v=0.9.56';

const $ = (s, r) => r.querySelector(s);
const $$ = (s, r) => [...r.querySelectorAll(s)];
const VUELTA = 360;
const mod = (a, n) => ((a % n) + n) % n;
const frena = (p) => 1 - (1 - p) ** 4;
const corto = (m) => esc(m.nombre.length > 9 ? `${m.nombre.slice(0, 8)}…` : m.nombre);

/** Las caras en corro; con más de nueve, más pequeñas para que no se pisen. */
const corro = (l, r) => {
  const k = Math.min(1, 9 / l.length);
  return l.map((m, i) => {
    const [x, y] = punto(i, l.length, r);
    return `<div class="c-cara" style="transform:translate(${x}px,${y}px) scale(${k})"><div>${avatar(m, 44)}</div><span>${esc(m.nombre)}</span></div>`;
  }).join('');
};
function punto(i, n, r) {
  const a = (i / n) * Math.PI * 2 - Math.PI / 2;
  return [Math.cos(a) * r, Math.sin(a) * r];
}
const libraCara = (caras) => (i) => caras[i].classList.add('libre');

/** Girar con el dedo: sigue la mano y, si se suelta con ganas o solo se ha tocado, gira. */
function conDedo(el, escena, cx, lee, pon) {
  let c = null;
  el.classList.add('ru-dedo');
  const angulo = (ev) => {
    const r = escena.getBoundingClientRect();
    return (Math.atan2(ev.clientY - r.top - r.height / 2, ev.clientX - r.left - r.width / 2) * 180) / Math.PI;
  };
  el.addEventListener('pointerdown', (ev) => {
    if (cx.ocupada()) return;
    cx.para(); // si estaba girando, se queda donde está
    el.setPointerCapture(ev.pointerId);
    c = { a: angulo(ev), t: ev.timeStamp, v: 0, m: 0 };
  });
  el.addEventListener('pointermove', (ev) => {
    if (!c) return;
    const a = angulo(ev);
    const d = mod(a - c.a + 180, VUELTA) - 180;
    c.v = d / Math.max(1, ev.timeStamp - c.t);
    c.m += Math.abs(d);
    c.a = a;
    c.t = ev.timeStamp;
    pon(lee() + d);
  });
  el.addEventListener('pointerup', () => {
    const lanza = c && (c.m < 4 || (c.m > 25 && Math.abs(c.v) > 0.12));
    c = null;
    if (lanza) cx.juega();
  });
  el.addEventListener('click', (ev) => ev.stopPropagation()); // ya lo ha contado pointerup
  el.addEventListener('pointercancel', () => (c = null));
}

/** Los cuatro colores de los trozos (fondo y letra): sobrios en «Pagar», de fiesta en «Invitar». */
const TONOS = {
  paga: [['#8C9EFF', '#0B0C0F'], ['#F2F1EC', '#0B0C0F'], ['#4557C4', '#fff'], ['#C9D1FF', '#0B0C0F']],
  invita: [['#FF6E6E', '#0B0C0F'], ['#F2F1EC', '#0B0C0F'], ['#8C9EFF', '#0B0C0F'], ['#5FD4A8', '#0B0C0F']],
};

export const FORMAS = {
  feria(e, l, w, cx) {
    const tonos = TONOS[cx.invita ? 'invita' : 'paga'];
    // Si el último quedaría pegado a otro de su color (el primero), toma otro.
    const tono = (i, n) => tonos[n % 4 === 1 && i === n - 1 ? 2 : i % 4];
    const quedan = new Set(l.keys());
    const borde = (g, r = 160) => {
      const t = ((g - 90) * Math.PI) / 180;
      return `${160 + Math.cos(t) * r} ${160 + Math.sin(t) * r}`;
    };
    e.innerHTML = `<div class="f-disco"><svg viewBox="0 0 320 320" aria-hidden="true">${l.map(() => '<path/>').join('')}</svg>${l.map((m) => `<div class="f-cara"><div>${avatar(m, 44)}<span>${corto(m)}</span><small></small></div></div>`).join('')}</div>
      <div class="f-aro">${Array.from({ length: 24 }, (_, i) => `<i style="transform:rotate(${i * 15}deg) translateY(-166.5px)"></i>`).join('')}</div>
      <svg class="f-flecha" viewBox="0 -2 34 48" aria-hidden="true"><path d="M17 45L4 18A14 14 0 1 1 30 18Z"/><circle cx="17" cy="14" r="4.5"/></svg>
      <button class="f-boton" data-a="ru-juega" aria-label="${txt('Girar para jugar')}">TK</button>`;
    const disco = $('.f-disco', e);
    const flecha = $('.f-flecha', e);
    const trozos = $$('path', disco);
    const caras = $$('.f-cara', e);
    const pinta = (i, [fondo, letra]) => {
      trozos[i].style.fill = fondo;
      caras[i].style.color = letra;
    };
    const colorea = () => [...quedan].forEach((i, k) => pinta(i, tono(k, quedan.size)));
    colorea();
    let s = [];
    const reparte = (pesos) => {
      const total = pesos.reduce((a, x) => a + x, 0);
      const pc = porcentajes(pesos);
      let a = 0;
      s = pesos.map((x) => {
        const de = a;
        a += (x / total) * VUELTA;
        return { de, a, centro: (de + a) / 2 };
      });
      s.forEach((x, i) => {
        const ancho = x.a - x.de;
        const [cara, nombre, cifra] = caras[i].firstElementChild.children;
        // Un trozo entero (100 %) no se puede dibujar con un solo arco: se queda a un pelo de cerrar.
        trozos[i].setAttribute('d', `M160 160L${borde(x.de)}A160 160 0 ${ancho > 180 ? 1 : 0} 1 ${borde(Math.min(x.a, x.de + 359.99))}Z`);
        caras[i].style.transform = `rotate(${x.centro}deg)`;
        caras[i].style.opacity = Math.min(1, ancho / 14);
        cara.style.transform = `scale(${Math.min(1, ancho / 22)})`;
        nombre.style.opacity = Math.max(0, Math.min(1, (ancho - 28) / 6));
        cifra.style.opacity = Math.max(0, Math.min(1, (ancho - 16) / 6));
        cifra.textContent = txt('{x} %', { x: pc[i] });
      });
    };
    reparte(w);
    let g = 0;
    let ultimo = 0;
    const pon = (x) => {
      g = x;
      disco.style.transform = `rotate(${x}deg)`;
      const p = mod(-x, VUELTA);
      const i = s.findIndex((y) => p >= y.de && p < y.a);
      if (i === ultimo) return;
      ultimo = i;
      cx.tic();
      flecha.animate([{ transform: 'rotate(-24deg)' }, { transform: 'none' }], { duration: 170, easing: 'ease-out' });
    };
    conDedo(disco, e, cx, () => g, pon);
    return {
      reparte,
      // Su trozo se cierra solo al repartir; los que quedan cambian de color para que no haya dos iguales juntos.
      libra(i) {
        quedan.delete(i);
        colorea();
      },
      duelo(a, b) {
        pinta(a, tonos[0]);
        pinta(b, tonos[2]);
      },
      async gira(i, { ms = 5600, vueltas = 6 } = {}) {
        const de = g;
        const hueco = (s[i].a - s[i].de) * 0.36;
        const fin = de + vueltas * VUELTA + mod(-s[i].centro + (Math.random() * 2 - 1) * hueco - de, VUELTA);
        await cx.anda(ms, (p) => pon(de + (fin - de) * frena(p)));
      },
    };
  },

  foco(e, l, w, cx) {
    const estrellas = Array.from({ length: 46 }, (_, i) => `<i style="left:${mod(i * 61.8, 100)}%;top:${mod(i * 37.3, 100)}%;scale:${1 + (i % 3) * 0.5}"></i>`).join('');
    e.innerHTML = `<div class="corro foco">${estrellas}<div class="foco-haz"></div>${corro(l, 122)}<div class="foco-bom"></div></div>`;
    const haz = $('.foco-haz', e);
    const caras = $$('.c-cara', e);
    const n = l.length;
    let g = -90 + 180 / n;
    let ultimo = -1;
    const pon = (x) => {
      g = x;
      haz.style.transform = `rotate(${x}deg)`;
      let cerca = 0;
      let min = VUELTA;
      caras.forEach((c, i) => {
        const d = Math.abs(mod(x + 90 - (i / n) * VUELTA + 180, VUELTA) - 180);
        if (d < min) {
          min = d;
          cerca = i;
        }
        const luz = Math.max(0, 1 - d / 34);
        c.style.opacity = 0.4 + 0.6 * luz;
        c.firstElementChild.style.transform = `scale(${1 + 0.34 * luz})`;
      });
      if (cerca !== ultimo) {
        ultimo = cerca;
        cx.tic();
      }
    };
    pon(g);
    return {
      libra: libraCara(caras),
      async gira(i, { ms = 5200, vueltas = 5 } = {}) {
        const de = g;
        const fin = de + vueltas * VUELTA + mod((i / n) * VUELTA - 90 - de, VUELTA);
        await cx.anda(ms, (p) => pon(de + (fin - de) * frena(p)));
      },
    };
  },

  botella(e, l, w, cx) {
    e.innerHTML = `<div class="corro mesa">${corro(l, 122)}<svg class="botella" viewBox="0 0 46 166" aria-hidden="true"><path d="M17 4h12v36c0 12 12 15 12 32v82a8 8 0 0 1-8 8H13a8 8 0 0 1-8-8V72c0-17 12-20 12-32Z" fill="#8C9EFF"/><path d="M11 74c0-14 9-18 11-28v112h-8a3 3 0 0 1-3-3Z" fill="#fff" opacity=".28"/><rect x="15" y="1" width="16" height="13" rx="3" fill="#F2F1EC"/><rect x="5" y="88" width="36" height="42" fill="#F2F1EC"/><text x="23" y="116" text-anchor="middle">T<tspan>K</tspan></text></svg></div>`;
    const botella = $('.botella', e);
    const caras = $$('.c-cara', e);
    const n = l.length;
    let g = 180 / n;
    let ultimo = -1;
    const pon = (x) => {
      g = x;
      botella.style.transform = `rotate(${x}deg)`;
      const i = Math.round(mod(x, VUELTA) / (VUELTA / n)) % n;
      if (i === ultimo) return;
      ultimo = i;
      cx.tic();
    };
    pon(g);
    conDedo(botella, e, cx, () => g, pon);
    return {
      libra: libraCara(caras),
      async gira(i, { ms = 4800, vueltas = 5 } = {}) {
        const de = g;
        const fin = de + vueltas * VUELTA + mod((i / n) * VUELTA - de, VUELTA);
        // Al final se balancea un poco antes de quedarse quieta.
        await cx.anda(ms, (p) => pon(de + (fin - de) * frena(p) + (p > 0.8 ? Math.sin((p - 0.8) * 62) * 35 * (1 - p) : 0)));
        await caras[i].firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(1.5)' }, { transform: 'none' }], { duration: 420 }).finished.catch(() => {});
      },
    };
  },

  tragaperras(e, l, w, cx) {
    const PASOS = 9; // veces que se repite la tira
    const ALTO = 71;
    e.innerHTML = `<div class="tp"><b class="tp-n">${cx.invita ? txt('INVITA…') : txt('PAGA…')}</b><div class="tp-v"><div class="tp-t"></div><div class="tp-l"></div></div></div><button class="tp-p" data-a="ru-juega" aria-label="${txt('Tirar de la palanca para jugar')}"><b></b></button>`;
    const tira = $('.tp-t', e);
    const medio = $('.tp-v', e).clientHeight / 2 - ALTO / 2;
    let quedan = l.map((_, i) => i);
    let y = 0;
    let ultimo = 0;
    const pon = (x) => {
      y = x;
      tira.style.transform = `translateY(${medio - x * ALTO}px)`;
      if (Math.round(x) === ultimo) return;
      ultimo = Math.round(x);
      cx.tic();
    };
    const llena = () => {
      tira.innerHTML = Array.from({ length: PASOS * quedan.length }, (_, i) => l[quedan[i % quedan.length]]).map((m) => `<div class="tp-f">${avatar(m, 44)}<span>${esc(m.nombre)}</span></div>`).join('');
      pon(quedan.length);
    };
    llena();
    return {
      libra(i) {
        quedan = quedan.filter((x) => x !== i);
        llena();
      },
      async gira(i, { ms = 4600, vueltas = PASOS - 2 } = {}) {
        const n = quedan.length;
        $('.tp-p b', e).animate([{ transform: 'none' }, { transform: 'scaleY(-.55)', offset: 0.35 }, { transform: 'none' }], { duration: 620, easing: 'ease-in-out' });
        await cx.espera(180);
        const de = n + mod(Math.round(y), n);
        const fin = n * Math.min(PASOS - 2, vueltas + 2) + quedan.indexOf(i);
        await cx.anda(ms, (p) => pon(de + (fin - de) * frena(Math.min(1, p / 0.94)) + (p > 0.94 ? Math.sin(((p - 0.94) / 0.06) * Math.PI) * 0.14 : 0)));
        $('.tp-l', e).animate([{ background: '#8c9eff00' }, { background: '#8c9eff66' }, { background: '#8c9eff00' }], { duration: 300, iterations: 2 });
        await cx.espera(450);
      },
    };
  },

  cuenta(e, l, w, cx) {
    const n = l.length;
    const R = 128;
    e.innerHTML = `<div class="corro cuenta">${corro(l, R)}<div class="papel"><svg viewBox="0 0 58 76" aria-hidden="true"><path d="M3 2h52v70l-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5-6.5 5-6.5-5L3 72Z" fill="#F2F1EC"/><path d="M12 14h22M12 24h30M12 34h26" stroke="#0B0C0F" stroke-opacity=".3" stroke-width="3" stroke-linecap="round"/><text x="29" y="60" text-anchor="middle">€€€</text></svg></div></div>`;
    const caras = $$('.c-cara', e);
    const papel = $('.papel', e);
    const fuera = new Set();
    let en = -1;
    let desde = [0, 0];
    const pon = (x, y, z, r) => (papel.style.transform = `translate(${x}px,${y}px) scale(${z}) rotate(${r}deg)`);
    const siguiente = (i) => {
      do i = (i + 1) % n; while (fuera.has(i));
      return i;
    };
    pon(0, 0, 1, -6);
    return {
      libra(i) {
        fuera.add(i);
        caras[i].classList.add('libre');
      },
      async gira(i, { ms = 5000, vueltas } = {}) {
        // El camino: tantas vueltas como quepan y, después, hasta quien ha salido.
        const quedan = n - fuera.size;
        const camino = [];
        let k = en;
        const minimo = quedan * (vueltas ? Math.min(vueltas, 3) : quedan < 5 ? 5 : 3);
        do camino.push((k = siguiente(k))); while (camino.length < minimo || k !== i);
        const tiempos = camino.map((_, j) => 0.2 + ((j + 1) / camino.length) ** 5);
        const total = tiempos.reduce((a, x) => a + x, 0);
        for (const [j, x] of camino.entries()) {
          en = x;
          const [px, py] = punto(x, n, R);
          const [ax, ay] = desde;
          const lado = j % 2 ? 1 : -1;
          await cx.anda((tiempos[j] / total) * ms, (t) => {
            const sube = Math.sin(t * Math.PI);
            pon(ax + (px - ax) * t, ay + (py - 12 - ay) * t - sube * 34, 0.86 + sube * 0.3, lado * (t - 0.5) * 34);
          });
          cx.tic();
          desde = [px, py - 12];
          caras[x].firstElementChild.animate([{ transform: 'none' }, { transform: 'scale(1.18,.78)' }, { transform: 'none' }], { duration: 230 });
        }
        await cx.anda(500, (t) => pon(desde[0] + Math.sin(t * 40) * 5 * (1 - t), desde[1], 0.86 + t * 0.3, Math.sin(t * 34) * 9 * (1 - t)));
      },
    };
  },
};
