// «¿De dónde sale?»: explica el saldo de una persona en tres pasos, con los mismos números que la pestaña Saldos.
// 1) La cuenta: pagado − parte (± deudas ya saldadas) = saldo. 2) Gasto a gasto. 3) Por qué paga o cobra a quien le toca.
import * as A from '../../lib/almacen.js?v=0.9.58';
import { diaCorto } from '../../lib/fechas.js?v=0.9.58';
import { explicaSaldo, porQue } from '../../domain/explica.js?v=0.9.58';
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.58';
import { esc, avatar, cls, cuantos } from '../../ui/html.js?v=0.9.58';
import { txt, txtYo } from '../../lib/idioma.js?v=0.9.58';

/** Cuántas líneas de «gasto a gasto» se ven antes de «Ver todos». */
const VISIBLES = 6;

const quien = (g, id) => esc(A.quien(g, id));

/** El nombre de alguien visto desde la persona explicada: «ti» si eres tú. */
const nombreA = (g, id) => (id === g.yo ? txt('ti') : esc(A.miembro(g, id).nombre));

/** Texto de un pago visto desde la persona: «Pagas 12 € a Ana», «Luis te paga 8 €». */
function frasePago(g, id, p) {
  const yo = id === g.yo;
  const importe = `<b>${formato(p.importe)}</b>`;
  if (p.de === id) return txtYo(yo, 'Paga {importe} a {nombre}', 'Pagas {importe} a {nombre}', { importe, nombre: nombreA(g, p.a) });
  if (p.de === g.yo) return txt('Tú le pagas {importe}', { importe });
  return txtYo(yo, '{nombre} le paga {importe}', '{nombre} te paga {importe}', { nombre: quien(g, p.de), importe });
}

/** Un pago pendiente, de una cara a otra: quien paga, el importe y quien cobra. */
const viajePago = (g, id, p) => {
  const cara = (x) => `<span class="cara-pago">${avatar(A.miembro(g, x), 40)}<span class="n">${quien(g, x)}</span></span>`;
  return `<div class="viaje-pago" role="img" aria-label="${frasePago(g, id, p).replace(/<\/?b>/g, '')}">${cara(p.de)}<b class="${p.de === id ? 'neg' : 'pos'}">${formato(p.importe)}</b>${cara(p.a)}
    <svg viewBox="0 0 200 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 8Q100 58 200 8" vector-effect="non-scaling-stroke"/></svg><i class="moneda"></i></div>`;
};

/** Una fila de «gasto a gasto»: concepto, qué pagó y su parte, y cómo mueve el saldo. */
function filaLinea(g, id, l) {
  const yo = id === g.yo;
  const x = l.gasto;
  const detalle = l.saldada
    ? x.invita
      ? x.pagador === id
        ? x.participantes[0] === g.yo ? txt('Le invitaste tú') : txtYo(yo, 'Le invitó {nombre}', 'Te invitó {nombre}', { nombre: quien(g, x.participantes[0]) })
        : txtYo(yo, 'Invitó a {nombre}', 'Invitaste a {nombre}', { nombre: nombreA(g, x.pagador) })
      : x.pagador === id
      ? txtYo(yo, 'Pagó a {nombre}', 'Pagaste a {nombre}', { nombre: nombreA(g, x.participantes[0]) })
      : txtYo(yo, 'Le pagó {nombre}', 'Te pagó {nombre}', { nombre: quien(g, x.pagador) })
    : [l.pagado ? txtYo(yo, 'pagó {importe}', 'pagaste {importe}', { importe: formato(l.pagado) }) : '', l.parte ? txtYo(yo, 'su parte {importe}', 'tu parte {importe}', { importe: formato(l.parte) }) : '']
        .filter(Boolean).join(' · ');
  // Una deuda saldada no tiene detalle: no se edita (SPEC 3.5). Se desmarca en Saldos.
  const [abre, cierra] = l.saldada ? ['<div class="row mov">', '</div>'] : [`<button class="row mov" data-a="detalle" data-v="${esc(x.id)}">`, '</button>'];
  return `${abre}<span class="g"><span class="t">${esc(l.saldada ? (x.invita ? txt('Invitación') : txt('Deuda saldada')) : x.concepto)}</span>
    <span class="mut peq">${diaCorto(x.fecha)} · ${detalle}</span></span><b class="${cls(l.efecto)}">${conSigno(l.efecto)}</b>${cierra}`;
}

/**
 * La hoja «¿De dónde sale?» de una persona del grupo.
 * @param {any} g grupo
 * @param {string} id persona a explicar
 * @param {boolean} [todos] enseñar todas las líneas de gasto a gasto
 */
export function hojaExplica(g, id, todos = false) {
  const yo = id === g.yo;
  const ids = g.miembros.map((m) => m.id);
  const e = explicaSaldo(id, ids, g.gastos);
  const q = porQue(id, ids, g.gastos);
  const m = A.miembro(g, id);

  // 1) La cuenta, como una suma que se lee de izquierda a derecha.
  const piezas = [
    [yo ? txt('Has pagado') : txt('Ha pagado'), formato(e.pagado), ''],
    ['−', null],
    [yo ? txt('Tu parte') : txt('Su parte'), formato(e.parte), ''],
  ];
  if (e.saldado) piezas.push([e.saldado > 0 ? '+' : '−', null], [e.saldado > 0 ? txt('Ya pagado') : txt('Ya cobrado'), formato(Math.abs(e.saldado)), '']);
  piezas.push(['=', null], [txt('Saldo'), e.saldo ? conSigno(e.saldo) : '0 €', cls(e.saldo)]);
  const cuenta = `<div class="card ecuacion" role="group" aria-label="${txt('La cuenta')}">${piezas
    .map(([t, v, c]) => (v === null ? `<span class="op" aria-hidden="true">${t}</span>` : `<span class="pieza"><span class="mut peq">${t}</span><b class="${c}">${v}</b></span>`))
    .join('')}</div>`;
  const resumen = !e.saldo
    ? txtYo(yo, 'Está en paz: lo que ha pagado cubre justo su parte.', 'Estás en paz: lo que has pagado cubre justo tu parte.')
    : e.saldo > 0
      ? txtYo(yo, 'Ha adelantado {importe} más de lo que le toca: eso es lo que le devuelve el grupo.', 'Has adelantado {importe} más de lo que te toca: eso es lo que te devuelve el grupo.', { importe: formato(e.saldo) })
      : txtYo(yo, 'Ha pagado {importe} menos de lo que le toca: eso es lo que debe al grupo.', 'Has pagado {importe} menos de lo que te toca: eso es lo que debes al grupo.', { importe: formato(-e.saldo) });

  // 2) Gasto a gasto: los que más mueven el saldo, primero.
  const lineas = [...e.lineas].sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto) || (a.gasto.fecha < b.gasto.fecha ? 1 : -1));
  const vistas = todos ? lineas : lineas.slice(0, VISIBLES);
  const gastoAGasto = lineas.length
    ? `<div class="sec">${txt('Gasto a gasto · {length}', { length: cuantos(lineas.length, 'movimiento', 'movimientos') })}</div>
      <div class="card">${vistas.map((l) => filaLinea(g, id, l)).join('')}
      ${lineas.length > vistas.length ? `<button class="row enlace" data-a="explica-todos" data-v="${esc(id)}">${txt('Ver {cuantos}', { cuantos: cuantos(lineas.length - vistas.length, 'otro', 'otros') })}</button>` : ''}
      <div class="row entre total"><span>${txt('Suma')}</span><b class="${cls(e.saldo)}">${e.saldo ? conSigno(e.saldo) : '0 €'}</b></div></div>`
    : `<p class="mut peq">${txtYo(yo, 'Todavía no está en ningún gasto.', 'Todavía no estás en ningún gasto.')}</p>`;

  // 3) Por qué a esa persona: gasto a gasto le debería a varias; juntando deudas, menos pagos.
  const cambia = q.directas.length !== q.juntas.length || q.directas.some((d, i) => d.de !== q.juntas[i]?.de || d.a !== q.juntas[i]?.a || d.importe !== q.juntas[i]?.importe);
  const porque = q.juntas.length && cambia
    ? `<div class="sec">${txt('¿Por qué a {x}?', { x: q.juntas.length === 1 ? (q.juntas[0].de === id ? nombreA(g, q.juntas[0].a) : quien(g, q.juntas[0].de)) : txt('esas personas') })}</div>
      <div class="card comparo">
        <div class="lado"><div class="mut peq">${txt('Gasto a gasto serían {length}', { length: cuantos(q.directas.length, 'pago', 'pagos') })}</div>
          ${q.directas.map((p) => `<div class="peq tachado">${frasePago(g, id, p)}</div>`).join('')}</div>
        <div class="lado"><div class="mut peq">${txt('Juntando deudas, {length}', { length: cuantos(q.juntas.length, 'pago', 'pagos') })}</div>
          ${q.juntas.map((p) => `<div class="peq">${frasePago(g, id, p)}</div>`).join('')}</div>
      </div>
      <p class="mut peq">${txtYo(yo, 'Lo que cuenta es su saldo con el grupo, no con cada persona. TrikiTown junta las deudas para que haya menos pagos{ahorro}. Da igual quién reciba el dinero: cuando estén hechos, todos quedan en paz.', 'Lo que cuenta es tu saldo con el grupo, no con cada persona. TrikiTown junta las deudas para que haya menos pagos{ahorro}. Da igual quién reciba el dinero: cuando estén hechos, todos quedan en paz.', { ahorro: q.grupo.ahorro ? txt(' (en el grupo, {juntas} en vez de {directas})', { juntas: q.grupo.juntas, directas: q.grupo.directas }) : '' })}</p>`
    : '';

  return `<div class="grab"></div>
    <div class="fila">${avatar(m, 40)}<div class="g"><h1>${txt('¿De dónde sale?')}</h1><div class="mut">${yo ? txt('Tus cuentas en {grupo}', { grupo: esc(g.nombre) }) : txt('Las cuentas de {nombre} en {grupo}', { nombre: esc(m.nombre), grupo: esc(g.nombre) })}</div></div></div>
    ${cuenta}
    ${q.juntas.map((p) => viajePago(g, id, p)).join('')}
    <p class="peq">${resumen}</p>
    ${porque}
    ${gastoAGasto}
    <button class="btn" data-a="cerrar">${txt('Entendido')}</button>`;
}
