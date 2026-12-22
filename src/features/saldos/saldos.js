// Pestaña Saldos (SPEC 3.5): arriba lo tuyo (lo que te toca pagar o te deben), debajo el resto de pagos
// del grupo en un desplegable, con su avance, y al final el saldo de cada persona. Marcar un pago pide confirmación.
import * as A from '../../lib/almacen.js?v=0.9.35';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.35';
import { esc, avatar, cls, cuantos, icono, I } from '../../ui/html.js?v=0.9.35';
import { txt } from '../../lib/idioma.js?v=0.9.35';

const nombre = (g, id) => esc(A.miembro(g, id).nombre);
const suma = (pagos) => pagos.reduce((a, p) => a + p.importe, 0);

// Grupos con el desplegable de cuentas abierto: se recuerda para que no se cierre al marcar un pago.
const abiertos = new Set();
if (typeof document !== 'undefined') {
  document.addEventListener('toggle', (ev) => {
    const d = ev.target;
    if (!d.matches?.('details.mas')) return;
    if (d.open) abiertos.add(d.dataset.g);
    else abiertos.delete(d.dataset.g);
  }, true);
}

/** Lo tuyo: qué te toca pagar, qué te deben o que estás en paz. */
function loTuyo(g, k) {
  const pago = k.pagos.filter((p) => !p.hecho && p.de === g.yo);
  const cobro = k.pagos.filter((p) => !p.hecho && p.a === g.yo);
  const partes = [];
  const porQue = `<button class="enlace explica" data-a="explica" data-v="${esc(g.yo)}">${txt('¿De dónde sale?')}</button>`;
  if (pago.length) {
    partes.push(`<div class="card aire tuyo"><div><div class="mut peq">${txt('Te toca pagar')}</div><div class="big neg" data-count="${suma(pago)}">${formato(suma(pago))}</div></div>${porQue}
      ${pago.map((p) => `<div class="deuda"><div class="fila">${avatar(A.miembro(g, p.a), 32)}<span class="g t">${txt('A {nombre}', { nombre: nombre(g, p.a) })}</span><b>${formato(p.importe)}</b></div>
        <button class="btn pri peq mv-mantener" data-a="pagar" data-v="${p.clave}"><span>${txt('Mantén: ya he pagado')}</span></button></div>`).join('')}</div>`);
  }
  if (cobro.length) {
    partes.push(`<div class="card aire tuyo"><div><div class="mut peq">${txt('Te deben')}</div><div class="big pos" data-count="${suma(cobro)}">${formato(suma(cobro))}</div></div>${pago.length ? '' : porQue}
      ${cobro.map((p) => `<div class="deuda"><div class="fila">${avatar(A.miembro(g, p.de), 32)}<span class="g t">${nombre(g, p.de)}</span><b>${formato(p.importe)}</b></div>
        <div class="botones"><button class="btn peq wa" data-a="recordar" data-v="${p.clave}">${icono(I.mensaje)}${txt('Recordar por WhatsApp')}</button><button class="btn peq mv-mantener" data-a="pagar" data-v="${p.clave}"><span>${txt('Mantén: pagado')}</span></button></div></div>`).join('')}</div>`);
  }
  if (!partes.length) {
    partes.push(`<div class="card aire tuyo paz"><span class="ok">${icono(I.hecho)}</span><div><div class="t">${txt('Estás en paz')}</div><p class="mut peq">${k.pagos.length ? txt('No debes nada y no te deben nada.') : txt('No hay nada que liquidar en el grupo.')}</p></div></div>`);
  }
  return partes.join('');
}

export function tabSaldos(g, k) {
  const mayor = Math.max(1, ...k.orden.map((id) => Math.abs(k.saldo[id])));
  const orden = [...k.orden].sort((a, b) => k.saldo[b] - k.saldo[a]);
  const hechos = k.pagos.filter((p) => p.hecho).length;
  // El resto: los pagos que no son míos y los míos que ya están hechos (para poder desmarcarlos).
  const resto = k.pagos.filter((p) => p.hecho || (p.de !== g.yo && p.a !== g.yo));
  const avance = k.pagos.length
    ? `<div class="fila entre base"><div class="t">${txt('Para quedar en paz')}</div><div class="mut">${hechos === k.pagos.length ? txt('Todo pagado') : txt('{hechos} de {total}', { hechos, total: cuantos(k.pagos.length, 'pago hecho', 'pagos hechos') })}</div></div>
      <span class="track avance" role="progressbar" aria-valuemin="0" aria-valuemax="${k.pagos.length}" aria-valuenow="${hechos}" aria-label="${txt('Pagos hechos')}"><i style="--w:${Math.max(2, (hechos / k.pagos.length) * 100)}%;--c:var(--pos)"></i></span>`
    : '';
  const pendientes = resto.filter((p) => !p.hecho).length;
  const lista = resto.length
    ? `<details class="mas" data-g="${esc(g.id)}"${abiertos.has(g.id) ? ' open' : ''}><summary><span class="g">${txt('Cuentas del resto del grupo')}</span><span class="mut">${pendientes ? cuantos(pendientes, 'pendiente', 'pendientes') : txt('Todo pagado')}</span>${icono(I.abajo)}</summary>
      <div class="card">${resto.map((p) => `<div class="row pago ${p.hecho ? 'hecho' : ''}">
      <span class="g"><span class="t dos-lineas">${esc(A.quien(g, p.de))} → ${esc(A.quien(g, p.a))}</span><span class="mut peq">${formato(p.importe)}</span></span>
      <button class="chip t44 ${p.hecho ? 'hecho' : ''}" data-a="pagar" data-v="${p.clave}" aria-pressed="${p.hecho}">${p.hecho ? txt('Pagado{hecho}', { hecho: icono(I.hecho) }) : txt('Marcar pagado')}</button></div>`).join('')}</div></details>`
    : '';
  return `${loTuyo(g, k)}${avance}${lista}
    <div class="sec">${txt('Saldo de cada uno')}</div>
    <div class="card">${orden.map((id) => `<button class="row" data-a="persona" data-v="${id}">${avatar(A.miembro(g, id), 32)}
      <span class="g"><span class="fila entre"><b>${esc(A.quien(g, id))}</b><b class="${cls(k.saldo[id])}">${k.saldo[id] ? conSigno(k.saldo[id]) : txt('en paz')}</b></span>
      <span class="track"><i style="--w:${Math.max(2, (Math.abs(k.saldo[id]) / mayor) * 100)}%;--c:var(${k.saldo[id] < 0 ? '--neg' : '--pos'})"></i></span></span></button>`).join('')}</div>
    <p class="mut">${txt('El cálculo reduce los pagos al mínimo posible. Si cambia un gasto, se recalculan.')} <button class="enlace en-linea" data-a="explica" data-v="${esc(g.yo)}">${txt('Ver cómo salen tus cuentas')}</button></p>
    ${k.vivos.length ? `<button class="btn alto cierre" data-a="informe">${icono(I.invitar)}${txt('Cerrar Triki y exportar informe')}</button>` : ''}
    ${k.vivos.length && A.esViaje(g) ? `<button class="btn alto cierre" data-a="mi-mapa">${icono(I.lugar)}${A.miMapa(g) ? txt('Editar en mi mapa') : txt('Llevar a mi mapa')}</button>` : ''}`;
}

/** Segunda comprobación antes de marcar un pago (SPEC 3.5): la pregunta cambia según seas quien paga o quien cobra. */
export function hojaPagar(g, p) {
  const [titulo, si, otro] =
    p.a === g.yo ? [txt('¿Te ha pagado {g}?', { g: nombre(g, p.de) }), txt('Sí, me ha pagado'), p.de]
    : p.de === g.yo ? [txt('¿Ya has pagado a {g}?', { g: nombre(g, p.a) }), txt('Sí, ya he pagado'), p.a]
    : [txt('¿Marcar como pagado?'), txt('Sí, está pagado'), null];
  const avisa = otro ? txt('{g} recibirá un aviso si los tiene activados.', { g: nombre(g, otro) }) : txt('{g} y {g2} recibirán un aviso si los tienen activados.', { g: nombre(g, p.de), g2: nombre(g, p.a) });
  return `<div class="grab"></div><h1>${titulo}</h1>
    <div class="card"><div class="row">${avatar(A.miembro(g, p.de), 32)}<span class="g"><span class="t dos-lineas">${esc(A.quien(g, p.de))} → ${esc(A.quien(g, p.a))}</span><span class="mut">${esc(g.nombre)}</span></span><b>${formato(p.importe)}</b></div></div>
    <p class="mut peq">${txt('Márcalo cuando el dinero haya llegado. Queda anotado en Actividad y')} ${avisa}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cancelar')}</button><button class="btn pri" data-a="pagar-si" data-v="${p.clave}">${si}</button></div>`;
}
