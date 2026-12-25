// Pestaña Gráficas, distinta para cada tipo de Triki. Viaje: el orden del viaje y el gasto por día. Plan: en qué se fue y lo más caro.
// Casa: el gasto por mes, por semana o por día, con los gastos fijos aparte. En los tres, quién ha pagado y el rosco de categorías.
import * as A from '../../lib/almacen.js?v=0.9.46';
import { catInfo } from '../../lib/categorias.js?v=0.9.46';
import { diaLargo, diaMini, diaCorto, diaMes, mesCorto, mesLargo, rango, hoy, semana } from '../../lib/fechas.js?v=0.9.46';
import { formato } from '../../domain/dinero.js?v=0.9.46';
import { serieDias, serieMeses, serieSemanas, semanasDelMes, ultimoDiaDe, mapaDias, domingo, otroMes } from '../../domain/dias.js?v=0.9.46';
import { ordenDelViaje, guionDelViaje } from '../../domain/viaje.js?v=0.9.46';
import { bandera, nombrePais } from '../../lib/lugares.js?v=0.9.46';
import { esc, icono, cuantos, I } from '../../ui/html.js?v=0.9.46';
import { txt } from '../../lib/idioma.js?v=0.9.46';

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

// ---------- Viaje: el orden (SPEC 3.35, rehecho el 22/12/2026) ----------

/**
 * «El orden del viaje»: el recorrido, que se construye de principio a fin al entrar (ui/movimiento.js): lo de antes de salir, cada país con sus
 * ciudades y, sin ciudades, los días con gastos. Sale siempre en un viaje; el mapa está en Inicio.
 */
function tarjetaViaje(orden, k) {
  const { pasos, mayor, sinCiudad } = guionDelViaje(orden, k.vivos, hoy());
  const titulo = `<div class="t">${txt('El orden del viaje')}</div>`;
  const boton = `<button class="enlace" data-a="mi-mapa">${icono(I.lugar)}${orden.ciudades ? txt('Cambiar el orden') : txt('Añadir ciudades')}</button>`;
  if (!pasos.length) return `<div class="card aire vj">${titulo}<p class="mut">${txt('Aún no hay países, ciudades ni gastos. En cuanto los haya, aquí verás el viaje en orden.')}</p>${boton}</div>`;
  let n = 0;
  const filas = pasos.map((p) => {
    const [dibujo, nombre] = {
      antes: () => [icono(MALETA), txt('Antes de salir')],
      pais: () => [bandera(p.pais), esc(nombrePais(p.pais))],
      ciudad: () => [++n, esc(p.ciudad)],
      dias: () => ['', p.desde === p.hasta ? diaLargo(p.desde) : rango(p.desde, p.hasta)],
    }[p.tipo]();
    const cuantosGastos = p.gastos ? cuantos(p.gastos, 'gasto', 'gastos') : '';
    const debajo = p.falta ? txt('Sin gastos todavía') : p.tipo === 'dias' || !p.desde ? cuantosGastos : `${rango(p.desde, p.hasta)} · ${cuantosGastos}`;
    return `<li class="vj-${p.tipo}${p.falta ? ' falta' : ''}${p.aqui ? ' aqui' : ''}" data-dia="${p.dia ? diaMes(p.dia) : ''}" data-suma="${p.suma}"><i aria-hidden="true">${dibujo}</i>
      <span class="g"><span class="t">${nombre}</span>${debajo || p.aqui ? `<span class="mut">${debajo}${p.aqui ? `${debajo ? ' · ' : ''}<b class="acc">${txt('Vais por aquí')}</b>` : ''}</span>` : ''}${p.tipo !== 'pais' && p.total > 0 ? `<span class="vj-barra"><i style="--w:${((p.total / (mayor || 1)) * 100).toFixed(1)}%"></i></span>` : ''}</span>
      <b>${p.gastos ? formato(p.total) : ''}</b></li>`;
  }).join('');
  const paises = new Set(orden.paises.map((p) => p.pais)).size;
  const resumen = [paises ? cuantos(paises, 'país', 'países') : '', orden.ciudades ? cuantos(orden.ciudades, 'ciudad', 'ciudades') : ''].filter(Boolean).join(' · ') || cuantos(k.vivos.length, 'gasto', 'gastos');
  return `<div class="card aire vj"><div class="fila entre">${titulo}${pasos.length > 1 ? `<button class="enlace vj-otra" data-a="vj-otra">${icono(REPITE)}${txt('Repetir')}</button>` : ''}</div>
    <div class="linea-cab"><span class="mut peq" data-vj-dia>${resumen}</span><b data-vj-suma>${formato(k.total)}</b></div>
    <ol class="vj-paradas">${filas}</ol>
    ${sinCiudad && orden.ciudades ? `<p class="mut peq">${txt('Además, {length} sin ciudad.', { length: cuantos(sinCiudad, 'gasto', 'gastos') })}</p>` : ''}
    ${boton}</div>`;
}
const MALETA = 'M4 9h16v10H4zM9 9V6h6v3M4 13h16';
const REPITE = 'M5 12a7 7 0 107-7H8M11 2L8 5l3 3';

// ---------- Casa: por mes, por semana o por día ----------

/**
 * Cómo se mira el gasto de una casa. Empieza siempre por meses, que es lo que usa casi todo el mundo (Luis, 22/12/2026).
 * `mes`: el que se está mirando en Semana o en Día ('' = las últimas ocho semanas, o este mes). `elegida`: la barra o el día marcado.
 */
const casa = { por: 'mes', mes: '', elegida: '' };
/** Cambia entre mes, semana y día. Al volver a Mes queda marcado el que se estaba mirando. */
export const porCasa = (por) => Object.assign(casa, por === 'mes' ? { mes: '', elegida: casa.mes } : { elegida: '' }, { por });
/** Pasa al mes de antes o al de después, en Semana o en Día. */
export const mesCasa = (mes) => Object.assign(casa, { mes, elegida: '' });
/**
 * El enlace que hay junto a la cifra (SPEC 3.8): de un mes a sus semanas y de una semana a sus días.
 * Devuelve adónde ha ido, o '' si ya era un día: entonces toca enseñar sus gastos.
 */
export function bajaCasa(gastos, clave) {
  if (casa.por === 'mes') Object.assign(casa, { por: 'semana', mes: clave, elegida: '' });
  else if (casa.por === 'semana') {
    const dia = ultimoDiaDe(gastos, clave);
    Object.assign(casa, { por: 'dia', mes: dia.slice(0, 7), elegida: dia });
  } else return '';
  return casa.por;
}
const RATOS = [['mes', txt('Mes')], ['semana', txt('Semana')], ['dia', txt('Día')]];

/** La barra o el día que sale marcado: el que se había tocado o, si no está, `otro`. */
const marcada = (meses, otro) => { const i = meses.findIndex((m) => m.mes === casa.elegida); return i < 0 ? otro : i; };

/** Las flechas que pasan de mes, en las semanas de un mes y en el mapa de días. */
function pasaMes(gastos, mes) {
  const primero = gastos.reduce((a, x) => (x.fecha < a ? x.fecha : a), hoy()).slice(0, 7);
  const ultimo = gastos.reduce((a, x) => (x.fecha > a ? x.fecha : a), hoy()).slice(0, 7);
  const elMes = mes >= primero && mes <= ultimo ? mes : hoy().slice(0, 7);
  const flecha = (a, dibujo, nombre) => `<button class="round" data-a="casa-mes" data-v="${a}" aria-label="${nombre}"${a < primero || a > ultimo ? ' disabled' : ''}>${icono(dibujo)}</button>`;
  return [elMes, `<div class="fila entre dias-mes">${flecha(otroMes(elMes, -1), I.atras, txt('Mes anterior'))}<b>${mesLargo(elMes)}</b>${flecha(otroMes(elMes, 1), I.sig, txt('Mes siguiente'))}</div>`];
}

/** Barras por mes o por semana: abajo los gastos fijos y encima el resto. Tocar una enseña su cifra. */
function barras({ meses, mayor }, nombre, pie, cabeza = '') {
  if (!meses.length) return { filas: [], html: '' };
  const u = marcada(meses, cabeza ? Math.max(0, meses.findLastIndex((m) => m.total > 0)) : meses.length - 1);
  return { filas: meses.map((m) => [nombre(m.mes), m.total, m.fijo, m.mes]), elegido: u,
    html: `${cabeza}<div class="meses-plano">${meses.map((m, i) => `<button data-mes="${i}" aria-pressed="${i === u}" aria-label="${esc(`${nombre(m.mes)}, ${formato(m.total)}`)}"><span style="--h:${((m.total / (mayor || 1)) * 100).toFixed(1)}%">${m.total > m.fijo ? `<i class="resto" style="--p:${m.total - m.fijo}"></i>` : ''}${m.fijo ? `<i style="--p:${m.fijo}"></i>` : ''}</span>${pie(m.mes, i)}</button>`).join('')}</div>
    ${meses.some((m) => m.fijo) ? `<div class="meses-ley peq mut"><span><i></i>${txt('Gastos fijos')}</span><span><i class="resto"></i>${txt('El resto')}</span></div>` : ''}` };
}

/** El mapa de días: un mes como en un calendario, más oscuro cuanto más se gastó. Las flechas pasan de mes. */
function calendario(gastos) {
  const [mes, cabeza] = pasaMes(gastos, casa.mes);
  const { hueco, dias } = mapaDias(gastos, mes);
  const elegido = marcada(dias, Math.max(0, dias.findLastIndex((d) => d.total > 0))); // el último día con gasto
  return { filas: dias.map((d) => [diaLargo(d.mes), d.total, d.fijo, d.mes]), elegido,
    html: `${cabeza}
    <div class="dias-mapa"><span class="dias-sem" aria-hidden="true">${semana().map((l) => `<span>${l}</span>`).join('')}</span>${dias.map((d, i) => `<button data-mes="${i}" aria-pressed="${i === elegido}" aria-label="${esc(`${diaLargo(d.mes)}, ${formato(d.total)}`)}" data-n="${d.nivel}" style="--orden:${i}${i ? '' : `;grid-column:${hueco + 1}`}"${d.mes === hoy() ? ' class="hoy"' : ''}>${i + 1}</button>`).join('')}</div>
    <div class="dias-ley peq mut" aria-hidden="true">${txt('Menos')}<i data-n="0"></i><i data-n="1"></i><i data-n="2"></i><i data-n="3"></i><i data-n="4"></i>${txt('Más')}</div>` };
}

/** Lo que cambia al elegir mes, semana o día. */
export function cuerpoRatos(gastos) {
  let antes = '';
  const deSemana = [(l) => rango(l, domingo(l)), (l) => { const m = l.slice(0, 7), nuevo = m !== antes; antes = m; return nuevo ? diaMes(l) : Number(l.slice(8)); }];
  const [mes, cabeza] = casa.mes ? pasaMes(gastos, casa.mes) : ['', ''];
  const { filas, elegido, html } = casa.por === 'dia' ? calendario(gastos)
    : casa.por === 'semana' ? barras(mes ? semanasDelMes(gastos, mes, hoy()) : serieSemanas(gastos, hoy()), ...deSemana, cabeza)
      : barras(serieMeses(gastos, hoy()), (m) => mesCorto(m), (m) => mesCorto(m));
  return `<div class="meses-cuerpo" data-meses="${esc(JSON.stringify(filas))}">${filas.length ? `<div class="linea-cab">${cabMes(filas[elegido])}</div>${html}` : ''}</div>`;
}

function tarjetaRatos(gastos) {
  if (!gastos.length) return '';
  const i = RATOS.findIndex(([id]) => id === casa.por);
  return `<div class="card aire meses"><div class="fila entre"><div class="t">${txt('Gasto por')}</div>
      <div class="seg" role="group" aria-label="${txt('Gasto por')}" data-n="3" data-i="${i}"><i></i>${RATOS.map(([id, n], j) => `<button class="${i === j ? 'on' : ''}" data-a="casa-por" data-v="${id}" aria-pressed="${i === j}">${n}</button>`).join('')}</div></div>
    ${cuerpoRatos(gastos)}</div>`;
}
/** La cifra de lo elegido y, a su derecha, el enlace para bajar un escalón: de mes a semanas, de semana a días y de día a sus gastos. */
const cabMes = ([nombre, total, fijo, clave]) => `<span class="mut peq">${nombre}${fijo ? ` · ${txt('{importe} en gastos fijos', { importe: formato(fijo) })}` : ''}</span><b>${formato(total)}</b>${total > 0 ? `<button class="enlace casa-ver" data-a="casa-ver" data-v="${clave}">${{ mes: txt('Por semanas'), semana: txt('Por días'), dia: txt('Ver gastos') }[casa.por]}${icono(I.sig)}</button>` : ''}`;

// ---------- Las tarjetas que se repiten ----------

const tarjetaCifras = (cifras) => `<div class="kpis">${cifras.map(([t, v]) => `<div class="card kpi"><div class="mut">${t}</div><b>${v}</b></div>`).join('')}</div>`;

function tarjetaPagadores(g, k) {
  const mayorPago = Math.max(1, ...k.orden.map((id) => k.pagado[id]));
  const pagadores = [...k.orden].sort((a, b) => k.pagado[b] - k.pagado[a]);
  return `<div class="card aire"><div class="t">${txt('Quién ha pagado')}</div>
      ${pagadores.map((id) => `<div><div class="fila entre peq"><b>${esc(A.quien(g, id))}</b><b>${formato(k.pagado[id])} · ${txt('{x} %', { x: pct(k.pagado[id], k.total) })}</b></div>
        <div class="track"><i style="--w:${(k.pagado[id] / mayorPago) * 100}%;--c:var(--av-${A.miembro(g, id).color})"></i></div></div>`).join('')}</div>`;
}

function tarjetaCategorias(g, k, titulo) {
  const porCat = {};
  for (const x of k.vivos) porCat[A.catDe(x)] = (porCat[A.catDe(x)] ?? 0) + x.importe;
  const cats = Object.keys(porCat).sort((a, b) => porCat[b] - porCat[a]);
  return `<div class="card aire"><div class="t">${titulo}</div>
      ${cats.length ? `${rosco(g, cats, porCat, k.total)}
      <div class="leyenda">${cats.map((c) => `<button data-a="categoria" data-v="${esc(c)}" aria-label="${txt('Ver los gastos de {nombre}', { nombre: esc(catInfo(g, c).n) })}"><i style="--c:var(${catInfo(g, c).c})"></i>${esc(catInfo(g, c).n)}<span class="mut">${formato(porCat[c])} · ${txt('{x} %', { x: pct(porCat[c], k.total) })}</span></button>`).join('')}</div>
      <p class="mut peq">${txt('Toca una categoría para ver sus gastos.')}</p>` : `<p class="mut">${txt('Aún no hay gastos que repartir en categorías.')}</p>`}
      <p class="mut">${txt('La IA asigna la categoría a partir de la descripción. Puedes corregirla al editar un gasto.')}</p></div>`;
}

const tarjetaDias = (k, extra = '') => `<div class="card aire"><div class="fila entre"><div class="t">${txt('Gasto por día')}</div>${extra ? `<span class="mut peq">${extra}</span>` : ''}</div>
      ${linea(serieDias(k.vivos)) || `<p class="mut">${txt('Sin gastos todavía.')}</p>`}</div>`;

/** Una fila de gasto que abre su detalle. */
const filaGasto = (g, x, total) => `<button class="row" data-a="detalle" data-v="${x.id}">
      <span class="g"><span class="t">${esc(x.concepto)}</span><span class="mut">${x.pagador === g.yo ? txt('Pagaste tú') : txt('Pagó {nombre}', { nombre: esc(A.miembro(g, x.pagador).nombre) })} · ${diaCorto(x.fecha)}${x.categoria === 'ia' ? '' : ` ${txt('· a mano')}`}</span></span>
      <span class="r"><span class="t">${formato(x.importe)}</span><span class="mut">${txt('{x} %', { x: pct(x.importe, total) })}</span></span></button>`;
const deMayorAMenor = (a, b) => b.importe - a.importe || (a.creado < b.creado ? 1 : -1);

// Cada tipo de Triki pregunta otra cosa (22/12/2026): un viaje, por dónde se pasó; un plan, en qué se fue; una casa, cuánto cada mes.

function graficasViaje(g, k, porPersona) {
  const mio = A.miMapa(g);
  const orden = ordenDelViaje(mio?.length ? mio : A.caminoDe(g), k.vivos, A.destinosDe(g));
  // Los días del viaje son los pasados en sus ciudades: un vuelo comprado meses antes no los alarga.
  const enRuta = orden.paises.flatMap((p) => p.paradas).filter((p) => p.desde).flatMap((p) => [p.desde, p.hasta]).sort();
  const fechas = enRuta.length ? enRuta : k.vivos.map((x) => x.fecha).sort();
  const dias = fechas.length ? Math.round((Date.parse(fechas.at(-1)) - Date.parse(fechas[0])) / 864e5) + 1 : 1;
  return `${tarjetaCifras([[txt('Total'), formato(k.total)], [txt('Por persona'), porPersona(k.total)], [txt('Por día'), formato(Math.round(k.total / dias))]])}
    ${tarjetaViaje(orden, k)}
    ${tarjetaPagadores(g, k)}
    ${tarjetaCategorias(g, k, txt('Gastos por categoría'))}
    ${tarjetaDias(k, `${cuantos(k.vivos.length, 'gasto', 'gastos')} · ${cuantos(dias, 'día', 'días')}`)}`;
}

function graficasPlan(g, k, porPersona) {
  const mayores = [...k.vivos].sort(deMayorAMenor).slice(0, 5);
  const dias = new Set(k.vivos.map((x) => x.fecha)).size;
  return `${tarjetaCifras([[txt('Total'), formato(k.total)], [txt('Por persona'), porPersona(k.total)], [txt('Gastos'), k.vivos.length]])}
    ${tarjetaCategorias(g, k, txt('En qué se fue'))}
    ${tarjetaPagadores(g, k)}
    ${mayores.length > 1 ? `<div class="card gr-mayores"><div class="t">${txt('Lo más caro')}</div>${mayores.map((x) => filaGasto(g, x, k.total)).join('')}</div>` : ''}
    ${dias > 2 ? tarjetaDias(k) : ''}`;
}

function graficasCasa(g, k, porPersona) {
  const serie = serieMeses(k.vivos, hoy()), este = serie.meses.find((m) => m.mes === hoy().slice(0, 7))?.total ?? 0;
  return `${tarjetaCifras([[txt('Este mes'), formato(este)], [txt('Por persona'), porPersona(este)], [txt('Media al mes'), formato(serie.media)]])}
    ${tarjetaRatos(k.vivos)}
    ${tarjetaCategorias(g, k, txt('Gastos por categoría'))}
    ${tarjetaPagadores(g, k)}`;
}

export function tabGraficas(g, k) {
  const porPersona = (c) => formato(Math.round(c / (g.miembros.length || 1)));
  return { viaje: graficasViaje, plan: graficasPlan, casa: graficasCasa }[A.modoDe(g)](g, k, porPersona);
}

/** Desglose de una categoría (SPEC 3.8): su total, su porcentaje y sus gastos de mayor a menor. Tocar uno abre su detalle. */
export function hojaCategoria(g, k, cat) {
  const c = catInfo(g, cat);
  const suyos = k.vivos.filter((x) => A.catDe(x) === cat).sort(deMayorAMenor);
  const total = suyos.reduce((a, x) => a + x.importe, 0);
  return `<div class="grab"></div>
    <div class="fila"><span class="ic" style="--c:var(${c.c})">${icono(c.d)}</span><div class="g"><h1>${esc(c.n)}</h1><div class="mut">${txt('{length} · {total} % del grupo', { length: cuantos(suyos.length, 'gasto', 'gastos'), total: pct(total, k.total) })}</div></div><b class="t">${formato(total)}</b></div>
    <div class="card">${suyos.map((x) => filaGasto(g, x, total)).join('')}</div>
    <p class="mut peq">${txt('Toca un gasto para verlo y, si hace falta, corregir su categoría.')}</p>
    <div class="botones"><button class="btn" data-a="cerrar">${txt('Cerrar')}</button></div>`;
}

/** Los gastos de un día en un Triki de casa (SPEC 3.8), de mayor a menor. Tocar uno abre su detalle. */
export function hojaDia(g, k, dia) {
  const suyos = k.vivos.filter((x) => x.fecha === dia).sort(deMayorAMenor);
  const total = suyos.reduce((a, x) => a + x.importe, 0);
  return `<div class="grab"></div>
    <div class="fila"><div class="g"><h1>${diaLargo(dia)}</h1><div class="mut">${cuantos(suyos.length, 'gasto', 'gastos')}</div></div><b class="t">${formato(total)}</b></div>
    <div class="card">${suyos.map((x) => filaGasto(g, x, total)).join('')}</div>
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
  document.addEventListener('click', (ev) => {
    const b = ev.target.closest?.('.meses [data-mes]'), c = b?.closest('.meses-cuerpo');
    if (!b) return;
    const fila = JSON.parse(c.dataset.meses)[b.dataset.mes];
    casa.elegida = fila[3]; // sigue marcada si la pantalla se repinta: al sincronizar o al volver de un gasto
    c.querySelector('.linea-cab').innerHTML = cabMes(fila);
    for (const o of c.querySelectorAll('[data-mes]')) o.setAttribute('aria-pressed', String(o === b));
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
