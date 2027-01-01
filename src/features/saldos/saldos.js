// Pestaña Saldos (SPEC 3.5 y 3.45): lo tuyo, tus pagos, los del resto del grupo con su avance, el saldo de cada persona
// y cerrar el Triki. Marcar un pago pide confirmación o mantener pulsado.
import * as A from '../../lib/almacen.js?v=0.9.59';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.59';
import { sePuedeInvitar } from '../../domain/saldadas.js?v=0.9.59';
import { cambios, guardados } from '../../lib/cambio.js?v=0.9.59';
import { esc, avatar, cls, cuantos, icono, I, partido, mide, midePartido, conMedida } from '../../ui/html.js?v=0.9.59';
import { txt } from '../../lib/idioma.js?v=0.9.59';

const nombre = (g, id) => esc(A.miembro(g, id).nombre);
const suma = (pagos) => pagos.reduce((a, p) => a + p.importe, 0);

// Grupos con los pagos hechos desplegados: se recuerda para que no se cierre al marcar un pago.
const abiertos = new Set();
if (typeof document !== 'undefined') {
  document.addEventListener('toggle', (ev) => {
    const d = ev.target;
    if (!d.matches?.('details.mas')) return;
    if (d.open) abiertos.add(d.dataset.g);
    else abiertos.delete(d.dataset.g);
  }, true);
}

const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
// El pago que está abierto enseñando sus botones (su clave): se recuerda para que no se cierre al repintar.
let abierta = '';

/** Toca un pago: salen sus botones debajo y se recogen los del anterior. Se pliega sin repintar, para que se vea. */
export function abreDeuda(clave) {
  abierta = abierta === clave ? '' : clave;
  for (const b of document.querySelectorAll('.deuda > [data-a="abre-deuda"]')) {
    const si = b.dataset.v === abierta;
    b.setAttribute('aria-expanded', String(si));
    b.parentElement.classList.toggle('abierta', si);
    // Con mucha gente, los botones de la última no se quedan debajo de la barra (cuando acaba de abrirse).
    if (si) setTimeout(() => b.parentElement.scrollIntoView({ block: 'nearest', behavior: sinMovimiento.matches ? 'auto' : 'smooth' }), 260);
  }
}

/** Grupos con los pagos de los demás desplegados del todo. */
const enteros = new Set();
export const verTodos = (gid) => void (enteros.has(gid) ? enteros.delete(gid) : enteros.add(gid));
/** Cuántos pagos de los demás se ven sin tocar nada. Uno más también cabe: «Ver los 4 pagos» para enseñar uno solo sobra. */
const VISTOS = 3;

/** Con cifras de millones («6.272.500,00 IDR») el nombre se queda sin sitio: el importe baja a su propia línea, en todos los de la lista. */
const muyLargos = (pagos) => pagos.some((p) => mide(formato(p.importe)) > 8);

/** ¿Sale «Invito yo»? Solo a quien cobra y en deudas pequeñas. En otra moneda hace falta el cambio: si no está, se pide una vez. */
let pedido = false;
function invitable(g, p) {
  if (p.a !== g.yo) return false;
  const moneda = A.monedaDe(g), tabla = guardados()?.tabla ?? null;
  if (moneda !== 'EUR' && !tabla && !pedido) {
    pedido = true;
    cambios();
  }
  return sePuedeInvitar(p.importe, moneda, tabla);
}

/** Un pago pendiente, mío o de otros: quién paga a quién y cuánto; al tocar la fila salen sus botones. */
function deuda(g, p, apila) {
  const debo = p.de === g.yo, meDeben = p.a === g.yo;
  const si = p.clave === abierta;
  const frase = debo ? txt('Pagas a {nombre}', { nombre: nombre(g, p.a) }) : meDeben ? txt('{nombre} te paga', { nombre: nombre(g, p.de) }) : txt('{de} paga a {a}', { de: nombre(g, p.de), a: nombre(g, p.a) });
  const recordar = meDeben ? `<button class="chico" data-a="recordar" data-v="${p.clave}" aria-label="${txt('Recordar a {nombre}', { nombre: nombre(g, p.de) })}">${icono(I.mensaje)}${txt('Recordar')}</button>` : '';
  const marcar = debo || meDeben
    ? `<button class="chico${debo ? ' pri' : ''} mv-mantener" data-a="pagar" data-v="${p.clave}"><span>${debo ? txt('Mantén: ya he pagado') : txt('Mantén: pagado')}</span></button>`
    : `<button class="chico" data-a="pagar" data-v="${p.clave}">${txt('Marcar pagado')}</button>`;
  const botones = invitable(g, p)
    ? `<div class="con-invito"><div>${recordar}${marcar}</div><button class="invito" data-a="invito" data-v="${p.clave}" aria-label="${txt('Invitar a {nombre}', { nombre: nombre(g, p.de) })}">${icono(I.regalo)}${txt('Invito yo')}</button></div>`
    : `${recordar}${marcar}`;
  return `<div class="deuda${si ? ' abierta' : ''}${apila ? ' apila' : ''}"><button class="fila" data-a="abre-deuda" data-v="${p.clave}" aria-expanded="${si}">${avatar(A.miembro(g, debo ? p.a : p.de), 36)}<span class="g t dos-lineas">${frase}</span><b>${formato(p.importe)}</b>${icono(I.abajo)}</button>
    <div class="pliega"><div class="chicos">${botones}</div></div></div>`;
}

/** Lo tuyo: cuánto te toca pagar, cuánto te deben o que estás en paz. Toda la tarjeta explica de dónde sale (SPEC 3.31). */
function loTuyo(g, mios) {
  const debo = mios[0]?.de === g.yo; // los pagos son los mínimos: o pagas o cobras, nunca las dos cosas
  const total = suma(mios);
  const cifra = mios.length
    ? `<span class="mut-t peq">${debo ? txt('Te toca pagar') : txt('Te deben')}</span><span class="big cabe ${debo ? 'neg' : 'pos'}" style="${conMedida(midePartido(formato(total)))}" data-count="${total}" data-partido>${partido(formato(total))}</span>`
    : `<span class="t">${txt('Estás en paz')}</span>`;
  return `<button class="card resumen-yo" data-a="explica" data-v="${esc(g.yo)}">${mios.length ? '' : `<span class="ok">${icono(I.hecho)}</span>`}
    <span class="g">${cifra}<span class="mut-t peq">${txt('¿De dónde sale?')}</span></span>${icono(I.sig)}</button>`;
}

/** Los pagos entre los demás, a la vista. Con muchos, los primeros y un botón para el resto. */
function restoDelGrupo(g, otros) {
  if (!otros.length) return '';
  const muchos = otros.length > VISTOS + 1, todos = !muchos || enteros.has(g.id);
  const boton = muchos ? `<button class="row ver-todos" data-a="ver-pagos" aria-expanded="${todos}">${todos ? txt('Ver menos') : txt('Ver los {n} pagos', { n: otros.length })}</button>` : '';
  return `<div class="sec fuerte">${txt('Resto del grupo')}</div><div class="card pagos">${(todos ? otros : otros.slice(0, VISTOS)).map((p) => deuda(g, p, muyLargos(otros))).join('')}${boton}</div>`;
}

/** «1 de 5 pagos» en una línea fina. Con alguno hecho se toca y salen, para poder desmarcarlos. */
function avance(g, pagos) {
  if (!pagos.length) return '';
  const hechos = pagos.filter((p) => p.hecho);
  const linea = `<span class="pal">${hechos.length === pagos.length ? txt('Todo pagado') : txt('{hechos} de {total}', { hechos: hechos.length, total: cuantos(pagos.length, 'pago', 'pagos') })}</span><span class="track avance" role="progressbar" aria-valuemin="0" aria-valuemax="${pagos.length}" aria-valuenow="${hechos.length}" aria-label="${txt('Pagos hechos')}"><i style="--w:${(hechos.length / pagos.length) * 100}%;--c:var(--pos)"></i></span>`;
  if (!hechos.length) return `<div class="linea-pagos">${linea}</div>`;
  return `<details class="mas linea-pagos" data-g="${esc(g.id)}"${abiertos.has(g.id) ? ' open' : ''}><summary>${linea}${icono(I.abajo)}</summary>
    <div class="card">${hechos.map((p) => `<div class="row pago hecho"><span class="g"><span class="t dos-lineas">${esc(A.quien(g, p.de))} → ${esc(A.quien(g, p.a))}</span><span class="mut peq">${formato(p.importe)}</span></span>
      <button class="chip t44 hecho" data-a="pagar" data-v="${p.clave}" aria-pressed="true">${p.invita ? txt('Invitado{hecho}', { hecho: icono(I.hecho) }) : txt('Pagado{hecho}', { hecho: icono(I.hecho) })}</button></div>`).join('')}</div></details>`;
}

/** El orden de la pantalla lo puso Luis (SPEC 3.45). */
export function tabSaldos(g, k) {
  const pendientes = k.pagos.filter((p) => !p.hecho);
  const mios = pendientes.filter((p) => p.de === g.yo || p.a === g.yo);
  const mayor = Math.max(1, ...k.orden.map((id) => Math.abs(k.saldo[id])));
  const orden = [...k.orden].sort((a, b) => k.saldo[b] - k.saldo[a]);
  return `${loTuyo(g, mios)}
    ${mios.length ? `<div class="sec fuerte">${txt('Para quedar en paz')}</div><div class="card pagos mios">${mios.map((p) => deuda(g, p, muyLargos(mios))).join('')}</div>` : ''}
    ${restoDelGrupo(g, pendientes.filter((p) => !mios.includes(p)))}${avance(g, k.pagos)}
    <div class="sec fuerte">${txt('Saldo de cada uno')}</div>
    <div class="card">${orden.map((id) => `<button class="row" data-a="persona" data-v="${id}">${avatar(A.miembro(g, id), 36)}
      <span class="g"><span class="fila entre"><b>${esc(A.quien(g, id))}</b><b class="${k.saldo[id] ? cls(k.saldo[id]) : 'mut-t'}">${k.saldo[id] ? conSigno(k.saldo[id]) : txt('en paz')}</b></span>
      <span class="track"><i style="--w:${k.saldo[id] ? Math.max(2, (Math.abs(k.saldo[id]) / mayor) * 100) : 0}%;--c:var(${k.saldo[id] < 0 ? '--neg' : '--pos'})"></i></span></span></button>`).join('')}</div>
    ${k.vivos.length ? `<div class="cierres"><button class="btn alto cierre" data-a="informe">${icono(I.invitar)}${txt('Cerrar Triki y exportar informe')}</button>
      ${A.esViaje(g) ? `<button class="btn alto cierre" data-a="mi-mapa">${icono(I.lugar)}${A.miMapa(g) ? txt('Editar en mi mapa') : txt('Llevar a mi mapa')}</button>` : ''}</div>` : ''}`;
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

/** «Invito yo»: antes de perdonar la deuda, a quién y cuánto. */
export function hojaInvito(g, p) {
  return `<div class="grab"></div><div class="invita-hoja">${avatar(A.miembro(g, p.de), 64)}<h1>${txt('¿Invitas a {nombre}?', { nombre: nombre(g, p.de) })}</h1><b class="invita-cifra">${formato(p.importe)}</b>
    <p class="mut">${txt('Dejará de deberte ese dinero.')}</p></div>
    <button class="btn pri alto" data-a="invito-si" data-v="${p.clave}">${txt('Sí, invito yo')}</button><button class="enlace" data-a="cerrar">${txt('Cancelar')}</button>`;
}

/** El mensaje para contárselo por WhatsApp cuando el aviso no le llega. Sin escapar. */
export const textoInvita = (g, p) => txt('{nombre}, a los {importe} de «{grupo}» invito yo. Estamos en paz.', { nombre: A.miembro(g, p.de).nombre, importe: formato(p.importe), grupo: g.nombre });

/**
 * Después de invitar: el aviso que le ha llegado o, si no le llega, el mensaje para mandárselo.
 * @param {any} g @param {any} p el pago ya hecho
 * @param {number|null} n a cuántos de sus móviles ha llegado; null si no se sabe. Solo se dice que lo sabe si ha llegado a alguno
 */
export function hojaInvitado(g, p, n) {
  const quien = nombre(g, p.de);
  const deshacer = `<button class="enlace" data-a="invito-deshaz" data-v="${p.clave}">${txt('Deshacer')}</button>`;
  if (n > 0) {
    return `<div class="grab"></div><div class="invita-fin" role="status"><h1>${txt('{nombre} ya sabe que invitas tú', { nombre: quien })}</h1><p class="mut">${txt('Le ha llegado esta notificación:')}</p>
      <div class="invita-noti"><span class="inv-tk" aria-hidden="true">T<em>K</em></span><span class="g"><b>${esc(g.nombre)}<small>${txt('ahora')}</small></b>${txt('{nombre} te invita a {importe}. Estáis en paz.', { nombre: nombre(g, p.a), importe: formato(p.importe) })}</span></div></div>
      <button class="btn pri alto" data-a="cerrar">${txt('Listo')}</button>${deshacer}`;
  }
  return `<div class="grab"></div><div class="invita-fin" role="status"><h1>${txt('{nombre} y tú estáis en paz', { nombre: quien })}</h1><p class="mut">${n === 0 ? txt('{nombre} no tiene los avisos activados. Díselo tú:', { nombre: quien }) : txt('El aviso no ha podido salir. Díselo tú:')}</p>
    <div class="card mensaje">${esc(textoInvita(g, p))}</div></div>
    <button class="btn pri alto" data-a="invito-wa" data-v="${p.clave}">${icono(I.whatsapp)}${txt('Decirlo por WhatsApp')}</button>${deshacer}`;
}
