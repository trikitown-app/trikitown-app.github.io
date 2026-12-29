// El día de un gasto (SPEC 3.3): el botón junto a la moneda y su rueda. En un viaje, cada día lleva al lado su ciudad (SPEC 3.35).
import * as A from '../../lib/almacen.js?v=0.9.54';
import { hoy, diaLargo } from '../../lib/fechas.js?v=0.9.54';
import { diasRueda, ciudadesDeDias } from '../../domain/ciudad.js?v=0.9.54';
import { clave } from '../../domain/viaje.js?v=0.9.54';
import { esc, icono, I } from '../../ui/html.js?v=0.9.54';
import { bandera } from '../../lib/lugares.js?v=0.9.54';
import { txt } from '../../lib/idioma.js?v=0.9.54';

/**
 * En el formulario (ver `Formulario` en hojas.js): `fecha`, el día elegido, o null si no se ha cambiado; `fechaIni`, el que tenía el gasto
 * al editarlo; `menuFecha`, la rueda está abierta; `ciudad`, la del día elegido y de dónde sale (ver `ciudadesDeDias`), o null.
 */

/** El alto de un día en la rueda, en píxeles: `--h-dia` en app.css. */
const ALTO = 44;
/** El día que tendrá el gasto si no se cambia. */
const deSalida = (F) => F.fechaIni ?? hoy();
/** El día que tendrá el gasto al guardar. */
const fechaDe = (F) => F.fecha ?? deSalida(F);

/** «Hoy», «Ayer» o «Martes 22 dic». */
export function textoDia(iso) {
  const dias = Math.round((Date.parse(hoy()) - Date.parse(iso)) / 864e5);
  return dias === 0 ? txt('Hoy') : dias === 1 ? txt('Ayer') : diaLargo(iso);
}

/** El botón del día, junto a la moneda; con otro día en un viaje, también su ciudad. En un gasto que se repite o que ya llega con su fecha no sale: el día lo pone la regla. */
export function chipFecha(F) {
  if (F.rep || F.pendiente) return '';
  const dia = textoDia(fechaDe(F)), ciudad = F.fecha && F.ciudad ? esc(F.ciudad.lugar.ciudad) : '';
  return `<button type="button" class="chip-mon chip-fecha${F.fecha ? ' on' : ''}" id="f-fecha" data-a="ffecha-abre" aria-haspopup="listbox" aria-expanded="${!!F.menuFecha}" aria-label="${txt('Día del gasto: {dia}', { dia: ciudad ? `${dia}, ${ciudad}` : dia })}">${icono(I.calendario)}<span class="cf-dia">${dia}</span>${ciudad ? `<span class="cf-ciudad">· ${ciudad}</span>` : ''}${icono(I.abajo)}</button>`;
}

/** Los gastos con los que se sabe dónde se estuvo cada día: los del grupo, sin el que se edita. */
const losDemas = (g, F) => g.gastos.filter((x) => !x.eliminado && !x.saldada && x.id !== F.id);
const elEditado = (g, F) => (F.id ? g.gastos.find((x) => x.id === F.id) : null);
/** ¿Lleva la rueda las ciudades? Solo en un viaje, y no si la del gasto está puesta a mano: esa no cambia con el día (SPEC 3.35). */
const conCiudades = (g, F) => A.esViaje(g) && elEditado(g, F)?.ciudadPor !== 'mano';

/**
 * Las filas de la rueda: un día y su ciudad, si se sabe. Un día con dos ciudades sale dos veces. El que ya tiene el gasto, solo una, con la suya.
 * @returns {{ dia: string, n: number, ciudad: import('../../domain/ciudad.js').Lugar|null }[]} `n`: cuál de las de ese día es
 */
function filasRueda(g, F) {
  const dias = diasRueda(hoy(), deSalida(F));
  if (!conCiudades(g, F)) return dias.map((dia) => ({ dia, n: 0, ciudad: null }));
  const suya = elEditado(g, F)?.lugar ?? null;
  return ciudadesDeDias(dias, losDemas(g, F)).flatMap((l, i) => {
    const dia = dias[i];
    if (dia === deSalida(F)) return [{ dia, n: 0, ciudad: suya ?? (l.length === 1 ? l[0].lugar : null) }];
    return l.length ? l.map((c, n) => ({ dia, n, ciudad: c.lugar })) : [{ dia, n: 0, ciudad: null }];
  });
}

/** Pone en el formulario la fila elegida («2026-12-22|0»): el día y su ciudad. Volver al día que ya tenía deja el gasto como estaba. */
export function eligeDia(g, F, fila) {
  const [dia, n] = fila.split('|');
  F.fecha = dia === deSalida(F) ? null : dia;
  F.ciudad = F.fecha && conCiudades(g, F) ? ciudadesDeDias([dia], losDemas(g, F))[0][Number(n)] ?? null : null;
}

/** Lo que se guarda de la ciudad. La única de los gastos de ese día no se guarda: se calcula al enseñarla (SPEC 3.35). */
export function ciudadParaGuardar(F) {
  const c = F.fecha ? F.ciudad : null;
  return c && c.por !== 'dia' ? { lugar: c.lugar, aMano: c.por === 'varias' } : undefined;
}

/** La rueda: el día de hoy abajo y los de antes encima, con la ciudad de cada uno al lado. Se gira con el dedo o se toca un día. */
export function menuFecha(g, F) {
  if (!F.menuFecha) return '';
  const filas = filasRueda(g, F), con = filas.some((x) => x.ciudad);
  const varios = new Set(filas.filter((x) => x.ciudad).map((x) => x.ciudad.pais)).size > 1;
  const suya = F.fecha && F.ciudad ? clave(F.ciudad.lugar) : null;
  const delDia = filas.filter((x) => x.dia === fechaDe(F));
  const elegida = delDia.find((x) => suya && x.ciudad && clave(x.ciudad) === suya) ?? delDia[0];
  const html = filas.map((x) => `<button type="button" class="rd-dia" role="option" aria-selected="${x === elegida}" data-a="ffecha" data-v="${x.dia}|${x.n}"><span>${textoDia(x.dia)}</span>${con ? `<span class="rd-ciudad">${x.ciudad ? `${varios ? `${bandera(x.ciudad.pais)} ` : ''}${esc(x.ciudad.ciudad)}` : ''}</span>` : ''}</button>`).join('');
  return `<div class="menu-mon menu-fecha${con ? ' con-ciudad' : ''}" id="f-menu-fecha"><div class="rueda-dias" id="f-dias" role="listbox" aria-label="${txt('Día del gasto')}">${html}</div></div>`;
}

/**
 * Pone en marcha la rueda recién abierta: la deja en el día elegido y avisa al pasar por cada uno.
 * El giro es el del propio navegador (inercia y freno en cada día); aquí solo se dibuja la curva.
 * @param {HTMLElement} caja
 * @param {{ pasa: (fila: string) => void, para: () => void }} avisa `pasa`: la fila que queda en el centro; `para`: ha dejado de girar
 */
export function giraRueda(caja, { pasa, para }) {
  const filas = [...caja.children];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let actual = filas.findIndex((f) => f.getAttribute('aria-selected') === 'true');
  let pintadas = [];
  let pide = 0;
  let fin = 0;
  const pinta = () => {
    pide = 0;
    if (!caja.isConnected) return; // se ha tocado un día con la rueda en marcha: ya cerrada, su posición es cero y pondría el primer día
    const en = caja.scrollTop / ALTO, i = Math.max(0, Math.min(filas.length - 1, Math.round(en)));
    const ahora = filas.slice(Math.max(0, i - 3), i + 4);
    for (const f of pintadas) if (!ahora.includes(f)) f.style.transform = f.style.opacity = '';
    pintadas = ahora;
    for (const f of ahora) {
      const d = filas.indexOf(f) - en;
      f.style.opacity = String(Math.max(0.2, 1 - Math.abs(d) * 0.25));
      f.style.transform = quieto ? '' : `perspective(400px) rotateX(${(d * -20).toFixed(1)}deg)`;
    }
    if (i === actual) return;
    filas[actual]?.setAttribute('aria-selected', 'false');
    filas[i].setAttribute('aria-selected', 'true');
    actual = i;
    pasa(filas[i].dataset.v);
  };
  caja.scrollTop = actual * ALTO;
  pinta();
  caja.addEventListener('scroll', () => {
    pide ||= requestAnimationFrame(pinta);
    clearTimeout(fin);
    fin = setTimeout(() => caja.isConnected && para(), 140);
  }, { passive: true });
}
