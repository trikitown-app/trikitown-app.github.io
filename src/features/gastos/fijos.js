// Gastos fijos de los grupos «Casa o recurrente»: la fila «Se repite» de Nuevo gasto, la lista fina
// de fijos arriba en Gastos y el panel para cambiar o dejar de repetir uno. Todo con desplegables.
import * as A from '../../lib/almacen.js?v=0.9.19';
import { formato } from '../../domain/dinero.js?v=0.9.19';
import { simbolo } from '../../domain/monedas.js?v=0.9.19';
import { MAXIMOS, UNIDADES, SEMANA, textoRegla, textoCorto, siguiente } from '../../domain/repetir.js?v=0.9.19';
import { diaLargo, hoy } from '../../lib/fechas.js?v=0.9.19';
import { esc } from '../../ui/html.js?v=0.9.19';

/** Gastos típicos de una casa, para empezar cuando aún no hay ninguno fijo. */
export const SUGERIDOS = ['Alquiler', 'Luz', 'Agua', 'Internet', 'Comunidad', 'Netflix'];
/** Los de importe que cambia cada vez. Al sugerirlos, ya vienen como variables. */
const VARIABLES = new Set(['Luz', 'Agua', 'Gas']);
export const esVariable = (concepto) => VARIABLES.has(concepto);

const opcion = (v, texto, actual) => `<option value="${v}"${String(v) === String(actual) ? ' selected' : ''}>${texto}</option>`;
/** El texto de la opción elegida (o de la primera), para pintarlo encima del desplegable. */
const elegida = (opciones) => (opciones.match(/<option[^>]* selected>([^<]*)</) ?? opciones.match(/<option[^>]*>([^<]*)</))?.[1] ?? '';
/**
 * Un desplegable del sistema (en el iPhone, la rueda), con su flecha. Lo que se ve es una pastilla con el texto
 * de lo elegido, alineado a la derecha; el select va encima, invisible, para que el toque abra la rueda.
 * (El select a la vista centra el texto a su manera en cada navegador y las filas quedaban descolocadas.)
 */
const desplegable = (id, etiqueta, opciones) => `<span class="dd"><span class="dd-v" aria-hidden="true">${elegida(opciones)}</span><select id="${id}" aria-label="${etiqueta}">${opciones}</select></span>`;

/** «Cada [N] [días / semanas / meses]» y «Qué día», según la unidad. `p`: prefijo de los ids. */
function filasCada(p, r) {
  const numeros = Array.from({ length: MAXIMOS[r.unidad] }, (_, i) => opcion(i + 1, i + 1, r.cada)).join('');
  const unidades = Object.entries(UNIDADES).map(([u, [uno, varios]]) => opcion(u, r.cada === 1 ? uno : varios, r.unidad)).join('');
  let dia = '';
  if (r.unidad === 'm') {
    const dias = Array.from({ length: 31 }, (_, i) => opcion(i + 1, `Día ${i + 1}`, r.dia)).join('') + opcion(0, 'Último día', r.dia);
    dia = `<div class="row aj"><span class="g">Qué día</span>${desplegable(`${p}-dia`, 'Día del mes', dias)}</div>`;
  } else if (r.unidad === 's') {
    const dias = SEMANA.map((d, i) => opcion(i + 1, d[0].toUpperCase() + d.slice(1), r.dia)).join('');
    dia = `<div class="row aj"><span class="g">Qué día</span>${desplegable(`${p}-dia`, 'Día de la semana', dias)}</div>`;
  }
  return `<div class="row aj"><span class="g">Cada</span><span class="dds">${desplegable(`${p}-cada`, 'Cada cuántos', numeros)}${desplegable(`${p}-unidad`, 'Días, semanas o meses', unidades)}</span></div>${dia}
    <div class="row aj"><span class="g">Importe</span>${desplegable(`${p}-imp`, 'Importe', opcion('fijo', 'Siempre igual', r.variable ? 'variable' : 'fijo') + opcion('variable', 'Cambia cada vez', r.variable ? 'variable' : 'fijo'))}</div>`;
}

/** La frase que resume lo elegido, bajo los desplegables. */
export function fraseRepite(r) {
  const cuando = r.unidad === 'd' ? `${textoRegla(r)}, desde hoy` : textoRegla(r);
  return `${cuando}. ${r.variable ? 'Ese día se pregunta cuánto ha sido.' : 'Se apunta solo.'}`;
}

/**
 * La fila «Se repite» de Nuevo gasto, solo en Casa. Desplegada, los desplegables de cada cuánto, qué día e importe.
 * @param {{ cada: number, unidad: 'd'|'s'|'m', dia: number, variable: boolean }|null} rep
 */
export function bloqueRepite(rep) {
  const on = !!rep;
  return `<div class="col" id="f-repite"><div class="card repite">
    <div class="row aj"><span class="g">Se repite</span><div class="seg" data-n="2" data-i="${on ? 1 : 0}" role="group" aria-label="Se repite"><i></i>
      <button class="${on ? '' : 'on'}" data-a="frepite" data-v="no" aria-pressed="${!on}">No</button><button class="${on ? 'on' : ''}" data-a="frepite" data-v="si" aria-pressed="${on}">Sí</button></div></div>
    ${on ? filasCada('f-rep', rep) : ''}</div>
    ${on ? `<p class="mut" id="f-rep-frase">${fraseRepite(rep)}</p>` : ''}</div>`;
}

/** Arriba en Nuevo gasto, cuando se apunta un fijo de importe variable que ha llegado. */
export const avisoPendiente = (r, fecha) => `<p class="mut peq">${esc(r.concepto)} · ${diaLargo(fecha)}. Escribe cuánto ha sido.</p>`;

/** Las filas finas de los fijos, arriba en Gastos: nombre, cuándo, quién paga e importe. Los variables que han llegado piden su importe. */
export function listaFijos(g) {
  const reglas = A.repetidos(g);
  if (!reglas.length) {
    if (g.repetidos?.length || (g.gastos ?? []).some((x) => !x.eliminado)) return '';
    return `<div class="card aire centro fijos-vacio"><div class="t">Empieza por lo que se paga cada mes</div>
      <p class="mut peq">Apúntalo una vez y se repite solo.</p>
      <div class="wrap">${SUGERIDOS.map((c) => `<button class="chip" data-a="nuevo-fijo" data-v="${c}">+ ${c}</button>`).join('')}</div></div>`;
  }
  const hoyEs = hoy();
  const filas = reglas.map((r) => {
    const pendiente = A.pendienteDe(r, hoyEs);
    const quien = r.pagador === g.yo ? 'tú' : esc(A.miembro(g, r.pagador).nombre);
    const derecha = pendiente ? '<span class="a acc">¿Cuánto?</span>' : r.variable ? `<span class="a mut">${formato(r.importe)} aprox.</span>` : `<span class="a">${formato(r.importe)}</span>`;
    const proximo = siguiente(r, r.hasta);
    const etiqueta = `${r.concepto}, ${textoRegla(r)}, paga ${quien}${pendiente ? ', falta el importe' : proximo ? `, el próximo el ${diaLargo(proximo)}` : ''}`;
    return `<button class="fino" data-a="${pendiente ? 'fijo-apunta' : 'fijo'}" data-v="${r.id}" aria-label="${esc(etiqueta)}">
      <i class="${pendiente ? 'pend' : ''}"></i><span class="n">${esc(r.concepto)}</span><span class="m">${textoCorto(r)} · ${quien}</span>${derecha}</button>`;
  }).join('');
  return `<div><div class="mut fila entre dia"><span>Gastos fijos</span><span>${reglas.length}</span></div><div class="card fijos">${filas}</div></div>`;
}

/**
 * Panel de un fijo: cada cuánto, qué día, importe y quién paga, con desplegables. Guardar o dejar de repetir.
 * @param {{ id: string, concepto: string, cada: number, unidad: 'd'|'s'|'m', dia: number, variable: boolean, importe: string, pagador: string }} R lo elegido en el panel
 */
export function hojaFijo(g, R) {
  const pagan = g.miembros.map((m) => opcion(m.id, esc(A.quien(g, m.id)), R.pagador)).join('');
  return `<div class="grab"></div><h1>${esc(R.concepto)}</h1>
    <div class="card resumen" id="fj-frase">${esc(textoRegla(R))}</div>
    <div class="card">${filasCada('fj', R)}
      ${R.variable ? '' : `<div class="row aj"><span class="g">Cuánto</span><span class="dd dd-imp"><input id="fj-importe" inputmode="decimal" autocomplete="off" enterkeyhint="done" aria-label="Importe" value="${esc(R.importe)}"><span class="dd-eur" aria-hidden="true">${esc(simbolo(g.moneda))}</span></span></div>`}
      <div class="row aj"><span class="g">Lo paga</span>${desplegable('fj-paga', 'Lo paga', pagan)}</div></div>
    <p class="mut">${R.variable ? 'El día que toque, se pregunta cuánto ha sido. ' : ''}Los cambios cuentan desde el próximo. Lo ya apuntado no cambia.</p>
    <button class="btn pri alto" data-a="fijo-guardar">Guardar</button>
    <button class="btn alto aviso" data-a="fijo-quitar">Dejar de repetir</button>`;
}
