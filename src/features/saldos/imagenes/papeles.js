// Las de papel (SPEC 3.32): un paquete, un rasca, un cartel de farola, una entrada y una multa.
import { LADO, C, SORA, SIS, MONO, may, azar, lienzo, grano, luz, foco, rect, hoja, doblez, fuente, pon, parrafo, logo, sello, barras, cinta } from './pincel.js?v=0.9.56';
import { txt, enIngles } from '../../../lib/idioma.js?v=0.9.56';

export const paquete = {
  // El dinero es un paquete que se fue a su casa y no ha vuelto.
  id: 'paquete', nombre: txt('Devolver al remitente'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#D2A877', '#BF915F', '#A2764A'], 0, 0, LADO, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    for (let y = 0; y < LADO; y += 9) { // el canal del cartón, que se adivina
      ctx.fillStyle = `rgb(60 32 8 / ${0.035 + 0.02 * Math.sin(y * 0.7)})`;
      ctx.fillRect(0, y, LADO, 4);
    }
    grano(ctx, 0.34, 0, 0, LADO, LADO, 7, 'soft-light');
    grano(ctx, 0.42, 0, 0, LADO, LADO, 1.4, 'soft-light');
    // Las solapas y la cinta de embalar
    ctx.fillStyle = 'rgb(50 26 6 / .55)';
    ctx.fillRect(538, 0, 4, LADO);
    ctx.save();
    ctx.shadowColor = 'rgb(40 20 0 / .35)';
    ctx.shadowBlur = 10;
    ctx.fillStyle = 'rgb(214 178 126 / .62)';
    ctx.fillRect(430, 0, 220, LADO);
    ctx.restore();
    ctx.fillStyle = luz(ctx, ['rgb(255 255 255 / .05)', 'rgb(255 246 224 / .42)', 'rgb(255 255 255 / .04)', 'rgb(255 246 224 / .16)', 'rgb(255 255 255 / 0)'], 430, 0, 650, 60);
    ctx.fillRect(430, 0, 220, LADO);
    hoja(ctx, { x: 540, y: 566, w: 850, h: 690, giro: -2.4, color: '#FCFBF8', arruga: 0.35, forma: rect(850, 690, 12) }, () => {
      const x0 = -385, x1 = 385;
      logo(ctx, x0, -272, 40);
      pon(ctx, may(txt('Envíos entre amigos')), x1, -274, { peso: 700, tam: 22, familia: SIS, lado: 'right', aire: 0.06 });
      const raya = (y, g = 3) => { ctx.fillStyle = C.noche; ctx.fillRect(x0, y, x1 - x0, g); };
      raya(-246, 5);
      for (const [x, k, v] of [[x0, txt('Sale de'), d.cobrador.nombre], [18, txt('Destino'), d.quien.nombre]]) {
        pon(ctx, k, x, -204, { peso: 500, tam: 24, familia: SIS, lado: 'left', color: '#60656E' });
        pon(ctx, v, x, -152, { peso: 700, tam: 46, lado: 'left', ancho: 350 });
      }
      ctx.fillRect(-8, -246, 3, 122);
      raya(-124);
      pon(ctx, txt('Contenido'), x0, -80, { peso: 500, tam: 24, familia: SIS, lado: 'left', color: '#60656E' });
      pon(ctx, d.importe, x0 - 6, 58, { peso: 800, tam: 160, lado: 'left', ancho: 776, aire: -0.055 });
      raya(100);
      parrafo(ctx, d.dias ? txt('De «{grupo}». Reclamado hace {cuanto} y sigue sin volver.', d) : txt('Entregado en «{grupo}». Era solo un préstamo.', d), x0, 146, { tam: 29, ancho: 770, peso: 500, max: 1 });
      barras(ctx, x0, 204, 330, 82, 11);
      pon(ctx, `TK ${d.cifras} 0${d.dias}`, x0, 316, { peso: 500, tam: 21, familia: MONO, lado: 'left' });
      ctx.save();
      ctx.translate(190, 246);
      ctx.rotate(-0.09);
      sello(ctx, 460, 180, 0.34, (s) => {
        s.strokeStyle = s.fillStyle = '#D2403F';
        s.lineWidth = 9;
        s.beginPath();
        s.roundRect(-212, -72, 424, 144, 14);
        s.stroke();
        pon(s, may(txt('Devolver')), 0, -4, { peso: 800, tam: 66, color: '#D2403F', ancho: 380 });
        pon(s, may(txt('Al remitente')), 0, 46, { peso: 800, tam: 43, color: '#D2403F', ancho: 380 });
      });
      ctx.restore();
    });
    // Pegatina de frágil
    hoja(ctx, { x: 868, y: 152, w: 270, h: 150, giro: 7, color: '#E4504E', arruga: 0.3, forma: rect(270, 150, 10) }, () => {
      pon(ctx, may(txt('Frágil')), 0, -2, { peso: 800, tam: 60, color: '#fff', ancho: 230 });
      pon(ctx, txt('dentro va una amistad'), 0, 40, { peso: 600, tam: 22, familia: SIS, color: '#fff', ancho: 230 });
    });
  },
};

export const rasca = {
  // Le ha tocado algo: devolver el dinero.
  id: 'rasca', nombre: txt('Rasca y paga'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#F6A99F', '#F9CFC4', '#F2F1EC'], 0, 0, 500, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    foco(ctx, 220, 60, 900, 'rgb(255 255 255 / .5)', 'rgb(255 255 255 / 0)');
    grano(ctx, 0.12);
    const w = 860, h = 910;
    hoja(ctx, { x: 540, y: 532, w, h, giro: -3, color: '#FDFCF8', forma: rect(w, h, 26), arruga: 0.15 }, () => {
      ctx.fillStyle = luz(ctx, ['#8C9EFF', '#6E80F2'], 0, -h / 2, 0, -h / 2 + 300);
      ctx.fillRect(-w / 2, -h / 2, w, 292);
      ctx.save(); // rayos, como en los rascas de verdad
      ctx.beginPath();
      ctx.rect(-w / 2, -h / 2, w, 292);
      ctx.clip();
      ctx.fillStyle = 'rgb(255 255 255 / .13)';
      for (let i = 0; i < 24; i += 2) {
        ctx.beginPath();
        ctx.moveTo(0, -150);
        ctx.arc(0, -150, 900, (i * Math.PI) / 12, ((i + 1) * Math.PI) / 12);
        ctx.fill();
      }
      ctx.restore();
      pon(ctx, txt('Rasca y paga'), 0, -258, { peso: 800, tam: 124, ancho: 760, aire: -0.06 });
      pon(ctx, txt('Boleto de {nombre}', d.quien), 0, -196, { peso: 600, tam: 38, ancho: 740 });
      // Lo premiado, y encima la capa plateada ya rascada
      const pw = 760, ph = 316, py = 42;
      ctx.fillStyle = '#FFF1EC';
      ctx.fillRect(-pw / 2, py - ph / 2, pw, ph);
      ctx.fillStyle = 'rgb(210 64 63 / .10)';
      for (let y = 0; y < 8; y++) for (let x = 0; x < 20; x++) ctx.fillRect(-pw / 2 + 10 + x * 39 + (y % 2) * 18, py - ph / 2 + 14 + y * 40, 10, 10);
      pon(ctx, d.importe, 0, py + 58, { peso: 800, tam: 168, ancho: 690, color: C.rojo, aire: -0.055 });
      const c = lienzo(pw, ph), x = c.getContext('2d'), r = azar(8);
      x.fillStyle = luz(x, ['#D5D8E0', '#A9AEBB', '#E6E8EE', '#9FA4B2', '#CDD0D9'], 0, 0, pw, ph);
      x.fillRect(0, 0, pw, ph);
      x.fillStyle = 'rgb(90 96 112 / .55)';
      x.font = fuente(800, 34, SORA);
      for (let y = 0; y < 8; y++) for (let k = 0; k < 13; k++) x.fillText(k % 2 ? 'TK' : d.simbolo, 12 + k * 62 + (y % 2) * 30, 36 + y * 44);
      grano(x, 0.35, 0, 0, pw, ph, 1.5, 'overlay');
      x.globalCompositeOperation = 'destination-out';
      x.lineCap = x.lineJoin = 'round';
      for (let k = 0; k < 3; k++) { // pasadas de moneda, de lado a lado
        x.beginPath();
        for (let q = 0; q <= 15; q++) {
          const px = 46 + (q / 15) * (pw - 92) + (r() - 0.5) * 26, yy = q % 2 ? 62 + r() * 34 : ph - 62 - r() * 34;
          q ? x.lineTo(px, yy) : x.moveTo(px, yy);
        }
        x.lineWidth = 58 + r() * 12;
        x.stroke();
      }
      for (let k = 0; k < 90; k++) { // el borde, mordido
        const a = r() * 6.28, px = pw / 2 + Math.cos(a) * (pw / 2 - 30 - r() * 34), yy = ph / 2 + Math.sin(a) * (ph / 2 - 20 - r() * 26);
        x.beginPath();
        x.ellipse(px, yy, 4 + r() * 13, 3 + r() * 6, r() * 3, 0, 7);
        x.fill();
      }
      ctx.save();
      ctx.shadowColor = 'rgb(30 34 60 / .45)';
      ctx.shadowBlur = 5;
      ctx.shadowOffsetY = 2;
      ctx.drawImage(c, -pw / 2, py - ph / 2);
      ctx.restore();
      ctx.strokeStyle = '#8A90A0';
      ctx.lineWidth = 4;
      ctx.strokeRect(-pw / 2, py - ph / 2, pw, ph);
      pon(ctx, txt('Premio: devolvérselo a {nombre}', d.cobrador), 0, 284, { peso: 800, tam: 45, ancho: 720, aire: -0.03 });
      pon(ctx, d.dias ? txt('{cuanto} desde el primer aviso. Mejor hoy.', d) : txt('No caduca, pero mejor hoy.'), 0, 334, { peso: 500, tam: 32, familia: SIS, ancho: 640, color: '#3b3f47' });
      ctx.fillStyle = 'rgb(11 12 15 / .16)';
      ctx.fillRect(-380, 366, 760, 2.5);
      logo(ctx, -380, 418, 34);
      pon(ctx, txt('Nº {cifras}', d), 236, 416, { peso: 500, tam: 24, familia: SIS, lado: 'right', color: '#60656E', ancho: 300 });
    });
    const r = azar(33); // virutas
    for (let i = 0; i < 70; i++) {
      const x = 560 + (r() + r() - 1) * 430, y = 746 - (x - 540) * 0.052 + (r() + r() - 1) * 22, t = 2 + r() * 7;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(r() * 6);
      ctx.fillStyle = 'rgb(40 30 40 / .22)';
      ctx.fillRect(-t + 2, 3, 2 * t, t * 0.6);
      ctx.fillStyle = ['#A9AEBB', '#C9CCD6', '#8C92A1'][i % 3];
      ctx.fillRect(-t, 0, 2 * t, t * 0.6);
      ctx.restore();
    }
    // La moneda
    ctx.save();
    ctx.translate(948, 904);
    ctx.save();
    ctx.shadowColor = 'rgb(60 24 24 / .5)';
    ctx.shadowBlur = 34;
    ctx.shadowOffsetX = 10;
    ctx.shadowOffsetY = 20;
    ctx.fillStyle = '#A9AEBB';
    ctx.beginPath();
    ctx.arc(0, 0, 104, 0, 7);
    ctx.fill();
    ctx.restore();
    for (const [q, col] of [[104, ['#F5F6F9', '#9DA3B2', '#E4E6EC', '#7F8595']], [74, ['#F7E3A6', '#C99A3C', '#F3D68A', '#A87722']], [66, ['#D9AE52', '#F6E0A0', '#C3933A']]]) {
      ctx.fillStyle = luz(ctx, col, -q, -q, q, q);
      ctx.beginPath();
      ctx.arc(0, 0, q, 0, 7);
      ctx.fill();
    }
    pon(ctx, d.simbolo, 0, 32, { peso: 800, tam: 92, color: 'rgb(110 74 16 / .75)', ancho: 100 });
    ctx.restore();
  },
};

export const farola = {
  // No se busca a nadie: se buscan sus euros, que se perdieron en el viaje.
  id: 'farola', nombre: txt('Cartel de la farola'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#1B2036', '#3A3F63', '#7C6F86', '#C98F7C'], 0, 0, 0, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    const r = azar(44);
    for (let i = 0; i < 26; i++) { // la calle, desenfocada
      const x = r() * LADO, y = 420 + r() * 620, t = 26 + r() * 74, c = ['255 196 120', '255 140 120', '140 158 255', '255 232 190'][i % 4], a = 0.12 + r() * 0.26;
      const g = ctx.createRadialGradient(x, y, 0, x, y, t);
      g.addColorStop(0, `rgb(${c} / ${a})`);
      g.addColorStop(0.82, `rgb(${c} / ${a * 1.15})`);
      g.addColorStop(1, `rgb(${c} / 0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - t, y - t, 2 * t, 2 * t);
    }
    // El poste
    ctx.fillStyle = luz(ctx, ['#15171c', '#3d414b', '#7b7f8b', '#4a4e58', '#23262d', '#101216'], 270, 0, 810, 0);
    ctx.fillRect(270, 0, 540, LADO);
    grano(ctx, 0.34, 270, 0, 540, LADO, 3, 'soft-light');
    for (const [x, y, w, h, g] of [[330, 60, 150, 90, -8], [660, 30, 120, 60, 5], [700, 1010, 130, 90, -4]]) { // restos de otros carteles
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate((g * Math.PI) / 180);
      ctx.fillStyle = 'rgb(224 218 204 / .34)';
      ctx.fillRect(-w / 2, -h / 2, w, h);
      ctx.restore();
    }
    grano(ctx, 0.16);
    const w = 740, h = 940, tiras = 8, a = w / tiras, y1 = h / 2 - 190, f = new Path2D(), faltan = new Set([2, 5]);
    f.moveTo(-w / 2, -h / 2);
    f.lineTo(w / 2, -h / 2);
    f.lineTo(w / 2, y1);
    for (let i = tiras - 1; i >= 0; i--) {
      const x = -w / 2 + i * a;
      if (faltan.has(i)) {
        f.lineTo(x + a, y1 + 8);
        f.lineTo(x + a * 0.66, y1 + 1);
        f.lineTo(x + a * 0.3, y1 + 13);
        f.lineTo(x, y1 + 5);
      } else {
        f.lineTo(x + a - 2, y1);
        f.lineTo(x + a - 2 + (i % 3 - 1) * 5, h / 2);
        f.lineTo(x + 2 + (i % 3 - 1) * 5, h / 2);
        f.lineTo(x + 2, y1);
      }
    }
    f.closePath();
    hoja(ctx, { x: 540, y: 552, w, h, giro: -1.8, color: '#F4F2EC', forma: f, arruga: 0.7 }, () => {
      doblez(ctx, -w / 2, -40, w / 2, -46, 0.55);
      doblez(ctx, 4, -h / 2, 0, y1, 0.45);
      pon(ctx, may(txt('Perdidos')), 0, -h / 2 + 178, { peso: 800, tam: 138, ancho: 650, aire: -0.05 });
      ctx.fillStyle = C.noche;
      ctx.fillRect(-325, -h / 2 + 206, 650, 250);
      pon(ctx, d.importe, 0, -h / 2 + 380, { peso: 800, tam: 152, ancho: 600, color: '#F4F2EC', aire: -0.055 });
      const y = parrafo(ctx, txt('Se vieron por última vez en «{grupo}», con {deudor}.', d), 0, -h / 2 + 516, { peso: 700, tam: 38, ancho: 650, lado: 'center', max: 2, alto: 1.2 });
      parrafo(ctx, d.dias ? txt('Se buscan desde hace {cuanto}. Responden a «mañana te lo paso».', d) : txt('Responden a «mañana te lo paso». En casa se les echa de menos.'), 0, y + 54, { peso: 500, tam: 30, ancho: 640, lado: 'center', max: 2 });
      ctx.strokeStyle = 'rgb(11 12 15 / .5)';
      ctx.lineWidth = 2;
      ctx.setLineDash([9, 8]);
      ctx.beginPath();
      ctx.moveTo(-w / 2, y1);
      ctx.lineTo(w / 2, y1);
      for (let i = 1; i < tiras; i++) {
        ctx.moveTo(-w / 2 + i * a, y1);
        ctx.lineTo(-w / 2 + i * a, h / 2);
      }
      ctx.stroke();
      ctx.setLineDash([]);
      for (let i = 0; i < tiras; i++) {
        if (faltan.has(i)) continue;
        ctx.save();
        ctx.translate(-w / 2 + (i + 0.5) * a + (i % 3 - 1) * 3, (y1 + h / 2) / 2);
        ctx.rotate(-Math.PI / 2);
        pon(ctx, d.cobrador.nombre, 0, -5, { peso: 800, tam: 32, ancho: 168 });
        pon(ctx, d.importe, 0, 29, { peso: 600, tam: 26, familia: SIS, ancho: 168 });
        ctx.restore();
      }
    });
    cinta(ctx, 222, 104, 190, 56, -38);
    cinta(ctx, 836, 80, 190, 56, 34);
    cinta(ctx, 902, 700, 150, 50, 86);
  },
};

export const gira = {
  // La gira más larga del grupo: siempre aplazada, hasta hoy.
  id: 'gira', nombre: txt('Entrada de concierto'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#0B0C0F', '#181C3A', '#3C4AA8'], 0, 0, 0, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.save(); // focos del escenario
    ctx.globalCompositeOperation = 'screen';
    for (const [x, a, c, w] of [[120, 0.32, '140 158 255', 150], [420, 0.08, '255 110 110', 120], [700, -0.12, '140 158 255', 130], [980, -0.34, '255 160 150', 150]]) {
      ctx.save();
      ctx.translate(x, LADO + 40);
      ctx.rotate(a);
      const g = ctx.createLinearGradient(0, 0, 0, -1250);
      g.addColorStop(0, `rgb(${c} / .75)`);
      g.addColorStop(1, `rgb(${c} / 0)`);
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-14, 0);
      ctx.lineTo(14, 0);
      ctx.lineTo(w * 1.3, -1250);
      ctx.lineTo(-w * 1.3, -1250);
      ctx.fill();
      ctx.restore();
    }
    ctx.restore();
    grano(ctx, 0.16);
    const w = 900, h = 700, corte = 236, forma = () => {
      const p = new Path2D(), x = w / 2 - corte, R = 24;
      p.moveTo(-w / 2 + 14, -h / 2);
      p.lineTo(x - R, -h / 2);
      p.arc(x, -h / 2, R, Math.PI, 0, true);
      p.lineTo(w / 2 - 14, -h / 2);
      p.lineTo(w / 2, -h / 2 + 14);
      p.lineTo(w / 2, h / 2 - 14);
      p.lineTo(w / 2 - 14, h / 2);
      p.lineTo(x + R, h / 2);
      p.arc(x, h / 2, R, 0, Math.PI, true);
      p.lineTo(-w / 2 + 14, h / 2);
      p.lineTo(-w / 2, h / 2 - 14);
      p.lineTo(-w / 2, -h / 2 + 14);
      p.closePath();
      return p;
    };
    hoja(ctx, { x: 556, y: 516, w, h, giro: 4, color: '#C9CEF7', forma: forma(), arruga: 0.3 }, () => {});
    hoja(ctx, { x: 536, y: 544, w, h, giro: -5, color: '#F4F2EC', forma: forma(), arruga: 0.35 }, () => {
      const x0 = -w / 2 + 44, a = w - corte - 88, xc = w / 2 - corte;
      ctx.fillStyle = C.lila;
      ctx.fillRect(xc, -h / 2, corte, h);
      ctx.fillStyle = 'rgb(11 12 15 / .55)';
      for (let y = -h / 2 + 34; y < h / 2 - 30; y += 20) ctx.fillRect(xc - 1.5, y, 3, 11);
      pon(ctx, txt('{deudor}, en directo', d), x0, -h / 2 + 78, { peso: 600, tam: 36, lado: 'left', ancho: a, color: C.tinta });
      txt('Mañana|te lo paso').split('|').forEach((q, i) => pon(ctx, q, x0 - 4, -h / 2 + 192 + i * 108, { peso: 800, tam: enIngles() ? 98 : 118, lado: 'left', ancho: a, aire: -0.06 }));
      pon(ctx, txt('La gira de «{grupo}»', d), x0, -h / 2 + 352, { peso: 500, tam: 29, familia: SIS, lado: 'left', ancho: a, color: '#60656E' });
      d.fechas.forEach(([q, que, ult], i) => {
        const y = 62 + i * 46;
        pon(ctx, q, x0, y, { peso: ult ? 800 : 500, tam: 32, familia: SIS, lado: 'left', color: ult ? C.noche : '#8a8f99' });
        const m = ctx.measureText(q).width;
        if (!ult) {
          ctx.fillStyle = '#D2403F';
          ctx.fillRect(x0 - 6, y - 12, m + 12, 4);
        }
        pon(ctx, que, x0 + 190, y, { peso: ult ? 800 : 500, tam: 32, familia: SIS, lado: 'left', color: ult ? C.noche : '#D2403F' });
      });
      pon(ctx, d.importe, x0 - 4, h / 2 - 46, { peso: 800, tam: 112, lado: 'left', ancho: a, aire: -0.055 });
      ctx.save();
      ctx.translate(xc + corte / 2, 0);
      ctx.rotate(-Math.PI / 2);
      pon(ctx, txt('Se paga a {nombre}', d.cobrador), 0, -34, { peso: 800, tam: 48, ancho: 620, aire: -0.02 });
      barras(ctx, -300, 0, 600, 66, 31);
      ctx.restore();
    });
    logo(ctx, 540, 1034, 36, { claro: true, lado: 'center' });
  },
};

export const multa = {
  // Tiene un dinero que no es suyo aparcado en casa.
  id: 'multa', nombre: txt('Multa en el parabrisas'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#7E93B8', '#3F4E6E', '#1B2233', '#0E121B'], 200, 0, 760, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    ctx.save(); // el cielo y los edificios, reflejados en el cristal
    ctx.globalAlpha = 0.5;
    ctx.transform(1, 0.12, -0.35, 1, 160, -60);
    const r = azar(12);
    for (let i = 0; i < 12; i++) {
      const x = -260 + i * 130, h = 200 + r() * 420;
      ctx.fillStyle = luz(ctx, ['rgb(16 20 32 / .85)', 'rgb(16 20 32 / 0)'], 0, 0, 0, h);
      ctx.fillRect(x, 0, 90 + r() * 60, h);
    }
    ctx.restore();
    for (const [x, w, a] of [[-120, 170, 0.12], [140, 50, 0.1], [820, 240, 0.09]]) {
      ctx.save();
      ctx.transform(1, 0, -0.55, 1, x + 420, 0);
      ctx.fillStyle = `rgb(255 255 255 / ${a})`;
      ctx.fillRect(0, 0, w, LADO);
      ctx.restore();
    }
    for (let i = 0; i < 90; i++) { // gotas
      const x = r() * LADO, y = r() * LADO, t = 2 + r() * 7;
      ctx.fillStyle = `rgb(255 255 255 / ${0.08 + r() * 0.18})`;
      ctx.beginPath();
      ctx.ellipse(x, y, t, t * 1.2, 0, 0, 7);
      ctx.fill();
    }
    grano(ctx, 0.14);
    const w = 690, h = 900;
    hoja(ctx, { x: 556, y: 528, w, h, giro: 4, color: '#FBE3DD', arruga: 0.6, sombra: 1.3 }, () => {
      const x0 = -295, x1 = 295, T = '#8E2323';
      ctx.fillStyle = T;
      ctx.fillRect(-w / 2, -h / 2, w, 178);
      pon(ctx, txt('Boletín de denuncia'), x0, -h / 2 + 142, { peso: 800, tam: 47, color: '#FFF3EF', lado: 'left', ancho: 590, aire: -0.03 });
      const campo = (k, v, x, y, a) => {
        pon(ctx, k, x, y, { peso: 600, tam: 22, familia: SIS, color: T, lado: 'left' });
        pon(ctx, v, x, y + 46, { peso: 700, tam: 40, lado: 'left', ancho: a - 20, aire: -0.02, min: 0.6 });
        ctx.fillStyle = 'rgb(142 35 35 / .45)';
        ctx.fillRect(x, y + 62, a, 2.5);
      };
      campo(txt('Titular'), d.quien.nombre, x0, -h / 2 + 222, 350);
      campo(txt('Lugar'), d.grupo, x0 + 376, -h / 2 + 222, 214);
      pon(ctx, txt('Hecho denunciado'), x0, -h / 2 + 328, { peso: 600, tam: 22, familia: SIS, color: T, lado: 'left' });
      parrafo(ctx, d.dias ? txt('Dinero de {cobra} mal aparcado. Avisado hace {cuanto}.', d) : txt('Dinero de {cobra} aparcado en casa ajena.', d), x0, -h / 2 + 376, { peso: 700, tam: 40, familia: SORA, ancho: 590, max: 2, alto: 1.2 });
      ctx.strokeStyle = T;
      ctx.lineWidth = 5;
      ctx.strokeRect(x0, 22, 590, 214);
      pon(ctx, txt('Importe'), x0 + 24, 66, { peso: 600, tam: 24, familia: SIS, color: T, lado: 'left' });
      pon(ctx, d.importe, 0, 196, { peso: 800, tam: 136, ancho: 550, aire: -0.055 });
      parrafo(ctx, txt('Pronto pago: si se paga hoy, nadie vuelve a sacar el tema.'), x0, 288, { peso: 500, tam: 29, ancho: 590, max: 2 });
      logo(ctx, x0, 404, 30);
      ctx.save();
      ctx.translate(196, 372);
      ctx.rotate(-0.1);
      sello(ctx, 260, 110, 0.36, (s) => {
        s.strokeStyle = C.tinta;
        s.lineWidth = 6;
        s.beginPath();
        s.roundRect(-112, -38, 224, 76, 10);
        s.stroke();
        pon(s, may(txt('En firme')), 0, 16, { peso: 800, tam: 42, color: C.tinta, ancho: 200 });
      });
      ctx.restore();
    });
    // El limpiaparabrisas, encima de la multa
    ctx.save();
    ctx.translate(540, 112);
    ctx.rotate(-0.05);
    ctx.shadowColor = 'rgb(0 0 0 / .55)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 22;
    ctx.fillStyle = '#0c0d10';
    ctx.beginPath();
    ctx.roundRect(-640, -15, 1280, 26, 8);
    ctx.fill();
    ctx.shadowColor = 'transparent';
    ctx.fillStyle = luz(ctx, ['#4c505b', '#1b1d22', '#0c0d10'], 0, -42, 0, 0);
    ctx.beginPath();
    ctx.moveTo(-640, -20);
    ctx.lineTo(-40, -44);
    ctx.lineTo(40, -44);
    ctx.lineTo(640, -20);
    ctx.lineTo(640, -6);
    ctx.lineTo(-640, -6);
    ctx.fill();
    ctx.fillStyle = 'rgb(255 255 255 / .28)';
    ctx.fillRect(-600, -23, 1200, 2);
    ctx.fillStyle = '#23262d';
    ctx.beginPath();
    ctx.roundRect(-70, -62, 140, 44, 12);
    ctx.fill();
    ctx.restore();
  },
};
