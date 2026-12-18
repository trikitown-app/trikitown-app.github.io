// «Traer un grupo» de otra app: Tricount (pegando su enlace) o Splitwise (subiendo su CSV).
// Primero se enseña cómo quedará (gente, gastos, saldos y gastos fijos que parece haber) y se elige quién eres.
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.18';
import { resumen, saldosBorrador } from '../../domain/importa.js?v=0.9.18';
import { textoCorto } from '../../domain/repetir.js?v=0.9.18';
import { rango } from '../../lib/fechas.js?v=0.9.18';
import { esc, avatar, icono, I, cuantos } from '../../ui/html.js?v=0.9.18';
import { tarjetasTipo } from './inicio.js?v=0.9.18';
import { txt } from '../../lib/idioma.js?v=0.9.18';

const NOMBRES = { tricount: 'Tricount', splitwise: 'Splitwise' };

/**
 * @param {{ paso: 'elige'|'leyendo'|'vista', tricount?: boolean, enlace?: string, error?: string, borrador?: any, fijos?: any[], marcados?: Set<number>, tipo?: 'viaje'|'casa', yo?: string|null, falta?: boolean }} M
 */
export function hojaImportar(M) {
  if (M.paso === 'leyendo') {
    return `<div class="grab"></div><h1>${txt('Traer un grupo')}</h1>
      <div class="card aire centro imp-leyendo" role="status"><div class="t">${txt('Leyendo el grupo…')}</div><p class="mut peq">${txt('Un momento: estamos trayendo la gente y los gastos.')}</p></div>`;
  }
  if (M.paso === 'vista') return vista(M);
  const pasos = (lista) => `<ol class="imp-pasos">${lista.map((p) => `<li><span>${p}</span></li>`).join('')}</ol>`;
  const tricount = M.tricount
    ? `${pasos([txt('Abre el grupo en Tricount'), txt('Toca <b>Compartir</b> › <b>Copiar enlace</b>'), txt('Vuelve aquí y pégalo')])}
      <button class="btn pri" data-a="imp-pegar">${icono(I.enlace)}${txt('Pegar el enlace y traer')}</button>
      <input class="inp" id="imp-enlace" aria-label="${txt('Enlace de Tricount')}" placeholder="${txt('o escríbelo: tricount.com/…')}" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(M.enlace ?? '')}">
      <button class="btn" data-a="imp-tricount">${txt('Traer')}</button>`
    : `<p class="mut peq">${txt('Se trae desde la app de TrikiTown para iPhone: Tricount no deja leer sus grupos desde el navegador.')}</p>`;
  return `<div class="grab"></div><h1>${txt('Traer un grupo')}</h1>
    <p class="mut peq">${txt('Con su gente, sus gastos y los saldos tal cual. En la otra app no se borra nada.')}</p>
    <div class="card imp-origen">
      <div class="imp-cab"><span class="imp-logo tc" aria-hidden="true">T</span><div><div class="t">Tricount</div><p class="mut peq">${txt('Con el enlace del grupo')}</p></div></div>
      ${tricount}
    </div>
    <div class="card imp-origen">
      <div class="imp-cab"><span class="imp-logo sw" aria-hidden="true">S</span><div><div class="t">Splitwise</div><p class="mut peq">${txt('Con el fichero que exporta')}</p></div></div>
      ${pasos([txt('Abre el grupo en Splitwise'), txt('Toca <b>Ajustes</b> › <b>Exportar como hoja de cálculo</b>'), txt('Guárdalo en Archivos y elígelo aquí')])}
      <label class="btn">${icono(I.clip)}${txt('Elegir el fichero')}<input type="file" accept=".csv,text/csv,text/plain" id="imp-csv" class="oculto"></label>
    </div>
    ${M.error ? `<p class="ng-error" role="alert">${esc(M.error)}</p>` : ''}`;
}

function vista(M) {
  const b = M.borrador;
  const r = resumen(b);
  const s = saldosBorrador(b);
  const m = (c) => formato(c, b.moneda);
  const quien = b.personas.map((n, i) => `<button class="chip${M.yo === n ? ' on' : ''}" role="radio" aria-checked="${M.yo === n}" data-a="imp-yo" data-v="${i}">${avatar({ nombre: n, color: (i % 7) + 1 }, 22)}${esc(n)}</button>`).join('');
  const saldos = b.personas.map((n, i) => `<div class="fino imp-saldo">${avatar({ nombre: n, color: (i % 7) + 1 }, 22)}<span class="n">${esc(n)}${M.yo === n ? ` <span class="mut">${txt('(tú)')}</span>` : ''}</span><span class="a ${s[n] > 0 ? 'pos' : s[n] < 0 ? 'neg' : 'mut'}">${conSigno(s[n], b.moneda)}</span></div>`).join('');
  const fijos = (M.fijos ?? []).map((f, i) => {
    const on = M.marcados?.has(i);
    return `<button class="fino imp-fijo${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-a="imp-fijo" data-v="${i}">
      <span class="caja" aria-hidden="true">${on ? icono(I.hecho) : ''}</span><span class="n">${esc(f.concepto)}</span>
      <span class="m">${textoCorto(f)} · ${esc(f.pagador)} · ${txt('{n} veces', { n: f.veces })}</span><span class="a">${f.variable ? txt('{importe} aprox.', { importe: m(f.importe) }) : m(f.importe)}</span></button>`;
  }).join('');
  return `<div class="grab"></div><div class="ng-cab"><button class="ng-atras" data-a="imp-atras" aria-label="${txt('Volver')}">${icono(I.atras)}</button><h1>${txt('Así quedará')}</h1></div>
    <div class="col">
      <div class="yo"><input class="inp" id="imp-nombre" aria-label="${txt('Nombre del Triki')}" maxlength="60" value="${esc(b.nombre)}"></div>
      <p class="mut peq">${txt('De {app}', { app: NOMBRES[b.origen] ?? txt('otra app') })} · ${cuantos(b.personas.length, 'persona', 'personas')}${r.desde ? ` · ${rango(r.desde, r.hasta)}` : ''}</p>
      <div class="imp-cifras"><div><b>${r.gastos}</b><span>${txt('gastos')}</span></div><div><b>${r.pagos}</b><span>${txt('pagos')}</span></div><div><b>${m(r.total)}</b><span>${txt('gastado')}</span></div></div>

      <div class="sec">${txt('¿Quién eres tú?')}</div>
      <div class="wrap" role="radiogroup" aria-label="${txt('Quién eres')}">${quien}</div>
      ${M.falta ? `<p class="ng-error" role="alert">${txt('Elige quién eres para seguir')}</p>` : ''}

      <div class="sec">${txt('Saldos, como en {app}', { app: NOMBRES[b.origen] ?? txt('la otra app') })}</div>
      <div class="card">${saldos}</div>

      <div class="sec">${txt('¿Qué tipo de Triki es?')}</div>
      ${tarjetasTipo(M.tipo, 'imp-tipo')}
      <p class="mut peq">${M.tipo === 'casa' ? txt('Para gastos que se repiten: al añadir un gasto podrás marcar que se repite cada mes.') : txt('Para un viaje o un plan que se cierra al acabar.')}${(M.fijos ?? []).length ? (M.tipo === 'casa' ? '' : ` ${txt('Hemos visto gastos que se repiten: si es un piso, elige Casa.')}`) : ''}</p>

      ${fijos && M.tipo === 'casa' ? `<div class="sec">${txt('Parecen gastos fijos')}</div>
      <p class="mut peq">${txt('Los que marques se apuntarán solos a partir de ahora.')}</p>
      <div class="card fijos">${fijos}</div>` : ''}

      ${b.avisos.length ? `<div class="imp-avisos">${b.avisos.map((a) => `<p class="mut peq">${esc(a)}</p>`).join('')}</div>` : ''}
    </div>
    <div class="ng-pie"><button class="btn pri alto" data-a="imp-crear">${txt('Crear el Triki')}</button></div>`;
}
