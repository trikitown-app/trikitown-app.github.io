// Los paneles del mapa (SPEC 3.43): la lista de países y viajes, y el detalle de un país, un viaje, una ciudad o lo que no es de ningún país.
// Cada panel tiene una clave («pais~KE», «viaje~id», «estancia~id~KE», «ciudad~id~KE~2», «resto~id»…); desde uno se pasa a otro y se vuelve atrás.
import * as A from '../../lib/almacen.js?v=0.9.44';
import { vistaDe } from '../../domain/mapa.js?v=0.9.44';
import { rango, diaMes } from '../../lib/fechas.js?v=0.9.44';
import { esc, cuantos, icono, I, letraGrupo } from '../../ui/html.js?v=0.9.44';
import { nombrePais, bandera, llano } from '../../lib/lugares.js?v=0.9.44';
import { txt } from '../../lib/idioma.js?v=0.9.44';
import { estado, datos, elViaje, puestoDe, cifra, cifraDePais, cifraSuya, enOtraMoneda, desglose, enSuMoneda, recuerdo } from './mapa-datos.js?v=0.9.44';

const AVION = 'M3 16l7-5V4a2 2 0 0 1 4 0v7l7 5v2l-7-2v4l2 2h-8l2-2v-4l-7 2z';
export const avion = () => `<span class="mn-sello" aria-hidden="true">${icono(AVION)}</span>`;
const laBandera = (iso) => `<span class="mn-bandera" aria-hidden="true">${bandera(iso)}</span>`;
const punto = (i) => `<i class="mn-punto" style="--c:var(--parada-${(i % 9) + 1})" aria-hidden="true"></i>`;
const cara = (id) => letraGrupo(elViaje(id) ?? { nombre: '?' }, puestoDe(id));
const nombreViaje = (id) => elViaje(id)?.nombre ?? '';
const suma = (es) => es.reduce((t, e) => t + e.mio, 0);

/** Lo que lleva la lista abierta: qué pestaña y qué se busca. */
const L = { cual: 'paises', q: '' };
let pila = []; // por qué paneles se ha pasado

/** Una fila que lleva a otro panel (`hoja`) o que vuela en el mapa (`ir`). */
function fila({ marca, titulo, sub = '', importe = '', nota = '', hoja, ir }) {
  const dentro = `${marca}<span class="g"><span class="t">${titulo}</span>${sub ? `<span class="mut">${sub}</span>` : ''}</span><span class="r"><span class="t">${importe}</span>${nota ? `<span class="mut">${nota}</span>` : ''}</span>`;
  return hoja || ir ? `<button class="row mn-fila" data-a="${hoja ? 'mapa-hoja' : 'mapa-ir'}" data-v="${esc(hoja ?? ir)}">${dentro}${icono(I.sig)}</button>` : `<div class="row mn-fila">${dentro}</div>`;
}
const otraMoneda = (e, id) => (enOtraMoneda(id) && e.mio ? cifraSuya(e, id) : '');

// ---------- La lista ----------

function filasLista(d) {
  const q = llano(L.q), sale = (...t) => !q || t.some((x) => llano(x).includes(q));
  if (L.cual === 'paises') {
    const filas = d.paises.filter((p) => sale(nombrePais(p.iso), ...p.ciudades, ...p.grupos.map(nombreViaje))).map((p) => {
      const v = vistaDe(d, { pais: p.iso });
      return fila({ marca: laBandera(p.iso), titulo: esc(nombrePais(p.iso)), ir: `~${p.iso}`,
        sub: v.tipo === 'pais' ? cuantos(v.partes.length, 'viaje', 'viajes') : esc(p.ciudades.join(' → ') || nombreViaje(v.id)),
        importe: v.partes.length > 1 ? cifraDePais(v) : cifra(v.partes[0], v.partes[0].id) });
    });
    if (d.todo.gastado && sale(txt('Todo el viaje'), txt('Lo que no es de un solo país'))) filas.push(fila({ marca: avion(), titulo: txt('Todo el viaje'), sub: txt('Lo que no es de un solo país'), importe: cifra({ mio: d.todo.gastado, suyo: null }), hoja: 'restos' }));
    return filas;
  }
  return [...d.viajes.values()].filter((v) => sale(nombreViaje(v.id), ...v.paises.map(nombrePais), ...d.estancias.filter((e) => e.id === v.id).flatMap((e) => e.paradas.map((p) => p.ciudad)))).map((v) => {
    const uno = v.paises.length === 1;
    return fila({ marca: cara(v.id), titulo: esc(nombreViaje(v.id)), ir: `${v.id}~`, importe: cifra({ mio: v.total, suyo: v.suyo }, v.id),
      sub: uno ? `${bandera(v.paises[0])} ${esc(d.estancias.find((e) => e.id === v.id).paradas.map((p) => p.ciudad).join(' → ') || nombrePais(v.paises[0]))}` : esc(v.paises.map(nombrePais).join(' · ')) });
  });
}
const cuerpoLista = (d) => filasLista(d).join('') || `<p class="mut peq mn-nada">${txt('Nada con ese nombre en tu mapa.')}</p>`;

function hojaLista(d) {
  const i = L.cual === 'viajes' ? 1 : 0;
  const pestana = (cual, texto, n) => `<button data-a="mapa-pestana" data-v="${cual}" class="${L.cual === cual ? 'on' : ''}" aria-pressed="${L.cual === cual}">${texto} ${n}</button>`;
  return `<div class="seg mn-pestanas" role="group" aria-label="${txt('Cómo ver la lista')}" data-i="${i}"><i></i>${pestana('paises', txt('Países'), d.paises.length)}${pestana('viajes', txt('Viajes'), d.viajes.size)}</div>
    <label class="mn-busca">${icono(I.buscar)}<input class="inp" id="mn-q" autocorrect="off" spellcheck="false" type="search" autocomplete="off" enterkeyhint="search" value="${esc(L.q)}" placeholder="${txt('País, ciudad o viaje')}" aria-label="${txt('País, ciudad o viaje')}"></label>
    <div class="card mn-lista" id="mn-lista">${cuerpoLista(d)}</div>
    ${d.sinCambio.length ? `<p class="mut peq">${txt('{length} en otra moneda no suman: falta el cambio del BCE. Se trae con conexión.', { length: cuantos(d.sinCambio.length, 'Triki', 'Trikis') })}</p>` : ''}
    ${d.sinLugar.length ? `<p class="mut peq">${txt('{length} sin lugar: {nombre}', { length: cuantos(d.sinLugar.length, 'Triki', 'Trikis'), nombre: esc(d.sinLugar.map(nombreViaje).join(', ')) })}</p>` : ''}`;
}

// ---------- Los detalles ----------

const titulo = (marca, texto, importe, sub) => `<div class="mn-titulo">${marca}<h1>${esc(texto)}</h1><b>${importe}</b></div><p class="mut peq mn-sub">${sub}</p>`;
const seccion = (nombre, dentro) => (dentro ? `<div class="sec">${nombre}</div><div class="card">${dentro}</div>` : '');
/** Lo que se puede hacer con el Triki de un viaje: abrirlo o, si ya no existe, quitarlo del mapa. */
function pieViaje(id) {
  if (estado.ejemplo) return '';
  const r = recuerdo(id);
  if (r) return `<button class="btn fijo rojo" data-a="quitar-recuerdo" data-v="${esc(r.id)}">${txt('Quitar del mapa')}</button>`;
  return `<button class="btn fijo pri" data-a="abrir-del-mapa" data-v="${esc(id)}">${txt('Abrir el Triki')}</button>`;
}
const eliminado = (id) => (recuerdo(id) ? `<span class="etiqueta">${txt('Eliminado')}</span>` : '');
const fechas = (ps) => {
  const con = ps.filter((p) => p.desde);
  return con.length ? rango(con.map((p) => p.desde).sort()[0], con.map((p) => p.hasta).sort().at(-1)) : '';
};

function hojaEstancia(d, id, iso) {
  const v = vistaDe(d, { id, pais: iso });
  if (!v) return '';
  const e = v.partes[0], viaje = d.viajes.get(id), otros = d.estancias.filter((x) => x.pais === iso && x.id !== id);
  const ciudades = e.paradas.map((p, i) => fila({ marca: punto(i), titulo: esc(p.ciudad), sub: p.desde ? rango(p.desde, p.hasta) : '', importe: cifra(p, id) || '—', nota: otraMoneda(p, id), hoja: p.suyo ? `ciudad~${id}~${iso}~${i}` : null })).join('')
    + (e.sueltoSuyo ? fila({ marca: '<i class="mn-punto hueco" aria-hidden="true"></i>', titulo: txt('Sin ciudad'), sub: txt('Gastado en el país'), importe: cifra({ mio: e.suelto, suyo: e.sueltoSuyo }, id), hoja: `ciudad~${id}~${iso}~-1` }) : '');
  const delViaje = viaje.paises.length > 1 || viaje.sinPaisSuyo
    ? fila({ marca: cara(id), titulo: esc(nombreViaje(id)), sub: cuantos(viaje.paises.length, 'país', 'países'), importe: cifra({ mio: viaje.total, suyo: viaje.suyo }, id), hoja: `viaje~${id}` }) : '';
  return `${titulo(laBandera(iso), nombrePais(iso), cifra(e, id), [eliminado(id) + esc(nombreViaje(id)), fechas(e.paradas), otraMoneda(e, id)].filter(Boolean).join(' · '))}
    ${ciudades ? `<div class="card">${ciudades}</div>` : `<p class="mut peq">${txt('Sin ciudades todavía. Ponlas en los gastos y saldrá el camino.')}</p>`}
    ${seccion(txt('El viaje entero'), delViaje)}
    ${seccion(txt('Otras veces en {pais}', { pais: esc(nombrePais(iso)) }), otros.map((o) => fila({ marca: cara(o.id), titulo: esc(nombreViaje(o.id)), sub: esc(o.paradas.map((p) => p.ciudad).join(' → ')), importe: cifra(o, o.id), ir: `${o.id}~${iso}` })).join(''))}
    ${pieViaje(id)}`;
}
function hojaPais(d, iso) {
  const v = vistaDe(d, { pais: iso });
  if (!v) return '';
  if (v.tipo === 'estancia') return hojaEstancia(d, v.id, iso);
  return `${titulo(laBandera(iso), nombrePais(iso), cifraDePais(v), cuantos(v.partes.length, 'viaje', 'viajes'))}
    <div class="card">${v.partes.map((e) => fila({ marca: cara(e.id), titulo: esc(nombreViaje(e.id)), sub: [fechas(e.paradas), esc(e.paradas.map((p) => p.ciudad).join(' → '))].filter(Boolean).join(' · '), importe: cifra(e, e.id), nota: otraMoneda(e, e.id), ir: `${e.id}~${iso}` })).join('')}</div>`;
}
function hojaViaje(d, id) {
  const v = d.viajes.get(id);
  if (!v) return '';
  const es = d.estancias.filter((e) => e.id === id), t = elViaje(id), gente = t?.personas ?? t?.miembros?.length;
  return `${titulo(cara(id), nombreViaje(id), cifra({ mio: v.total, suyo: v.suyo }, id), [eliminado(id) + (gente ? cuantos(gente, 'persona', 'personas') : ''), fechas(es.flatMap((e) => e.paradas)), otraMoneda({ mio: v.total, suyo: v.suyo }, id)].filter(Boolean).join(' · '))}
    <div class="card">${es.map((e) => fila({ marca: laBandera(e.pais), titulo: esc(nombrePais(e.pais)), sub: esc(e.paradas.map((p) => p.ciudad).join(' → ')), importe: cifra(e, id), ir: `${id}~${e.pais}` })).join('')}
    ${v.sinPaisSuyo ? fila({ marca: avion(), titulo: txt('Todo el viaje'), sub: txt('Lo que no es de un solo país'), importe: cifra({ mio: v.sinPais, suyo: v.sinPaisSuyo }, id), hoja: `resto~${id}` }) : ''}</div>
    ${pieViaje(id)}`;
}
function categorias(id, iso, ciudad, total) {
  const cs = desglose(id, iso, ciudad, total);
  if (!cs) return `<p class="mut peq">${txt('El Triki se eliminó: queda lo que gastaste en cada sitio, no en qué.')}</p>`;
  return `<div class="card">${cs.map(categoria(id)).join('')}</div>`;
}
/** Una categoría: al tocarla se abren debajo sus gastos, con el nombre que se les puso al apuntarlos. */
const categoria = (id) => (c, i) => `<div class="mn-cat">
    <button class="row mn-fila" data-a="mapa-gastos" data-v="${i}" aria-expanded="false" aria-controls="mn-cat-${i}"><span class="cat-ic" style="--c:var(${c.c})">${icono(c.d)}</span><span class="g"><span class="t">${esc(c.n)}</span><span class="mut">${cuantos(c.gastos.length, 'gasto', 'gastos')}</span></span><span class="r"><span class="t">${enSuMoneda(c.importe, id)}</span></span>${icono(I.abajo)}</button>
    <div class="pliega" id="mn-cat-${i}"><ul class="mn-gastos">${c.gastos.map((x) => `<li><span>${esc(x.concepto || c.n)}${x.fecha ? `<small>${diaMes(x.fecha)}</small>` : ''}</span><b>${enSuMoneda(x.importe, id)}</b></li>`).join('')}</ul></div></div>`;
/** Abre o cierra los gastos de una categoría. Si al abrirse quedan por debajo de la pantalla, la hoja baja hasta ellos. */
export function despliegaGastos(i) {
  const lista = document.getElementById(`mn-cat-${i}`), cat = lista?.closest('.mn-cat');
  if (!cat) return;
  const abre = cat.classList.toggle('abierta');
  cat.querySelector('button').setAttribute('aria-expanded', String(abre));
  const quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (abre) setTimeout(() => cat.classList.contains('abierta') && cat.scrollIntoView({ block: 'nearest', behavior: quieto ? 'auto' : 'smooth' }), quieto ? 0 : 200);
}
const deMentira = () => (estado.ejemplo ? `<p class="mut peq">${txt('Datos de ejemplo. En los tuyos salen tus gastos de verdad.')}</p>` : '');
function hojaCiudad(d, id, iso, i) {
  const e = vistaDe(d, { id, pais: iso })?.partes[0];
  if (!e) return '';
  const p = i < 0 ? { ciudad: null, mio: e.suelto, suyo: e.sueltoSuyo } : e.paradas[i];
  if (!p) return '';
  return `${titulo(i < 0 ? '<i class="mn-punto hueco" aria-hidden="true"></i>' : punto(i), p.ciudad ?? txt('Sin ciudad'), cifra(p, id), [`${bandera(iso)} ${esc(nombrePais(iso))}`, p.desde ? rango(p.desde, p.hasta) : '', otraMoneda(p, id)].filter(Boolean).join(' · '))}
    ${categorias(id, iso, p.ciudad, p.suyo)}${deMentira()}${pieViaje(id)}`;
}
function hojaResto(d, id) {
  const v = d.viajes.get(id);
  if (!v) return '';
  return `${titulo(avion(), txt('Todo el viaje'), cifra({ mio: v.sinPais, suyo: v.sinPaisSuyo }, id), `${esc(nombreViaje(id))} · ${txt('Lo que no es de un solo país')}`)}
    ${categorias(id, null, null, v.sinPaisSuyo)}${deMentira()}${pieViaje(id)}`;
}
const hojaRestos = (d) => `${titulo(avion(), txt('Todo el viaje'), cifra({ mio: d.todo.gastado, suyo: null }), txt('Vuelos, seguros y lo que no es de un solo país'))}
  <div class="card">${d.todo.grupos.map((id) => d.viajes.get(id)).filter(Boolean).map((v) => fila({ marca: cara(v.id), titulo: esc(nombreViaje(v.id)), sub: esc(v.paises.map(nombrePais).join(' · ')), importe: cifra({ mio: v.sinPais, suyo: v.sinPaisSuyo }, v.id), hoja: `resto~${v.id}` })).join('')}</div>`;

function dentro(clave) {
  const d = datos(), [que, a, b, c] = clave.split('~');
  if (que === 'lista') return hojaLista(d);
  if (que === 'pais') return hojaPais(d, a);
  if (que === 'viaje') return hojaViaje(d, a);
  if (que === 'estancia') return hojaEstancia(d, a, b);
  if (que === 'ciudad') return hojaCiudad(d, a, b, Number(c));
  return que === 'resto' ? hojaResto(d, a) : hojaRestos(d);
}

/**
 * El panel de una clave. Con `sigue`, viene de otro panel y se puede volver a él; con `null`, vuelve al anterior.
 * @param {string|null} clave
 */
export function hojaMapa(clave, sigue = false) {
  if (clave === null) pila.pop();
  else pila = sigue ? [...pila, clave] : [clave];
  if (!sigue && clave === 'lista') L.q = '';
  const actual = pila.at(-1), html = actual ? dentro(actual) : '';
  if (!html) return '';
  const atras = pila.length > 1 ? `<button class="enlace mn-atras" data-a="mapa-atras">${icono(I.atras)}${txt('Atrás')}</button>` : '';
  return `<div class="grab"></div><div class="mn-hoja${sigue || clave === null ? ' cambia' : ''}">${atras}${html}</div>`;
}
/** Cambia de pestaña en la lista sin perder lo buscado. */
export function pestanaMapa(cual) {
  L.cual = cual;
  const d = datos(), seg = document.querySelector('.mn-pestanas'), lista = document.querySelector('#mn-lista');
  if (!seg || !lista) return;
  seg.dataset.i = cual === 'viajes' ? 1 : 0;
  for (const b of seg.querySelectorAll('button')) { const si = b.dataset.v === cual; b.classList.toggle('on', si); b.setAttribute('aria-pressed', String(si)); }
  lista.innerHTML = cuerpoLista(d);
}
/** Lo que se escribe en el buscador solo cambia las filas: el campo no pierde el cursor. */
export function buscaMapa(q) {
  L.q = q;
  const lista = document.querySelector('#mn-lista');
  if (lista) lista.innerHTML = cuerpoLista(datos());
}
