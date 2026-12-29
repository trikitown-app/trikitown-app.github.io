// El avatar de una persona dibujado dentro de una imagen para compartir: el informe (SPEC 3.14) y la tarjeta de
// recordar (SPEC 3.5). Es lo mismo que avatar() en html.js, pero en un lienzo.

/**
 * Círculo con la foto de perfil o, si no hay, el emoji o la inicial sobre el color de la persona.
 * @param {CanvasRenderingContext2D} ctx
 * @param {{ nombre: string, avatar?: string|null }} m
 * @param {HTMLImageElement|null|undefined} foto la foto ya cargada, de fotosDe() en lib/perfil.js
 * @param {number} cx centro
 * @param {number} cy
 * @param {number} d diámetro
 * @param {{ fondo: string, tinta: string, letra: string }} estilo
 */
export function avatarEn(ctx, m, foto, cx, cy, d, { fondo, tinta, letra }) {
  ctx.save();
  ctx.beginPath();
  ctx.arc(cx, cy, d / 2, 0, Math.PI * 2);
  ctx.fillStyle = fondo;
  ctx.fill();
  if (foto) {
    const lado = Math.min(foto.naturalWidth, foto.naturalHeight); // como object-fit: cover
    ctx.clip();
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(foto, (foto.naturalWidth - lado) / 2, (foto.naturalHeight - lado) / 2, lado, lado, cx - d / 2, cy - d / 2, d, d);
  } else {
    ctx.fillStyle = tinta;
    ctx.font = `700 ${d * 0.45}px ${letra}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(m.avatar || (m.nombre[0] ?? '?').toUpperCase(), cx, cy + 1);
  }
  ctx.restore();
}
