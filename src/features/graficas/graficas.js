// Pestaña Gráficas: tres cifras, el camino del viaje, quién ha pagado, rosco de categorías y la línea de gasto por día.
import * as A from '../../lib/almacen.js?v=0.9.35';
import { catInfo } from '../../lib/categorias.js?v=0.9.35';
import { diaLargo, diaMini, diaCorto, rango } from '../../lib/fechas.js?v=0.9.35';
import { formato } from '../../domain/dinero.js?v=0.9.35';
import { serieDias } from '../../domain/dias.js?v=0.9.35';
import { paradas } from '../../domain/viaje.js?v=0.9.35';
import { bandera, nombrePais } from '../../lib/lugares.js?v=0.9.35';
import { esc, icono, cuantos } from '../../ui/html.js?v=0.9.35';
import { txt } from '../../lib/idioma.js?v=0.9.35';

const ETIQUETAS = 5;  // cuántas fechas caben bajo la línea cuando hay muchos días
const ARRIBA = 6;     // % libre sobre el pico, para que no toque el borde
const pct = (parte, total) => Math.round((parte / (total || 1)) * 100);

/** Rosco de categorías: cada arco es un círculo con el trazo cortado (perímetro 100). El total va en el centro. */
function rosco(g, cats, porCat, total) {
  const hueco = cats.length > 1 ? 0.9 : 0; // separación entre arcos
  let ido = 0;
  const arcos = cats.map((c) => {
    const parte = (porCat[c] / (total || 1)) * 100;
    const largo = Math.max(0.2, parte - hueco);
    const arco = `<circle cx="21" cy="21" r="15.915" style="stroke:var(${catInfo(g, c).c})" stroke-dasharray="${largo.toFixed(2)} ${(100 - largo).toFixed(2)}" stroke-dashoffset="${(25 - ido).toFixed(2)}"/>`;
    ido += parte;
    return arco;
  });
  return `<div class="rosco"><svg viewBox="0 0 42 42" role="img" aria-label="${txt('Reparto del gasto por categorías')}">${arcos.join('')}</svg><div><span class="mut">${txt('Total')}</span><b>${formato(total)}</b></div></div>`;
}

// ---------- El viaje (SPEC 3.35) ----------

/** Tarjeta «El viaje»: la lista de paradas, solo en viajes (SPEC 3.37) y si algún gasto tiene ciudad. El camino se ve en el mapa de Inicio. */
function tarjetaViaje(g, k) {
  if (!A.esViaje(g)) return '';
  const r = paradas(k.vivos);
  if (!r.paradas.length) return '';
  // Con un solo país, las paradas en otro (una escala, un aeropuerto) llevan su bandera y su nombre; con varios destinos, todas.
  const ds = A.destinosDe(g);
  const casa = ds.length > 1 ? null : ds[0] ?? r.paradas[0].pais;
  const fuera = (p) => (p.pais !== casa ? ` · ${bandera(p.pais)} ${esc(nombrePais(p.pais))}` : '');
  const dias = Math.round((Date.parse(r.paradas.at(-1).hasta) - Date.parse(r.paradas[0].desde)) / 864e5) + 1;
  const filas = r.paradas.map((p, i) => `<li><i>${i + 1}</i><span class="g"><span class="t">${esc(p.ciudad)}</span>
    <span class="mut">${rango(p.desde, p.hasta)} · ${cuantos(p.gastos.length, 'gasto', 'gastos')}${fuera(p)}</span></span><b>${formato(p.total)}</b></li>`).join('');
  return `<div class="card aire vj"><div class="fila entre"><div class="t">${txt('El viaje')}</div><span class="mut peq">${cuantos(r.ciudades, 'ciudad', 'ciudades')} · ${cuantos(dias, 'día', 'días')}</span></div>
    <ol class="vj-paradas">${filas}</ol>
    ${r.sinCiudad ? `<p class="mut peq">${txt('{length} sin ciudad, apuntados antes de salir o sin ubicación.', { length: cuantos(r.sinCiudad, 'gasto', 'gastos') })}</p>` : ''}</div>`;
}

export function tabGraficas(g, k) {
  const n = g.miembros.length || 1;
  const cifras = [[txt('Total'), formato(k.total)], [txt('Por persona'), formato(Math.round(k.total / n))], [txt('Gastos'), k.vivos.length]];
  const mayorPago = Math.max(1, ...k.orden.map((id) => k.pagado[id]));
  const pagadores = [...k.orden].sort((a, b) => k.pagado[b] - k.pagado[a]);

  const porCat = {};
  for (const x of k.vivos) porCat[A.catDe(x)] = (porCat[A.catDe(x)] ?? 0) + x.importe;
  const cats = Object.keys(porCat).sort((a, b) => porCat[b] - porCat[a]);

  return `<div class="kpis">${cifras.map(([t, v]) => `<div class="card kpi"><div class="mut">${t}</div><b>${v}</b></div>`).join('')}</div>
    ${tarjetaViaje(g, k)}
    <div class="card aire"><div class="t">${txt('Quién ha pagado')}</div>
      ${pagadores.map((id) => `<div><div class="fila entre peq"><b>${esc(A.quien(g, id))}</b><b>${formato(k.pagado[id])} · ${txt('{x} %', { x: pct(k.pagado[id], k.total) })}</b></div>
        <div class="track"><i style="--w:${(k.pagado[id] / mayorPago) * 100}%;--c:var(--av-${A.miembro(g, id).color})"></i></div></div>`).join('')}</div>
    <div class="card aire"><div class="t">${txt('Gastos por categoría')}</div>
      ${cats.length ? `${rosco(g, cats, porCat, k.total)}
      <div class="leyenda">${cats.map((c) => `<button data-a="categoria" data-v="${esc(c)}" aria-label="${txt('Ver los gastos de {nombre}', { nombre: esc(catInfo(g, c).n) })}"><i style="--c:var(${catInfo(g, c).c})"></i>${esc(catInfo(g, c).n)}<span class="mut">${formato(porCat[c])} · ${txt('{x} %', { x: pct(porCat[c], k.total) })}</span></button>`).join('')}</div>
      <p class="mut peq">${txt('Toca una categoría para ver sus gastos.')}</p>` : `<p class="mut">${txt('Aún no hay gastos que repartir en categorías.')}</p>`}
      <p class="mut">${txt('La IA asigna la categoría a partir de la descripción. Puedes corregirla al editar un gasto.')}</p></div>
    <div class="card aire"><div class="t">${txt('Gasto por día')}</div>
      ${linea(serieDias(k.vivos)) || `<p class="mut">${txt('Sin gastos todavía.')}</p>`}</div>`;
}

/** Desglose de una categoría (SPEC 3.8): su total, su porcentaje y sus gastos de mayor a menor. Tocar uno abre su detalle. */
export function hojaCategoria(g, k, cat) {
  const c = catInfo(g, cat);
  const suyos = k.vivos.filter((x) => A.catDe(x) === cat).sort((a, b) => b.importe - a.importe || (a.creado < b.creado ? 1 : -1));
  const total = suyos.reduce((a, x) => a + x.importe, 0);
  return `<div class="grab"></div>
    <div class="fila"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span><div class="g"><h1>${esc(c.n)}</h1><div class="mut">${txt('{length} · {total} % del grupo', { length: cuantos(suyos.length, 'gasto', 'gastos'), total: pct(total, k.total) })}</div></div><b class="t">${formato(total)}</b></div>
    <div class="card">${suyos.map((x) => `<button class="row" data-a="detalle" data-v="${x.id}">
      <span class="g"><span class="t">${esc(x.concepto)}</span><span class="mut">${x.pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, x.pagador).nombre) })} · ${diaCorto(x.fecha)}${x.categoria === 'ia' ? '' : ` ${txt('· a mano')}`}</span></span>
      <span class="r"><span class="t">${formato(x.importe)}</span><span class="mut">${txt('{x} %', { x: pct(x.importe, total) })}</span></span></button>`).join('')}</div>
    <p class="mut peq">${txt('Toca un gasto para verlo y, si hace falta, corregir su categoría.')}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cerrar')}</button></div>`;
}

// ---------- Gasto por día: una línea que se recorre con el dedo (SPEC 3.8) ----------

/** Posición de un día en el lienzo, en % del ancho y del alto. */
const px = (i, n) => (n > 1 ? (i / (n - 1)) * 100 : 50);
const py = (total, mayor) => ARRIBA + (1 - total / (mayor || 1)) * (100 - ARRIBA);

/** El trazo de la línea: curvas suaves que nunca pasan por encima ni por debajo de sus puntos. */
function trazo(dias, mayor) {
  const n = dias.length;
  const y = (i) => py(dias[i].total, mayor).toFixed(2);
  if (n === 1) return `M0,${y(0)} L100,${y(0)}`;
  let d = `M0,${y(0)}`;
  for (let i = 1; i < n; i++) {
    const medio = ((px(i - 1, n) + px(i, n)) / 2).toFixed(2);
    d += ` C${medio},${y(i - 1)} ${medio},${y(i)} ${px(i, n).toFixed(2)},${y(i)}`;
  }
  return d;
}

/** Qué días llevan fecha debajo: todos si caben, y si no unos pocos repartidos, con el primero y el último. */
function conFecha(n) {
  if (n <= 7) return [...Array(n).keys()];
  return [...new Set(Array.from({ length: ETIQUETAS }, (_, j) => Math.round((j * (n - 1)) / (ETIQUETAS - 1))))];
}

const leido = (d) => `${diaLargo(d.fecha)}, ${formato(d.total)}`;

function linea({ dias, mayor, pico }) {
  const n = dias.length;
  if (!n) return '';
  const camino = trazo(dias, mayor);
  const serie = esc(JSON.stringify(dias.map((d) => [d.fecha, d.total])));
  return `<div class="linea" role="slider" tabindex="0" aria-label="${txt('Gasto por día')}" aria-valuemin="0" aria-valuemax="${n - 1}" aria-valuenow="${pico}" aria-valuetext="${esc(leido(dias[pico]))}" data-serie="${serie}" data-mayor="${mayor}" style="--x:${px(pico, n)}%;--y:${py(dias[pico].total, mayor)}%">
      <div class="linea-cab"><span class="mut peq" data-dia>${diaLargo(dias[pico].fecha)}</span><b data-total>${formato(dias[pico].total)}</b></div>
      <div class="linea-plano"><svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
          <defs><linearGradient id="linea-relleno" x1="0" y1="0" x2="0" y2="1"><stop class="r0" offset="0"/><stop class="r1" offset="1"/></linearGradient></defs>
          <path class="area" fill="url(#linea-relleno)" d="${camino} L100,100 L0,100 Z"/><path class="trazo" d="${camino}"/></svg>
        <i class="guia"></i><i class="punto"></i></div>
      <div class="linea-dias" aria-hidden="true">${conFecha(n).map((i) => `<span data-i="${i}" class="${i === pico ? 'on' : ''}" style="--x:${px(i, n)}%">${diaMini(dias[i].fecha)}</span>`).join('')}</div>
    </div>`;
}

/** Selecciona el día `i`: mueve la guía y el punto y cambia la cifra de arriba. */
function elige(el, i) {
  const serie = JSON.parse(el.dataset.serie);
  const n = serie.length;
  i = Math.max(0, Math.min(n - 1, i));
  if (String(i) === el.getAttribute('aria-valuenow')) return;
  const d = { fecha: serie[i][0], total: serie[i][1] };
  el.style.setProperty('--x', `${px(i, n)}%`);
  el.style.setProperty('--y', `${py(d.total, Number(el.dataset.mayor))}%`);
  el.querySelector('[data-dia]').textContent = diaLargo(d.fecha);
  el.querySelector('[data-total]').textContent = formato(d.total);
  el.setAttribute('aria-valuenow', String(i));
  el.setAttribute('aria-valuetext', leido(d));
  for (const s of el.querySelectorAll('.linea-dias span')) s.classList.toggle('on', Number(s.dataset.i) === i);
}

/** El día más cercano al dedo. */
function bajoElDedo(el, ev) {
  const r = el.querySelector('.linea-plano').getBoundingClientRect();
  const n = JSON.parse(el.dataset.serie).length;
  elige(el, Math.round(((ev.clientX - r.left) / (r.width || 1)) * (n - 1)));
}

if (typeof document !== 'undefined') {
  document.addEventListener('pointerdown', (ev) => {
    const el = ev.target.closest?.('.linea');
    if (!el) return;
    el.setPointerCapture?.(ev.pointerId);
    bajoElDedo(el, ev);
  });
  // Con el dedo o el ratón pulsado, la guía sigue al puntero aunque se salga de la gráfica.
  document.addEventListener('pointermove', (ev) => {
    const el = ev.target.closest?.('.linea');
    if (el?.hasPointerCapture?.(ev.pointerId)) bajoElDedo(el, ev);
  });
  document.addEventListener('keydown', (ev) => {
    const el = ev.target.closest?.('.linea');
    if (!el) return;
    const ahora = Number(el.getAttribute('aria-valuenow'));
    const a = { ArrowLeft: ahora - 1, ArrowDown: ahora - 1, ArrowRight: ahora + 1, ArrowUp: ahora + 1, Home: 0, End: Infinity }[ev.key];
    if (a === undefined) return;
    ev.preventDefault();
    elige(el, a);
  });
}
