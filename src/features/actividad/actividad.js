// Pestaña Actividad: ediciones en revisión e historial de cambios (solo crece).
import { nombrePais } from '../../lib/lugares.js?v=0.9.57';
import * as A from '../../lib/almacen.js?v=0.9.57';
import { momento, diaMes } from '../../lib/fechas.js?v=0.9.57';
import { formato } from '../../domain/dinero.js?v=0.9.57';
import { etiquetaMoneda } from '../../domain/monedas.js?v=0.9.57';
import { esc, avatar, cuantos } from '../../ui/html.js?v=0.9.57';
import { catInfo } from '../../lib/categorias.js?v=0.9.57';
import { agrupaTiradas } from '../../domain/ruleta.js?v=0.9.57';
import { txt, txtYo } from '../../lib/idioma.js?v=0.9.57';

/** Lo que hizo cada entrada del historial, en una frase. Si la hice yo, en segunda persona. */
function textoDe(g, h, yo) {
  const c = `<b>${esc(h.concepto ?? '')}</b>`;
  // Cada frase va entera, en tercera y en segunda persona, para que se pueda traducir con su orden.
  const nota = h.nota ? `: ${esc(h.nota.toLowerCase())}` : '';
  const cifras = h.antes !== h.despues ? `: ${formato(h.antes)} → ${formato(h.despues)}` : '';
  const importe = formato(h.despues);
  switch (h.tipo) {
    case 'alta': return h.auto ? txt('Se apuntó solo {c} · {importe}', { c, importe }) : txtYo(yo, 'añadió {c} · {importe}', 'añadiste {c} · {importe}', { c, importe });
    case 'repite': return txtYo(yo, 'hizo fijo {c}{nota}', 'hiciste fijo {c}{nota}', { c, nota });
    case 'repite-cambio': return txtYo(yo, 'cambió el fijo {c}{nota}', 'cambiaste el fijo {c}{nota}', { c, nota });
    case 'repite-fin': return txtYo(yo, 'dejó de repetir {c}', 'dejaste de repetir {c}', { c });
    case 'edicion':
      if (h.vuelta) return txtYo(yo, 'devolvió {c} a como estaba{cifras}', 'devolviste {c} a como estaba{cifras}', { c, cifras });
      return txtYo(yo, 'editó {c}{cifras}', 'editaste {c}{cifras}', { c, cifras });
    case 'edicion-aprobada': return txtYo(yo, 'aprobó la edición de {c}', 'aprobaste la edición de {c}', { c });
    case 'borrado': return txtYo(yo, 'eliminó {c} · {importe}', 'eliminaste {c} · {importe}', { c, importe });
    case 'restauracion': return txtYo(yo, 'restauró {c} · {importe}', 'restauraste {c} · {importe}', { c, importe });
    case 'revision': return txtYo(yo, 'pidió revisar {c}{nota}{propone}', 'pediste revisar {c}{nota}{propone}', { c, nota: h.nota ? ': ' + txt('«{x}»', { x: esc(h.nota) }) : '', propone: propone(g, h) });
    case 'revision-cerrada': return txtYo(yo, 'cerró la revisión de {c}', 'cerraste la revisión de {c}', { c });
    case 'revision-retirada': return txtYo(yo, 'retiró la petición de revisar {c}', 'retiraste la petición de revisar {c}', { c });
    case 'cambio-aceptado':
      // Las entradas de antes del 08/12/2026 solo guardaban cuántas personas quedaban.
      if (h.entre == null) return txtYo(yo, 'aceptó el cambio en {c}: ahora entre {n}', 'aceptaste el cambio en {c}: ahora entre {n}', { c, n: h.despues });
      return txtYo(yo, 'aceptó el cambio en {c}{cifras}{sale}', 'aceptaste el cambio en {c}{cifras}{sale}', {
        c,
        cifras,
        sale: h.quitar ? txt('{signo} sale {nombre}', { signo: h.antes !== h.despues ? ',' : ':', nombre: esc(A.quien(g, h.quitar)) }) : '',
      });
    case 'invitacion': {
      const nombre = esc(A.miembro(g, h.pago?.de).nombre);
      return h.pago?.de === g.yo ? txt('te invitó a {importe}', { importe }) : txtYo(yo, 'invitó a {nombre} a {importe}', 'invitaste a {nombre} a {importe}', { nombre, importe });
    }
    case 'pago':
    case 'pago-quitado': {
      if (h.invita) return txtYo(yo, 'deshizo una invitación de {importe}', 'deshiciste una invitación de {importe}', { importe });
      const vars = { de: esc(A.quien(g, h.pago?.de)), a: esc(A.quien(g, h.pago?.a)), importe };
      return h.tipo === 'pago' ? txtYo(yo, 'marcó un pago: {de} → {a} · {importe}', 'marcaste un pago: {de} → {a} · {importe}', { c, ...vars }) : txtYo(yo, 'desmarcó un pago: {de} → {a} · {importe}', 'desmarcaste un pago: {de} → {a} · {importe}', { c, ...vars });
    }
    case 'nombre': return h.nota ? txtYo(yo, 'cambió el nombre del grupo a «{nombre}»', 'cambiaste el nombre del grupo a «{nombre}»', { c, nombre: esc(h.nota) }) : txtYo(yo, 'cambió el nombre del grupo', 'cambiaste el nombre del grupo', { c });
    case 'icono': return h.nota ? txtYo(yo, 'puso el icono {nombre} al grupo', 'pusiste el icono {nombre} al grupo', { c, nombre: esc(h.nota) }) : txtYo(yo, 'quitó el icono del grupo', 'quitaste el icono del grupo', { c });
    case 'moneda': return txtYo(yo, 'puso el grupo en {nombre}', 'pusiste el grupo en {nombre}', { c, nombre: esc(etiquetaMoneda(h.nota)) });
    case 'lugar': return h.nota ? txtYo(yo, 'puso el grupo en {nombre}', 'pusiste el grupo en {nombre}', { c, nombre: esc(h.nota.replace(/(^|, )([A-Z]{2})$/, (_, antes, iso) => antes + nombrePais(iso))) }) : txtYo(yo, 'quitó el lugar del grupo', 'quitaste el lugar del grupo', { c });
    case 'destinos': return h.nota ? txtYo(yo, 'puso los destinos del viaje: {nombre}', 'pusiste los destinos del viaje: {nombre}', { c, nombre: esc(h.nota.split(' ').map(nombrePais).join(', ')) }) : txtYo(yo, 'quitó los destinos del viaje', 'quitaste los destinos del viaje', { c });
    case 'importado': return txtYo(yo, 'trajo el grupo de {app}{apuntes}', 'trajiste el grupo de {app}{apuntes}', { c, app: esc(h.nota ?? txt('otra app')), apuntes: h.despues ? txt(' con {n}', { n: cuantos(h.despues, 'apunte', 'apuntes') }) : '' });
    case 'ruleta': {
      const quien = esc(A.quien(g, h.miembro));
      const que = h.invita ? (h.miembro === g.yo ? txt('<b>invitas tú</b>') : txt('invita <b>{quien}</b>', { quien })) : h.miembro === g.yo ? txt('<b>te toca pagar</b>') : txt('le toca pagar a <b>{quien}</b>', { quien });
      return h.veces > 1 ? txtYo(yo, 'tiró {n} veces de la ruleta: {que}', 'tiraste {n} veces de la ruleta: {que}', { n: h.veces, que }) : txtYo(yo, 'tiró de la ruleta: {que}', 'tiraste de la ruleta: {que}', { que });
    }
    case 'miembro': return txtYo(yo, 'se unió al grupo con el enlace', 'te uniste al grupo con el enlace', { c });
    case 'persona': return txtYo(yo, 'añadió a {nombre}', 'añadiste a {nombre}', { c, nombre: esc(h.nota ?? txt('Alguien')) });
    case 'grupo': return h.despues
      ? txtYo(yo, 'creó el grupo y añadió a {personas}', 'creaste el grupo y añadiste a {personas}', { c, personas: cuantos(h.despues, 'persona', 'personas') })
      : txtYo(yo, 'creó el grupo', 'creaste el grupo', { c });
    default: return '';
  }
}

/** Lo propuesto en una petición de revisión, para el historial: «· propone 60,00 € → 45,00 €, sin Leo». */
function propone(g, h) {
  const partes = [h.despues != null ? `${formato(h.antes)} → ${formato(h.despues)}` : '', h.quitar ? txt('sin {nombre}', { nombre: esc(A.quien(g, h.quitar)) }) : ''].filter(Boolean);
  return partes.length ? txt(' · propone {join}', { join: partes.join(', ') }) : '';
}

/** Tabla del antes y el después de una revisión pendiente (SPEC 3.6). */
function cambioDe(g, p) {
  const fila = (que, antes, despues) => `<div class="fila entre"><span class="mut">${que}</span><span>${antes} → <b>${despues}</b></span></div>`;
  return `<div class="cambio-propuesto">
    ${p.importe[0] !== p.importe[1] ? fila(txt('Importe'), formato(p.importe[0]), formato(p.importe[1])) : ''}
    ${p.fuera ? fila(txt('Personas'), txt('entre {x}', { x: p.personas[0] }), txt('entre {x}, sin {nombre}', { x: p.personas[1], nombre: esc(A.quien(g, p.fuera)) })) : ''}
    ${p.sinFijos ? fila(txt('Reparto'), txt('a medida'), txt('a partes iguales')) : ''}
    ${p.parte[0] != null || p.parte[1] != null ? fila(p.fijos[0] || p.fijos[1] ? txt('El resto, cada uno') : txt('Por persona'), p.parte[0] == null ? '—' : formato(p.parte[0]), p.parte[1] == null ? '—' : formato(p.parte[1])) : ''}</div>`;
}

/** Antes y después de una edición en revisión (SPEC 3.6): solo lo que ha cambiado. */
function edicionDe(g, x) {
  const c = A.comparaEdicion(x.revision.antes, x);
  const fila = (que, antes, despues) => `<div class="fila entre"><span class="mut">${que}</span><span><span class="antes">${antes}</span> → <b>${despues}</b></span></div>`;
  const quien = (id) => esc(A.quien(g, id));
  const cat = (id) => esc(id === 'ia' ? txt('Automática') : catInfo(g, id).n);
  const personas = c.personas && [c.personas.sale.length ? txt('sin {nombre}', { nombre: c.personas.sale.map(quien).join(', ') }) : '', c.personas.entra.length ? txt('con {nombre}', { nombre: c.personas.entra.map(quien).join(', ') }) : ''].filter(Boolean).join(', ');
  return `<div class="cambio-propuesto">
    ${c.concepto ? fila(txt('Concepto'), esc(c.concepto[0]), esc(c.concepto[1])) : ''}
    ${c.importe ? fila(txt('Importe'), formato(c.importe[0]), formato(c.importe[1])) : ''}
    ${c.fecha ? fila(txt('Día'), diaMes(c.fecha[0]), diaMes(c.fecha[1])) : ''}
    ${c.pagador ? fila(txt('Pagó'), quien(c.pagador[0]), quien(c.pagador[1])) : ''}
    ${c.personas ? fila(txt('Personas'), txt('entre {x}', { x: c.personas.cuantas[0] }), txt('entre {x}, {personas}', { x: c.personas.cuantas[1], personas })) : ''}
    ${c.reparto ? fila(txt('Reparto'), c.reparto[0] ? txt('a medida') : txt('a partes iguales'), c.reparto[1] ? txt('a medida') : txt('a partes iguales')) : ''}
    ${c.parte && (x.participantes.length > 1 || x.revision.antes.participantes.length > 1) ? fila(x.fijos || x.revision.antes.fijos ? txt('El resto, cada uno') : txt('A cada uno'), c.parte[0] == null ? '—' : formato(c.parte[0]), c.parte[1] == null ? '—' : formato(c.parte[1])) : ''}
    ${c.categoria ? fila(txt('Categoría'), cat(c.categoria[0]), cat(c.categoria[1])) : ''}
    ${c.ticket ? fila(txt('Foto del ticket'), c.ticket[0] ? txt('con foto') : txt('sin foto'), !c.ticket[1] ? txt('quitada') : c.ticket[0] ? txt('cambiada') : txt('añadida')) : ''}
    ${c.lineas ? fila(txt('Líneas del ticket'), c.lineas[0] ? txt('repartidas') : txt('sin líneas'), !c.lineas[1] ? txt('quitadas') : c.lineas[0] ? txt('cambiadas') : txt('añadidas')) : ''}</div>`;
}

/** Tarjeta de una edición pendiente: la revisa cualquiera menos quien la hizo. */
function tarjetaEdicion(g, x) {
  const mia = x.revision.autor === g.yo;
  const botones = mia
    ? `<p class="mut">${txt('Esperando a que otra persona lo revise.')}</p>`
    : `<div class="botones"><button class="btn pri" data-a="aprobar" data-v="${x.id}">${txt('Aprobar')}</button><button class="btn" data-a="como-estaba" data-v="${x.id}">${txt('Volver a como estaba')}</button></div>`;
  return `<div class="card aire revision"><div class="fila entre t"><span class="g">${esc(x.concepto)}</span><span>${formato(x.importe)}</span></div>
    <p class="peq">${mia ? txt('Lo editaste. Ya cuenta así en los saldos.') : txt('{nombre} lo editó. Ya cuenta así en los saldos.', { nombre: esc(A.miembro(g, x.revision.autor).nombre) })}</p>${edicionDe(g, x)}${botones}</div>`;
}

export function tabActividad(g, k) {
  const pendientes = k.vivos.filter((x) => x.revision);
  const historial = agrupaTiradas(g.historial.map((h, i) => [h, i]).sort((a, b) => Date.parse(b[0].hora) - Date.parse(a[0].hora) || b[1] - a[1]).map(([h]) => h));
  // Un gasto eliminado se restaura desde su última entrada de borrado.
  const restaurable = new Set();
  const vistos = new Set();
  for (const h of historial) {
    if (h.tipo !== 'borrado' || vistos.has(h.gasto)) continue;
    vistos.add(h.gasto);
    if (g.gastos.find((x) => x.id === h.gasto)?.eliminado) restaurable.add(h.id);
  }
  return `<div class="sec">${txt('Revisiones')} · ${pendientes.length ? cuantos(pendientes.length, 'pendiente', 'pendientes') : txt('ninguna pendiente')}</div>
    ${pendientes.map((x) => {
      if (x.revision.tipo === 'edicion') return tarjetaEdicion(g, x);
      // Petición de revisión de antes del 10/12/2026.
      const r = x.revision;
      const mia = r.autor === g.yo;
      const msj = r.mensaje ? ': ' + txt('«{x}»', { x: esc(r.mensaje) }) : '.';
      const pide = mia ? txt('Pides revisarlo{msj}', { msj }) : txt('{nombre} pide revisarlo{msj}', { nombre: esc(A.miembro(g, r.autor).nombre), msj });
      const p = A.propuesta(x);
      // Decide cualquiera menos quien la pidió; quien la pidió puede retirarla.
      const botones = mia
        ? `<p class="mut">${txt('Esperando a que otra persona la revise.')}</p><div class="botones"><button class="btn" data-a="dejar" data-v="${x.id}">${txt('Retirar la petición')}</button></div>`
        : p.hay
          ? `<div class="botones"><button class="btn pri" data-a="aceptar" data-v="${x.id}">${txt('Aceptar cambio')}</button><button class="btn" data-a="dejar" data-v="${x.id}">${txt('Dejar como está')}</button></div>`
          : `<div class="botones"><button class="btn pri" data-a="dejar" data-v="${x.id}">${txt('Marcar como revisado')}</button></div>`;
      return `<div class="card aire revision"><div class="fila entre t"><span class="g">${esc(x.concepto)}</span><span>${formato(x.importe)}</span></div><p class="peq">${pide}</p>${p.hay ? cambioDe(g, p) : ''}${botones}</div>`;
    }).join('')}
    <div class="sec" data-mv="historial-t">${txt('Historial de cambios')}</div>
    <div class="card" data-mv="historial">${historial.map((h) => {
      // En un alta, quien apunta puede no ser quien paga: se dice quién pagó y se enseña a la derecha.
      const pagador = h.tipo === 'alta' ? g.gastos.find((x) => x.id === h.gasto)?.pagador : null;
      return `<div class="row arriba">${avatar(A.miembro(g, h.autor), 32)}
      <span class="g peq">${h.auto ? '' : `${esc(A.quien(g, h.autor))} `}${textoDe(g, h, h.autor === g.yo)}<br><span class="mut">${pagador ? `${pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, pagador).nombre) })} · ` : ''}${momento(h.hora)}</span></span>
      ${pagador ? `<span class="paga">${avatar(A.miembro(g, pagador), 28)}${txt('pagó')}</span>` : ''}
      ${restaurable.has(h.id) ? `<button class="chip t44" data-a="restaurar" data-v="${h.gasto}">${txt('Restaurar')}</button>` : ''}</div>`;
    }).join('') || `<div class="row mut">${txt('Aquí aparecerá todo lo que pase en el grupo.')}</div>`}</div>`;
}
