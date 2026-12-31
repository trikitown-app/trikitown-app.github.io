// Las sobrias (SPEC 3.32): las dos caras, una flecha y el importe.
import { LADO, C, SORA, SIS, grano, luz, foco, pon, parrafo, logo, retrato } from './pincel.js?v=0.9.57';
import { txt } from '../../../lib/idioma.js?v=0.9.57';

/** Una cara redonda, con su foto o con su color y su emoji. */
function cara(ctx, q, x, y, d, borde = 0, color = '#fff') {
  ctx.save();
  if (borde) {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(x, y, d / 2 + borde, 0, 7);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(x, y, d / 2, 0, 7);
  ctx.clip();
  retrato(ctx, q, x - d / 2, y - d / 2, d, d);
  ctx.restore();
}
/** Una flecha recta que mira a la derecha, centrada en (x, y). */
function flecha(ctx, x, y, l, g, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.strokeStyle = color;
  ctx.lineWidth = g;
  ctx.lineCap = ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(-l / 2, 0);
  ctx.lineTo(l / 2, 0);
  ctx.moveTo(l / 2 - l * 0.36, -l * 0.36);
  ctx.lineTo(l / 2, 0);
  ctx.lineTo(l / 2 - l * 0.36, l * 0.36);
  ctx.stroke();
  ctx.restore();
}


export const camino = {
  // El mismo dibujo que en Saldos: la moneda va de su cara a la tuya.
  id: 'camino', nombre: txt('El camino'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#FBFAF7', '#F2F1EC', '#E9E7E0'], 0, 0, 0, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    foco(ctx, 540, 250, 620, 'rgb(140 158 255 / .20)', 'rgb(140 158 255 / 0)');
    grano(ctx, 0.05);
    logo(ctx, 72, 116, 44);
    pon(ctx, txt('«{x}»', { x: d.grupo }), 1008, 114, { peso: 500, tam: 34, familia: SIS, lado: 'right', color: '#60656E', ancho: 620 });
    const y = 392, a = 228, b = 852;
    ctx.strokeStyle = 'rgb(11 12 15 / .42)';
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.setLineDash([2, 20]);
    ctx.beginPath();
    ctx.moveTo(a + 150, y - 30);
    ctx.quadraticCurveTo(540, y - 170, b - 160, y - 38);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.save(); // la punta, al llegar
    ctx.translate(b - 152, y - 33);
    ctx.rotate(0.62);
    ctx.lineWidth = 8;
    ctx.lineJoin = 'round';
    ctx.strokeStyle = C.noche;
    ctx.beginPath();
    ctx.moveTo(-22, -20);
    ctx.lineTo(0, 0);
    ctx.lineTo(-22, 20);
    ctx.stroke();
    ctx.restore();
    ctx.save(); // la moneda, a mitad de camino
    ctx.shadowColor = 'rgb(160 40 40 / .45)';
    ctx.shadowBlur = 26;
    ctx.shadowOffsetY = 12;
    ctx.fillStyle = C.coral;
    ctx.beginPath();
    ctx.arc(540, y - 104, 46, 0, 7);
    ctx.fill();
    ctx.restore();
    pon(ctx, d.simbolo, 540, y - 85, { peso: 800, tam: 52, ancho: 64 });
    for (const [q, x] of [[d.quien, a], [d.cobrador, b]]) {
      ctx.save();
      ctx.shadowColor = 'rgb(30 30 60 / .28)';
      ctx.shadowBlur = 40;
      ctx.shadowOffsetY = 18;
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(x, y, 128, 0, 7);
      ctx.fill();
      ctx.restore();
      cara(ctx, q, x, y, 240);
      pon(ctx, q.nombre, x, y + 194, { peso: 700, tam: 44, ancho: 400, min: 0.72 });
    }
    pon(ctx, d.importe, 540, 838, { peso: 800, tam: 236, ancho: 950, aire: -0.06 });
    pon(ctx, d.dias ? txt('{cuanto} desde el primer aviso', d) : txt('Pendiente'), 540, 952, { peso: 500, tam: 40, familia: SIS, color: '#60656E', ancho: 900 });
  },
};

export const cifra = {
  // Lo que hay que pagar, a quién, y nada más.
  id: 'cifra', nombre: txt('Solo la cifra'),
  pinta(ctx, d) {
    ctx.fillStyle = luz(ctx, ['#8C9EFF', '#A3B1FF', '#C6CEFF'], 0, 0, 260, LADO);
    ctx.fillRect(0, 0, LADO, LADO);
    foco(ctx, 160, -60, 900, 'rgb(255 255 255 / .30)', 'rgb(255 255 255 / 0)');
    grano(ctx, 0.08);
    cara(ctx, d.quien, 156, 164, 156, 8, C.noche);
    flecha(ctx, 306, 164, 66, 11, C.noche);
    cara(ctx, d.cobrador, 456, 164, 156, 8, C.noche);
    // La cifra ocupa todo el ancho: los enteros mandan y los céntimos van arriba, como en una etiqueta de precio
    const m = d.importe.match(/^(\D*)([\d.,\s]*?)([.,]\d{2})?(\s*\D*)$/), ent = m ? m[1] + m[2] : d.importe, dec = m ? `${m[3] ?? ''}${m[4] ?? ''}`.trim() : '';
    let t = 470;
    const mide = () => {
      ctx.font = `800 ${t}px ${SORA}`;
      ctx.letterSpacing = `${-0.07 * t}px`;
      const w = ctx.measureText(ent).width;
      ctx.font = `800 ${t * 0.36}px ${SORA}`;
      ctx.letterSpacing = `${-0.04 * t * 0.36}px`;
      return [w, ctx.measureText(dec).width];
    };
    let [w1, w2] = mide();
    while (w1 + w2 + t * 0.05 > 960 && t > 90) (t -= 4), ([w1, w2] = mide());
    const base = 560 + t * 0.36, x0 = 64;
    ctx.textAlign = 'left';
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = C.noche;
    ctx.font = `800 ${t}px ${SORA}`;
    ctx.letterSpacing = `${-0.07 * t}px`;
    ctx.fillText(ent, x0 - t * 0.04, base);
    ctx.font = `800 ${t * 0.36}px ${SORA}`;
    ctx.letterSpacing = `${-0.04 * t * 0.36}px`;
    ctx.fillText(dec, x0 + w1 + t * 0.03, base - t * 0.44);
    ctx.letterSpacing = '0px';
    parrafo(ctx, txt('{nombre} debe a {nombre2}', { nombre: d.deudor, nombre2: d.cobra }), 70, 912, { peso: 700, tam: 50, familia: SORA, ancho: 940, max: 1 });
    pon(ctx, txt('«{x}»', { x: d.grupo }), 70, 1004, { peso: 500, tam: 36, familia: SIS, lado: 'left', ancho: 640, color: 'rgb(11 12 15 / .72)' });
    logo(ctx, 1012, 1004, 42, { lado: 'right', solo: C.noche });
  },
};
