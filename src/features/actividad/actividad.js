// Pestaña Actividad: ediciones en revisión e historial de cambios (solo crece).
import { nombrePais } from '../../lib/lugares.js?v=0.9.16';
import * as A from '../../lib/almacen.js?v=0.9.16';
import { momento } from '../../lib/fechas.js?v=0.9.16';
import { formato } from '../../domain/dinero.js?v=0.9.16';
import { etiquetaMoneda } from '../../domain/monedas.js?v=0.9.16';
import { esc, avatar, cuantos } from '../../ui/html.js?v=0.9.16';
import { catInfo } from '../../lib/categorias.js?v=0.9.16';
import { txt } from '../../lib/idioma.js?v=0.9.16';

/** Lo que hizo cada entrada del historial, en una frase. Si la hice yo, en segunda persona. */
function textoDe(g, h, yo) {
  const c = `<b>${esc(h.concepto ?? '')}</b>`;
  const v = (el, tu) => (yo ? tu : el);
  switch (h.tipo) {
    case 'alta': return h.auto ? txt('Se apuntó solo {c} · {importe}', { c, importe: formato(h.despues) }) : `${v(txt('añadió'), txt('añadiste'))} ${c} · ${formato(h.despues)}`;
    case 'repite': return `${v(txt('hizo fijo'), txt('hiciste fijo'))} ${c}${h.nota ? `: ${esc(h.nota.toLowerCase())}` : ''}`;
    case 'repite-cambio': return txt('{v} el fijo {c}{x}', { v: v('cambió', 'cambiaste'), c, x: h.nota ? `: ${esc(h.nota.toLowerCase())}` : '' });
    case 'repite-fin': return txt('{v} de repetir {c}', { v: v('dejó', 'dejaste'), c });
    case 'edicion':
      if (h.vuelta) return txt('{v} {c} a como estaba{x}', { v: v('devolvió', 'devolviste'), c, x: h.antes !== h.despues ? `: ${formato(h.antes)} → ${formato(h.despues)}` : '' });
      return `${v(txt('editó'), 'editaste')} ${c}${h.antes !== h.despues ? `: ${formato(h.antes)} → ${formato(h.despues)}` : ''}`;
    case 'edicion-aprobada': return txt('{v} la edición de {c}', { v: v('aprobó', 'aprobaste'), c });
    case 'borrado': return `${v(txt('eliminó'), 'eliminaste')} ${c} · ${formato(h.despues)}`;
    case 'restauracion': return `${v(txt('restauró'), 'restauraste')} ${c} · ${formato(h.despues)}`;
    case 'revision': return `${v(txt('pidió'), 'pediste')} revisar ${c}${h.nota ? `: «${esc(h.nota)}»` : ''}${propone(g, h)}`;
    case 'revision-cerrada': return txt('{v} la revisión de {c}', { v: v('cerró', 'cerraste'), c });
    case 'revision-retirada': return txt('{v} la petición de revisar {c}', { v: v('retiró', 'retiraste'), c });
    case 'cambio-aceptado':
      // Las entradas de antes del 08/12/2026 solo guardaban cuántas personas quedaban.
      if (h.entre == null) return txt('{v} el cambio en {c}: ahora entre {despues}', { v: v('aceptó', 'aceptaste'), c, despues: h.despues });
      return txt('{v} el cambio en {c}{x}{x2}', { v: v('aceptó', 'aceptaste'), c, x: h.antes !== h.despues ? `: ${formato(h.antes)} → ${formato(h.despues)}` : '', x2: h.quitar ? `${h.antes !== h.despues ? ',' : ':'} sale ${esc(A.quien(g, h.quitar))}` : '' });
    case 'pago': return txt('{v} un pago: {nombre} → {nombre2} · {importe}', { v: v('marcó', 'marcaste'), nombre: esc(A.quien(g, h.pago?.de)), nombre2: esc(A.quien(g, h.pago?.a)), importe: formato(h.despues) });
    case 'pago-quitado': return txt('{v} un pago: {nombre} → {nombre2} · {importe}', { v: v('desmarcó', 'desmarcaste'), nombre: esc(A.quien(g, h.pago?.de)), nombre2: esc(A.quien(g, h.pago?.a)), importe: formato(h.despues) });
    case 'nombre': return txt('{v} el nombre del grupo{x}', { v: v('cambió', 'cambiaste'), x: h.nota ? ` a «${esc(h.nota)}»` : '' });
    case 'icono': return h.nota ? txt('{v} el icono {nombre} al grupo', { v: v('puso', 'pusiste'), nombre: esc(h.nota) }) : txt('{v} el icono del grupo', { v: v('quitó', 'quitaste') });
    case 'moneda': return txt('{v} el grupo en {nombre}', { v: v('puso', 'pusiste'), nombre: esc(etiquetaMoneda(h.nota)) });
    case 'lugar': return h.nota ? txt('{v} el grupo en {nombre}', { v: v('puso', 'pusiste'), nombre: esc(h.nota.replace(/(^|, )([A-Z]{2})$/, (_, antes, iso) => antes + nombrePais(iso))) }) : txt('{v} el lugar del grupo', { v: v('quitó', 'quitaste') });
    case 'miembro': return txt('{v} al grupo con el enlace', { v: v('se unió', 'te uniste') });
    case 'grupo': return txt('{v} el grupo{x}', { v: v('creó', 'creaste'), x: h.despues ? ` y ${v('añadió', 'añadiste')} a ${cuantos(h.despues, 'persona', 'personas')}` : '' });
    default: return '';
  }
}

/** Lo propuesto en una petición de revisión, para el historial: «· propone 60,00 € → 45,00 €, sin Leo». */
function propone(g, h) {
  const partes = [h.despues != null ? `${formato(h.antes)} → ${formato(h.despues)}` : '', h.quitar ? `sin ${esc(A.quien(g, h.quitar))}` : ''].filter(Boolean);
  return partes.length ? txt(' · propone {join}', { join: partes.join(', ') }) : '';
}

/** Tabla del antes y el después de una revisión pendiente (SPEC 3.6). */
function cambioDe(g, p) {
  const fila = (que, antes, despues) => `<div class="fila entre"><span class="mut">${que}</span><span>${antes} → <b>${despues}</b></span></div>`;
  return `<div class="cambio-propuesto">
    ${p.importe[0] !== p.importe[1] ? fila(txt('Importe'), formato(p.importe[0]), formato(p.importe[1])) : ''}
    ${p.fuera ? fila(txt('Personas'), `entre ${p.personas[0]}`, txt('entre {x}, sin {nombre}', { x: p.personas[1], nombre: esc(A.quien(g, p.fuera)) })) : ''}
    ${p.sinFijos ? fila(txt('Reparto'), txt('a medida'), txt('a partes iguales')) : ''}
    ${p.parte[0] != null || p.parte[1] != null ? fila(p.fijos[0] || p.fijos[1] ? txt('El resto, cada uno') : txt('Por persona'), p.parte[0] == null ? '—' : formato(p.parte[0]), p.parte[1] == null ? '—' : formato(p.parte[1])) : ''}</div>`;
}

/** Antes y después de una edición en revisión (SPEC 3.6): solo lo que ha cambiado. */
function edicionDe(g, x) {
  const c = A.comparaEdicion(x.revision.antes, x);
  const fila = (que, antes, despues) => `<div class="fila entre"><span class="mut">${que}</span><span>${antes} → <b>${despues}</b></span></div>`;
  const quien = (id) => esc(A.quien(g, id));
  const cat = (id) => esc(id === 'ia' ? txt('Automática') : catInfo(g, id).n);
  const personas = c.personas && [c.personas.sale.length ? `sin ${c.personas.sale.map(quien).join(', ')}` : '', c.personas.entra.length ? `con ${c.personas.entra.map(quien).join(', ')}` : ''].filter(Boolean).join(', ');
  return `<div class="cambio-propuesto">
    ${c.concepto ? fila(txt('Concepto'), esc(c.concepto[0]), esc(c.concepto[1])) : ''}
    ${c.importe ? fila(txt('Importe'), formato(c.importe[0]), formato(c.importe[1])) : ''}
    ${c.pagador ? fila(txt('Pagó'), quien(c.pagador[0]), quien(c.pagador[1])) : ''}
    ${c.personas ? fila(txt('Personas'), `entre ${c.personas.cuantas[0]}`, txt('entre {x}, {personas}', { x: c.personas.cuantas[1], personas })) : ''}
    ${c.reparto ? fila(txt('Reparto'), c.reparto[0] ? txt('a medida') : txt('a partes iguales'), c.reparto[1] ? txt('a medida') : txt('a partes iguales')) : ''}
    ${c.parte && (x.participantes.length > 1 || x.revision.antes.participantes.length > 1) ? fila(x.fijos || x.revision.antes.fijos ? txt('El resto, cada uno') : txt('A cada uno'), c.parte[0] == null ? '—' : formato(c.parte[0]), c.parte[1] == null ? '—' : formato(c.parte[1])) : ''}
    ${c.categoria ? fila(txt('Categoría'), cat(c.categoria[0]), cat(c.categoria[1])) : ''}
    ${c.ticket ? fila(txt('Foto del ticket'), c.ticket[0] ? 'con foto' : txt('sin foto'), !c.ticket[1] ? 'quitada' : c.ticket[0] ? 'cambiada' : txt('añadida')) : ''}
    ${c.lineas ? fila(txt('Líneas del ticket'), c.lineas[0] ? 'repartidas' : txt('sin líneas'), !c.lineas[1] ? 'quitadas' : c.lineas[0] ? 'cambiadas' : txt('añadidas')) : ''}</div>`;
}

/** Tarjeta de una edición pendiente: la revisa cualquiera menos quien la hizo. */
function tarjetaEdicion(g, x) {
  const mia = x.revision.autor === g.yo;
  const botones = mia
    ? `<p class="mut">${txt('Esperando a que otra persona lo revise.')}</p>`
    : `<div class="botones"><button class="btn pri" data-a="aprobar" data-v="${x.id}">${txt('Aprobar')}</button><button class="btn" data-a="como-estaba" data-v="${x.id}">${txt('Volver a como estaba')}</button></div>`;
  return `<div class="card aire revision"><div class="fila entre t"><span class="g">${esc(x.concepto)}</span><span>${formato(x.importe)}</span></div>
    <p class="peq">${mia ? txt('Lo editaste') : txt('{nombre} lo editó', { nombre: esc(A.miembro(g, x.revision.autor).nombre) })}. Ya cuenta así en los saldos.</p>${edicionDe(g, x)}${botones}</div>`;
}

export function tabActividad(g, k) {
  const pendientes = k.vivos.filter((x) => x.revision);
  const historial = g.historial.map((h, i) => [h, i]).sort((a, b) => Date.parse(b[0].hora) - Date.parse(a[0].hora) || b[1] - a[1]).map(([h]) => h);
  // Un gasto eliminado se restaura desde su última entrada de borrado.
  const restaurable = new Set();
  const vistos = new Set();
  for (const h of historial) {
    if (h.tipo !== 'borrado' || vistos.has(h.gasto)) continue;
    vistos.add(h.gasto);
    if (g.gastos.find((x) => x.id === h.gasto)?.eliminado) restaurable.add(h.id);
  }
  return `<div class="sec">${txt('Revisiones ·')} ${pendientes.length ? cuantos(pendientes.length, 'pendiente', 'pendientes') : txt('ninguna pendiente')}</div>
    ${pendientes.map((x) => {
      if (x.revision.tipo === 'edicion') return tarjetaEdicion(g, x);
      // Petición de revisión de antes del 10/12/2026.
      const r = x.revision;
      const mia = r.autor === g.yo;
      const pide = `${mia ? txt('Pides') : `${esc(A.miembro(g, r.autor).nombre)} pide`} revisarlo${r.mensaje ? `: «${esc(r.mensaje)}»` : '.'}`;
      const p = A.propuesta(x);
      // Decide cualquiera menos quien la pidió; quien la pidió puede retirarla.
      const botones = mia
        ? `<p class="mut">${txt('Esperando a que otra persona la revise.')}</p><div class="botones"><button class="btn" data-a="dejar" data-v="${x.id}">${txt('Retirar la petición')}</button></div>`
        : p.hay
          ? `<div class="botones"><button class="btn pri" data-a="aceptar" data-v="${x.id}">${txt('Aceptar cambio')}</button><button class="btn" data-a="dejar" data-v="${x.id}">${txt('Dejar como está')}</button></div>`
          : `<div class="botones"><button class="btn pri" data-a="dejar" data-v="${x.id}">${txt('Marcar como revisado')}</button></div>`;
      return `<div class="card aire revision"><div class="fila entre t"><span class="g">${esc(x.concepto)}</span><span>${formato(x.importe)}</span></div><p class="peq">${pide}</p>${p.hay ? cambioDe(g, p) : ''}${botones}</div>`;
    }).join('')}
    <div class="sec">${txt('Historial de cambios')}</div>
    <div class="card">${historial.map((h) => {
      // En un alta, quien apunta puede no ser quien paga: se dice quién pagó y se enseña a la derecha.
      const pagador = h.tipo === 'alta' ? g.gastos.find((x) => x.id === h.gasto)?.pagador : null;
      return `<div class="row arriba">${avatar(A.miembro(g, h.autor), 32)}
      <span class="g peq">${h.auto ? '' : `${esc(A.quien(g, h.autor))} `}${textoDe(g, h, h.autor === g.yo)}<br><span class="mut">${pagador ? `${pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, pagador).nombre) })} · ` : ''}${momento(h.hora)}</span></span>
      ${pagador ? `<span class="paga">${avatar(A.miembro(g, pagador), 28)}${txt('pagó')}</span>` : ''}
      ${restaurable.has(h.id) ? `<button class="chip t44" data-a="restaurar" data-v="${h.gasto}">${txt('Restaurar')}</button>` : ''}</div>`;
    }).join('') || `<div class="row mut">${txt('Aquí aparecerá todo lo que pase en el grupo.')}</div>`}</div>`;
}
