// «Traer un grupo» de otra app: Tricount (pegando su enlace) o Splitwise (subiendo su CSV).
// Primero se enseña cómo quedará (gente, gastos, saldos y gastos fijos que parece haber) y se elige quién eres.
import { formato, conSigno } from '../../domain/dinero.js?v=0.9.20';
import { resumen, saldosBorrador } from '../../domain/importa.js?v=0.9.20';
import { textoCorto } from '../../domain/repetir.js?v=0.9.20';
import { rango } from '../../lib/fechas.js?v=0.9.20';
import { esc, avatar, icono, I, cuantos } from '../../ui/html.js?v=0.9.20';
import { tarjetasTipo } from './inicio.js?v=0.9.20';

const NOMBRES = { tricount: 'Tricount', splitwise: 'Splitwise' };

/**
 * @param {{ paso: 'elige'|'leyendo'|'vista', tricount?: boolean, enlace?: string, error?: string, borrador?: any, fijos?: any[], marcados?: Set<number>, tipo?: 'viaje'|'casa', yo?: string|null, falta?: boolean }} M
 */
export function hojaImportar(M) {
  if (M.paso === 'leyendo') {
    return `<div class="grab"></div><h1>Traer un grupo</h1>
      <div class="card aire centro imp-leyendo" role="status"><div class="t">Leyendo el grupo…</div><p class="mut peq">Un momento: estamos trayendo la gente y los gastos.</p></div>`;
  }
  if (M.paso === 'vista') return vista(M);
  const pasos = (lista) => `<ol class="imp-pasos">${lista.map((p) => `<li><span>${p}</span></li>`).join('')}</ol>`;
  const tricount = M.tricount
    ? `${pasos(['Abre el grupo en Tricount', 'Toca <b>Compartir</b> › <b>Copiar enlace</b>', 'Vuelve aquí y pégalo'])}
      <button class="btn pri" data-a="imp-pegar">${icono(I.enlace)}Pegar el enlace y traer</button>
      <input class="inp" id="imp-enlace" aria-label="Enlace de Tricount" placeholder="o escríbelo: tricount.com/…" autocapitalize="off" autocomplete="off" spellcheck="false" value="${esc(M.enlace ?? '')}">
      <button class="btn" data-a="imp-tricount">Traer</button>`
    : '<p class="mut peq">Se trae desde la app de TrikiTown para iPhone: Tricount no deja leer sus grupos desde el navegador.</p>';
  return `<div class="grab"></div><h1>Traer un grupo</h1>
    <p class="mut peq">Con su gente, sus gastos y los saldos tal cual. En la otra app no se borra nada.</p>
    <div class="card imp-origen">
      <div class="imp-cab"><span class="imp-logo tc" aria-hidden="true">T</span><div><div class="t">Tricount</div><p class="mut peq">Con el enlace del grupo</p></div></div>
      ${tricount}
    </div>
    <div class="card imp-origen">
      <div class="imp-cab"><span class="imp-logo sw" aria-hidden="true">S</span><div><div class="t">Splitwise</div><p class="mut peq">Con el fichero que exporta</p></div></div>
      ${pasos(['Abre el grupo en Splitwise', 'Toca <b>Ajustes</b> › <b>Exportar como hoja de cálculo</b>', 'Guárdalo en Archivos y elígelo aquí'])}
      <label class="btn">${icono(I.clip)}Elegir el fichero<input type="file" accept=".csv,text/csv,text/plain" id="imp-csv" class="oculto"></label>
    </div>
    ${M.error ? `<p class="ng-error" role="alert">${esc(M.error)}</p>` : ''}`;
}

function vista(M) {
  const b = M.borrador;
  const r = resumen(b);
  const s = saldosBorrador(b);
  const m = (c) => formato(c, b.moneda);
  const quien = b.personas.map((n, i) => `<button class="chip${M.yo === n ? ' on' : ''}" role="radio" aria-checked="${M.yo === n}" data-a="imp-yo" data-v="${i}">${avatar({ nombre: n, color: (i % 7) + 1 }, 22)}${esc(n)}</button>`).join('');
  const saldos = b.personas.map((n, i) => `<div class="fino imp-saldo">${avatar({ nombre: n, color: (i % 7) + 1 }, 22)}<span class="n">${esc(n)}${M.yo === n ? ' <span class="mut">(tú)</span>' : ''}</span><span class="a ${s[n] > 0 ? 'pos' : s[n] < 0 ? 'neg' : 'mut'}">${conSigno(s[n], b.moneda)}</span></div>`).join('');
  const fijos = (M.fijos ?? []).map((f, i) => {
    const on = M.marcados?.has(i);
    return `<button class="fino imp-fijo${on ? ' on' : ''}" role="checkbox" aria-checked="${on}" data-a="imp-fijo" data-v="${i}">
      <span class="caja" aria-hidden="true">${on ? icono(I.hecho) : ''}</span><span class="n">${esc(f.concepto)}</span>
      <span class="m">${textoCorto(f)} · ${esc(f.pagador)} · ${f.veces} veces</span><span class="a">${f.variable ? `${m(f.importe)} aprox.` : m(f.importe)}</span></button>`;
  }).join('');
  return `<div class="grab"></div><div class="ng-cab"><button class="ng-atras" data-a="imp-atras" aria-label="Volver">${icono(I.atras)}</button><h1>Así quedará</h1></div>
    <div class="col">
      <div class="yo"><input class="inp" id="imp-nombre" aria-label="Nombre del Triki" maxlength="60" value="${esc(b.nombre)}"></div>
      <p class="mut peq">De ${NOMBRES[b.origen] ?? 'otra app'} · ${cuantos(b.personas.length, 'persona', 'personas')}${r.desde ? ` · ${rango(r.desde, r.hasta)}` : ''}</p>
      <div class="imp-cifras"><div><b>${r.gastos}</b><span>gastos</span></div><div><b>${r.pagos}</b><span>pagos</span></div><div><b>${m(r.total)}</b><span>gastado</span></div></div>

      <div class="sec">¿Quién eres tú?</div>
      <div class="wrap" role="radiogroup" aria-label="Quién eres">${quien}</div>
      ${M.falta ? '<p class="ng-error" role="alert">Elige quién eres para seguir</p>' : ''}

      <div class="sec">Saldos, como en ${NOMBRES[b.origen] ?? 'la otra app'}</div>
      <div class="card">${saldos}</div>

      <div class="sec">¿Qué tipo de Triki es?</div>
      ${tarjetasTipo(M.tipo, 'imp-tipo')}
      <p class="mut peq">${M.tipo === 'casa' ? 'Para gastos que se repiten: al añadir un gasto podrás marcar que se repite cada mes.' : 'Para un viaje o un plan que se cierra al acabar.'}${(M.fijos ?? []).length ? (M.tipo === 'casa' ? '' : ' Hemos visto gastos que se repiten: si es un piso, elige Casa.') : ''}</p>

      ${fijos && M.tipo === 'casa' ? `<div class="sec">Parecen gastos fijos</div>
      <p class="mut peq">Los que marques se apuntarán solos a partir de ahora.</p>
      <div class="card fijos">${fijos}</div>` : ''}

      ${b.avisos.length ? `<div class="imp-avisos">${b.avisos.map((a) => `<p class="mut peq">${esc(a)}</p>`).join('')}</div>` : ''}
    </div>
    <div class="ng-pie"><button class="btn pri alto" data-a="imp-crear">Crear el Triki</button></div>`;
}
