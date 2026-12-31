// Las demás (SPEC 3.32): una caja de medicinas, un panel de aeropuerto, un cartel de cine y un cuadro.
import { LADO, C, SIS, SERIF, may, lienzo, grano, luz, foco, hoja, fuente, pon, parrafo, logo, retrato } from './pincel.js?v=0.9.58';
import { txt } from '../../../lib/idioma.js?v=0.9.58';

export const medicina = {
  // Un remedio de una sola toma contra la culpa de deber dinero.
  id: 'medicina', nombre: txt('Pagaprofeno'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#F6C5BE', '#F6DDD6', '#F2F1EC'], 0, 0, 0, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.fillStyle = luz(ctx, ['#EFE9E1', '#DCCFC8'], 0, 742, 0, LADO);
    ctx.fillRect(0, 742, LADO, 338);
    ctx.fillStyle = luz(ctx, ['rgb(160 96 86 / .20)', 'rgb(160 96 86 / 0)'], 0, 742, 0, 800);
    ctx.fillRect(0, 742, LADO, 58);
    foco(ctx, 240, 80, 800, 'rgb(255 255 255 / .6)', 'rgb(255 255 255 / 0)');
    grano(ctx, 0.12);
    // Sombra de la caja en la mesa
    ctx.save();
    ctx.translate(600, 872);
    ctx.scale(1, 0.12);
    foco(ctx, 0, 0, 560, 'rgb(70 30 26 / .62)', 'rgb(70 30 26 / 0)', 'rgb(70 30 26 / .34)');
    ctx.restore();
    const W = 800, H = 560;
    // Cada cara de la caja, torcida para que haga perspectiva
    const cara = (a, b, c, e, x, y, w, h, dibuja) => {
      ctx.save();
      ctx.transform(a, b, c, e, x, y);
      ctx.beginPath();
      ctx.rect(0, 0, w, h);
      ctx.clip();
      dibuja(w, h);
      ctx.restore();
    };
    cara(1, 0.05, 0.8, -0.36, 96, 300, W, 130, (w, h) => { // tapa
      ctx.fillStyle = luz(ctx, ['#F3EDE8', '#fff'], 0, 0, 0, h);
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.coral;
      ctx.fillRect(w - 181, 0, 181, h);
    });
    cara(0.8, -0.36, 0, 1, 896, 340, 130, H, (w, h) => { // costado
      ctx.fillStyle = luz(ctx, ['#D9CCC5', '#C6B5AD'], 0, 0, w, 0);
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = 'rgb(150 50 48 / .85)';
      ctx.fillRect(0, h - 150, w, 150);
      ctx.save();
      ctx.translate(w / 2 + 14, h / 2 - 60);
      ctx.rotate(Math.PI / 2);
      pon(ctx, txt('Pagaprofeno'), 0, 0, { peso: 800, tam: 50, color: '#5b4a45' });
      ctx.restore();
    });
    cara(1, 0.05, 0, 1, 96, 300, W, H, (w, h) => {
      ctx.fillStyle = '#FEFDFB';
      ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = C.coral;
      ctx.fillRect(0, h - 150, w, 150);
      ctx.beginPath();
      ctx.moveTo(w, 0);
      ctx.lineTo(w, h - 150);
      ctx.lineTo(w - 90, h - 150);
      ctx.arc(w + 60, h - 330, 330, Math.PI * 0.74, Math.PI * 1.36);
      ctx.lineTo(w, 0);
      ctx.fill();
      pon(ctx, txt('Pagaprofeno'), 42, 138, { peso: 800, tam: 104, lado: 'left', aire: -0.06, ancho: 590 });
      pon(ctx, txt('devolutina de efecto inmediato'), 48, 204, { peso: 500, tam: 30, familia: SIS, lado: 'left', color: '#60656E' });
      pon(ctx, d.importe, 42, 318, { peso: 800, tam: 104, lado: 'left', color: C.rojo, aire: -0.05, ancho: 455 });
      parrafo(ctx, txt('Alivia los «mañana te lo paso».'), 48, 372, { peso: 600, tam: 28, familia: SIS, ancho: 480, max: 1 });
      pon(ctx, txt('1 toma'), 40, h - 82, { peso: 800, tam: 56, lado: 'left', aire: -0.03 });
      pon(ctx, txt('por el móvil, sin agua'), 42, h - 38, { peso: 600, tam: 28, familia: SIS, lado: 'left' });
      pon(ctx, txt('Para {nombre}', d.quien), w - 40, h - 88, { peso: 700, tam: 36, lado: 'right', ancho: 400 });
      pon(ctx, txt('Lo receta {nombre}', d.cobrador), w - 40, h - 42, { peso: 600, tam: 28, familia: SIS, lado: 'right', ancho: 400 });
      ctx.save();
      ctx.translate(w - 104, 236);
      ctx.fillStyle = '#fff';
      ctx.rotate(-0.6);
      ctx.beginPath();
      ctx.roundRect(-82, -34, 164, 68, 34);
      ctx.fill();
      ctx.fillStyle = C.noche;
      ctx.beginPath();
      ctx.roundRect(0, -34, 82, 68, [0, 34, 34, 0]);
      ctx.fill();
      ctx.restore();
      ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .35)', 'rgb(255 255 255 / 0)', 'rgb(80 20 20 / .07)'], 0, 0, w, h);
      ctx.fillRect(0, 0, w, h);
    });
    // El blíster, con una sola cápsula
    ctx.save();
    ctx.translate(330, 948);
    ctx.transform(1, -0.03, -0.42, 0.62, 0, 0);
    ctx.save();
    ctx.shadowColor = 'rgb(70 30 26 / .5)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 18;
    ctx.fillStyle = luz(ctx, ['#F4F4F6', '#B9BCC6', '#EDEEF2', '#A7ABB8', '#DADCE4'], -230, -90, 230, 90);
    ctx.beginPath();
    ctx.roundRect(-250, -92, 500, 184, 22);
    ctx.fill();
    ctx.restore();
    for (let i = 0; i < 3; i++) {
      const x = -150 + i * 150, llena = i === 1;
      ctx.fillStyle = llena ? luz(ctx, ['#fff', '#d8dae2'], x, -40, x, 44) : luz(ctx, ['#8d92a1', '#c9ccd6'], x, -40, x, 44);
      ctx.beginPath();
      ctx.ellipse(x, 0, 58, 44, 0, 0, 7);
      ctx.fill();
      if (llena) {
        ctx.fillStyle = C.coral;
        ctx.beginPath();
        ctx.roundRect(x - 44, -27, 46, 48, [24, 0, 0, 24]);
        ctx.fill();
        ctx.fillStyle = '#fff';
        ctx.beginPath();
        ctx.roundRect(x + 2, -27, 44, 48, [0, 24, 24, 0]);
        ctx.fill();
        ctx.fillStyle = 'rgb(255 255 255 / .7)';
        ctx.fillRect(x - 30, -20, 58, 7);
      }
    }
    ctx.restore();
    logo(ctx, 1010, 1032, 34, { lado: 'right' });
  },
};

export const aeropuerto = {
  // Todo salió a su hora menos el dinero, que sigue con retraso.
  id: 'aeropuerto', nombre: txt('Panel del aeropuerto'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#23262E', '#0B0C0F'], 0, 0, 0, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    foco(ctx, 540, -120, 760, 'rgb(242 241 236 / .22)', 'rgb(242 241 236 / 0)');
    /** Una fila de paletas: cada letra partida por la mitad, con su bisagra. */
    const fila = (s, x, y, ancho, casillas, alto, color, lado = 'left') => {
      const a = ancho / casillas, l = [...s].slice(0, casillas), sobra = casillas - l.length, d0 = lado === 'right' ? sobra : lado === 'center' ? Math.floor(sobra / 2) : 0;
      for (let i = 0; i < casillas; i++) {
        const cx = x + i * a, c = l[i - d0] ?? ' ';
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(cx + 2, y, a - 4, alto, Math.min(8, a * 0.12));
        ctx.fillStyle = luz(ctx, ['#2B2E36', '#1D1F26', '#14161B', '#1C1E25'], 0, y, 0, y + alto);
        ctx.fill();
        ctx.clip();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = color;
        let t = alto * 0.74;
        ctx.font = fuente(700, t, SIS);
        const m = ctx.measureText(c).width;
        if (m > a - 8) ctx.font = fuente(700, (t *= (a - 8) / m), SIS);
        ctx.fillText(c, cx + a / 2, y + alto / 2 + t * 0.36);
        ctx.fillStyle = 'rgb(0 0 0 / .20)';
        ctx.fillRect(cx, y + alto / 2, a, alto / 2);
        ctx.fillStyle = 'rgb(0 0 0 / .85)';
        ctx.fillRect(cx, y + alto / 2 - 1.5, a, 3);
        ctx.fillStyle = 'rgb(255 255 255 / .09)';
        ctx.fillRect(cx, y + alto / 2 + 1.5, a, 1.5);
        ctx.restore();
      }
    };
    const M = 62, A = LADO - 2 * M;
    pon(ctx, txt('Salidas'), M, 128, { peso: 700, tam: 66, color: '#F2F1EC', lado: 'left', aire: -0.03 });
    logo(ctx, LADO - M, 122, 40, { claro: true, lado: 'right' });
    const claro = '#F2F1EC';
    // Palabras enteras: «CENA DE NA» no es un destino
    const entera = (s, n) => {
      let q = '';
      for (const p of s.split(' ')) {
        if ([...`${q} ${p}`.trim()].length > n) break;
        q = `${q} ${p}`.trim();
      }
      return (q || [...s].slice(0, n).join('')).replace(/( (DE|DEL|LA|EL|LOS|LAS|EN|Y|A|CON|OF|THE|AND|IN|TO|AT|FOR))+$/, '');
    };
    [[may(txt('Amigos')), may(txt('A bordo'))], [entera(may(d.grupo.split(/\s+[·|–—-]\s+/)[0]), 10), may(txt('A su hora'))], [may(txt('Excusas')), may(txt('Puntuales'))]].forEach(([a, b], i) => {
      const y = 184 + i * 96;
      fila(a, M, y, A * 0.52 - 12, 10, 78, claro);
      fila(b, M + A * 0.52 + 12, y, A * 0.48 - 12, 9, 78, '#9BA8F5');
    });
    const cifra = d.importe.replace(/ /g, ' '), n = Math.max(7, [...cifra].length);
    fila(cifra, M, 500, A, n, Math.min(230, (A / n) * 1.62), C.coral, 'center');
    const y = 500 + Math.min(230, (A / n) * 1.62) + 26;
    const para = may(txt('A {nombre}', { nombre: entera(may(d.cobrador.nombre), 16) })), np = Math.max(12, Math.min(18, [...para].length));
    fila(para, M, y, A, np, 84, claro, 'center');
    const ret = may(d.dias ? txt('Retraso {cuanto}', d) : txt('Embarca hoy'));
    fila(ret, M, y + 102, A, Math.max(15, [...ret].length), 84, C.coral, 'center');
    pon(ctx, txt('Última llamada para {nombre}', d.quien), M, 1022, { peso: 500, tam: 32, familia: SIS, color: 'rgb(242 241 236 / .72)', lado: 'left', ancho: 900 });
    ctx.save();
    ctx.globalCompositeOperation = 'screen';
    ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .07)', 'rgb(255 255 255 / 0)', 'rgb(255 255 255 / 0)'], 0, 0, LADO, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.restore();
    grano(ctx, 0.14);
  },
};

export const cine = {
  // Una historia de suspense: ¿pagará?
  id: 'cine', nombre: txt('Cartel de cine'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, d.quien.foto ? ['#7A2430', '#C94A4A', '#FF6E6E', '#FF9A86', '#F7A98F'] : ['#120A10', '#3D1420', '#A33A3C', '#FF6E6E', '#F7A98F'], 0, 0, 0, 780);
    ctx.fillRect(0, 0, LADO, LADO);
    if (d.quien.foto) { // la foto, en puntos de imprenta
      const n = 118, c = lienzo(n, n), x = c.getContext('2d', { willReadFrequently: true });
      retrato(x, d.quien, 0, 0, n, n);
      const p = x.getImageData(0, 0, n, n).data, k = LADO / n, g = new Float32Array(n * n);
      for (let i = 0; i < g.length; i++) g[i] = (p[i * 4] * 0.3 + p[i * 4 + 1] * 0.59 + p[i * 4 + 2] * 0.11) / 255;
      const orden = [...g].sort((a, b) => a - b), bajo = orden[Math.floor(g.length * 0.04)], alto = orden[Math.floor(g.length * 0.94)]; // contraste, sea como sea la foto
      ctx.fillStyle = '#140A12';
      ctx.beginPath();
      for (let j = 0; j < n; j++) for (let i = -1; i <= n; i++) { // una fila de más a cada lado, para no dejar rendija
        const v = i < 0 || i >= n ? 0 : Math.min(1, Math.max(0, (g[j * n + i] - bajo) / Math.max(0.12, alto - bajo)));
        const orilla = Math.max(0, 1 - Math.min(i, n - 1 - i, j + 4) / 20) * 0.75; // se oscurece hacia los bordes
        const t = k * 0.76 * Math.sqrt(Math.min(1, 1 - v * 0.97 + orilla));
        if (t < 0.7) continue;
        const cx = (i + (j % 2) * 0.5) * k, cy = j * k * 0.86;
        ctx.moveTo(cx + t, cy);
        ctx.arc(cx, cy, t, 0, 7);
      }
      ctx.fill();
    } else { // sin foto: el sol se pone sobre la deuda, y es una moneda
      foco(ctx, 540, 400, 560, 'rgb(255 226 190 / .55)', 'rgb(255 226 190 / 0)');
      ctx.save();
      ctx.beginPath();
      ctx.arc(540, 400, 250, 0, 7);
      ctx.fillStyle = luz(ctx, ['#FFF0D2', '#FFC58E', '#FF8A76'], 0, 150, 0, 650);
      ctx.fill();
      ctx.clip();
      ctx.lineWidth = 12;
      ctx.strokeStyle = 'rgb(163 58 60 / .38)';
      ctx.beginPath();
      ctx.arc(540, 400, 214, 0, 7);
      ctx.stroke();
      ctx.restore();
      pon(ctx, d.simbolo, 540, 494, { peso: 800, tam: 270, color: 'rgb(163 58 60 / .5)', ancho: 330 });
      // Alguien pequeño que se va con el dinero
      ctx.save();
      ctx.translate(540, 612);
      ctx.fillStyle = '#140A12';
      ctx.beginPath();
      ctx.arc(0, -104, 13, 0, 7);
      ctx.fill();
      ctx.fill(new Path2D('M-15 -88 C-8 -94 8 -94 15 -88 L18 -44 L11 -42 L9 0 L2 0 L0 -38 L-4 0 L-11 0 L-11 -42 L-17 -44 Z'));
      ctx.beginPath();
      ctx.roundRect(15, -52, 26, 20, 3);
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = luz(ctx, ['rgb(16 8 14 / 0)', 'rgb(16 8 14 / .96)', '#0D070C'], 0, 520, 0, 760);
    ctx.fillRect(0, 520, LADO, 560);
    if (!d.quien.foto) {
      ctx.fillStyle = '#0D070C';
      ctx.beginPath();
      ctx.moveTo(0, 640);
      ctx.bezierCurveTo(300, 600, 760, 604, LADO, 650);
      ctx.lineTo(LADO, LADO);
      ctx.lineTo(0, LADO);
      ctx.fill();
    }
    pon(ctx, txt('De quien te trajo «Mañana te lo paso»'), 540, 72, { peso: 600, tam: 33, color: '#FBEDE6', ancho: 960 });
    pon(ctx, may(d.quien.nombre), 540, 676, { peso: 600, tam: 46, color: '#FBEDE6', aire: 0.42, ancho: 900 });
    pon(ctx, d.importe, 540, 862, { peso: 800, tam: 208, color: '#fff', ancho: 980, aire: -0.06 });
    pon(ctx, txt('Basada en hechos reales'), 540, 942, { peso: 600, tam: 36, color: C.coral, ancho: 900 });
    ctx.save();
    ctx.translate(540, 1000);
    ctx.scale(0.62, 1.12);
    pon(ctx, [txt('Producida por {cobra}', d), txt('Guion de {deudor}', d), txt('Rodada en {grupo}', d)].map(may).join('   '), 0, 0, { peso: 500, tam: 31, familia: SIS, color: 'rgb(251 237 230 / .72)', ancho: 1560, aire: 0.05 });
    ctx.restore();
    pon(ctx, d.dias ? txt('{cuanto} en cartel', d) : txt('Estreno hoy'), 60, 1050, { peso: 600, tam: 27, familia: SIS, color: 'rgb(251 237 230 / .72)', lado: 'left' });
    logo(ctx, 1020, 1050, 30, { claro: true, lado: 'right' });
    grano(ctx, 0.2);
  },
};

export const museo = {
  // En un museo, «en préstamo» también quiere decir que hay que devolverlo.
  id: 'museo', nombre: txt('Obra en préstamo'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#3A3654', '#4A4569', '#3A3654'], 0, 0, LADO, 0);
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.save(); // la luz del foco sobre la pared
    ctx.translate(400, 330);
    ctx.scale(1, 1.15);
    foco(ctx, 0, 0, 760, 'rgb(255 236 204 / .55)', 'rgb(255 236 204 / 0)', 'rgb(255 226 196 / .17)');
    ctx.restore();
    ctx.fillStyle = luz(ctx, ['rgb(10 8 24 / 0)', 'rgb(10 8 24 / .55)'], 0, 620, 0, LADO);
    ctx.fillRect(0, 620, LADO, 460);
    grano(ctx, 0.16);
    grano(ctx, 0.12, 0, 0, LADO, LADO, 5, 'soft-light');
    // El marco: molduras, cada una con su luz
    const X = 400, Y = 520, W = 600, H = 760;
    ctx.save();
    ctx.shadowColor = 'rgb(6 4 18 / .75)';
    ctx.shadowBlur = 70;
    ctx.shadowOffsetX = 26;
    ctx.shadowOffsetY = 46;
    ctx.fillStyle = '#6b4a17';
    ctx.fillRect(X - W / 2, Y - H / 2, W, H);
    ctx.restore();
    const capas = [[0, 14, ['#F3D58C', '#B98529', '#6A4714']], [14, 34, ['#8E631F', '#E8C06A', '#FBE8B0']], [48, 10, ['#54370F', '#8A5F1C', '#54370F']], [58, 22, ['#FBE8B0', '#CB9838', '#7B5418']], [80, 8, ['#3A250A', '#5a3b10', '#8A5F1C']]];
    for (const [m, g, col] of capas) {
      const x = X - W / 2 + m, y = Y - H / 2 + m, w = W - 2 * m, h = H - 2 * m;
      const lados = [[[x, y], [x + w, y], [x + w - g, y + g], [x + g, y + g], col], [[x, y], [x + g, y + g], [x + g, y + h - g], [x, y + h], col], [[x + w, y], [x + w, y + h], [x + w - g, y + h - g], [x + w - g, y + g], [...col].reverse()], [[x, y + h], [x + g, y + h - g], [x + w - g, y + h - g], [x + w, y + h], [...col].reverse()]];
      lados.forEach(([a, b, c, e, cc], i) => {
        const p = i === 0 ? [0, y, 0, y + g] : i === 1 ? [x, 0, x + g, 0] : i === 2 ? [x + w - g, 0, x + w, 0] : [0, y + h - g, 0, y + h];
        ctx.fillStyle = luz(ctx, cc, ...p);
        ctx.beginPath();
        ctx.moveTo(...a);
        for (const q of [b, c, e]) ctx.lineTo(...q);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = `rgb(20 8 0 / ${[0, 0.06, 0.24, 0.34][i]})`;
        ctx.fill();
      });
    }
    ctx.save(); // talla del marco
    for (let i = 0; i < 26; i++) for (const s of [0, 1]) {
      const x = X - W / 2 + 40 + i * 20.8, y = s ? Y + H / 2 - 31 : Y - H / 2 + 31;
      foco(ctx, x, y, 10, `rgb(255 240 190 / ${s ? 0.25 : 0.55})`, 'rgb(255 240 190 / 0)');
      foco(ctx, x + 6, y + 6, 8, 'rgb(60 34 4 / .5)', 'rgb(60 34 4 / 0)');
    }
    for (let i = 1; i < 34; i++) for (const s of [0, 1]) {
      const y = Y - H / 2 + 40 + i * 20.8, x = s ? X + W / 2 - 31 : X - W / 2 + 31;
      foco(ctx, x, y, 10, `rgb(255 240 190 / ${s ? 0.25 : 0.5})`, 'rgb(255 240 190 / 0)');
      foco(ctx, x + 6, y + 6, 8, 'rgb(60 34 4 / .5)', 'rgb(60 34 4 / 0)');
    }
    ctx.restore();
    const ix = X - W / 2 + 88, iy = Y - H / 2 + 88, iw = W - 176, ih = H - 176;
    ctx.save();
    ctx.beginPath();
    ctx.rect(ix, iy, iw, ih);
    ctx.clip();
    retrato(ctx, d.quien, ix, iy, iw, ih);
    ctx.globalCompositeOperation = 'soft-light'; // barniz viejo
    ctx.fillStyle = '#C98A3C';
    ctx.globalAlpha = 0.55;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    const v = ctx.createRadialGradient(X, Y - 40, 120, X, Y, 460);
    v.addColorStop(0, 'rgb(20 10 4 / 0)');
    v.addColorStop(1, 'rgb(20 10 4 / .72)');
    ctx.fillStyle = v;
    ctx.fillRect(ix, iy, iw, ih);
    ctx.fillStyle = 'rgb(255 255 255 / .035)'; // la trama del lienzo
    for (let y = iy; y < iy + ih; y += 4) ctx.fillRect(ix, y, iw, 1.5);
    ctx.fillStyle = 'rgb(0 0 0 / .06)';
    for (let x = ix; x < ix + iw; x += 4) ctx.fillRect(x, iy, 1.5, ih);
    grano(ctx, 0.3, ix, iy, iw, ih, 3, 'soft-light');
    ctx.fillStyle = luz(ctx, ['rgb(0 0 0 / .55)', 'rgb(0 0 0 / 0)'], 0, iy, 0, iy + 26);
    ctx.fillRect(ix, iy, iw, 26);
    ctx.fillStyle = luz(ctx, ['rgb(0 0 0 / .45)', 'rgb(0 0 0 / 0)'], ix, 0, ix + 22, 0);
    ctx.fillRect(ix, iy, 22, ih);
    ctx.restore();
    // La cartela
    hoja(ctx, { x: 892, y: 668, w: 316, h: 452, color: '#FBFAF6', arruga: 0.1, sombra: 0.8 }, () => {
      const x = -130;
      pon(ctx, d.quien.nombre, x, -164, { peso: 800, tam: 40, lado: 'left', ancho: 260 });
      pon(ctx, txt('«Mañana te lo paso»'), x, -122, { peso: 500, tam: 27, familia: SERIF, lado: 'left', ancho: 260 });
      pon(ctx, txt('{anio}. Promesa sobre móvil', d), x, -86, { peso: 400, tam: 23, familia: SIS, lado: 'left', ancho: 260, color: '#60656E' });
      pon(ctx, d.importe, x, 8, { peso: 800, tam: 66, lado: 'left', ancho: 262, aire: -0.05, color: C.rojo });
      let y = parrafo(ctx, d.dias ? txt('En préstamo. Reclamada hace {cuanto}.', d) : txt('En préstamo.'), x, 60, { peso: 600, tam: 25, ancho: 262, max: 2 });
      y = parrafo(ctx, txt('Pertenece a la colección de {nombre}.', d.cobrador), x, y + 36, { peso: 400, tam: 23, ancho: 262, max: 2, color: '#3b3f47' });
      logo(ctx, x, 198, 24);
    });
  },
};
