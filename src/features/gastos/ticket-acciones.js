// Repartir el ticket por líneas (SPEC 3.30): leer la foto elegida y qué pasa al tocar en su panel.
import { leeTicket, renglones } from '../../domain/ticket-lector.js?v=0.9.58';
import * as R from '../../domain/ticket-reparto.js?v=0.9.58';
import { aTeclado, aCasilla, formato } from '../../domain/dinero.js?v=0.9.58';
import { usaCentimos, importeMaximo } from '../../domain/monedas.js?v=0.9.58';
import { leeFoto } from '../../lib/lector.js?v=0.9.58';
import { hayLector } from '../../lib/plataforma.js?v=0.9.58';
import { abreVisor } from './visor.js?v=0.9.58';
import { monedaPanel } from './hojas.js?v=0.9.58';
import { hojaTicket, filaTicket, huella, resumenComun } from './ticket.js?v=0.9.58';
import { txt } from '../../lib/idioma.js?v=0.9.58';

// Los tiempos y la curva, de tokens.css: el panel del ticket entra como el cambio de pestaña.
const css = getComputedStyle(document.documentElement);
const medida = (v) => parseFloat(css.getPropertyValue(v));
const T_ENTRA = medida('--t-tab');
const LADO = medida('--tab-shift');
const T_CARAS = medida('--t-menu');
const T_BANDEJA = medida('--t-sheet');
const CURVA_BANDEJA = css.getPropertyValue('--ease-drawer').trim();
const CURVA = css.getPropertyValue('--ease-out').trim();

/**
 * @param {object} app lo que necesita de la pantalla
 * @param {() => any} app.gasto el formulario abierto (F) o null
 * @param {() => any} app.grupo
 * @param {HTMLElement} app.hoja el panel inferior
 * @param {() => void} app.leeGasto pasa lo escrito al formulario
 * @param {() => void} app.pintaGasto vuelve a pintar el formulario en el panel
 * @param {(texto: string, deshacer?: () => void) => void} app.aviso
 * @param {() => void} app.quitaAviso
 * @param {() => boolean} app.quieto se pide menos movimiento
 * @param {() => void} app.alLeer la foto ya está leída: se puede preparar su animación (SPEC 3.49)
 */
export function ticketPorLineas({ gasto, grupo, hoja, leeGasto, pintaGasto, aviso, quitaAviso, quieto, alLeer }) {
  const $ = (s) => hoja.querySelector(s);
  const tk = () => gasto()?.tk ?? null;
  const linea = (v) => R.lineaDe(tk().reparto, v);
  const anima = (el, desde, ms, easing = CURVA) => el && !quieto() && el.animate([desde, { opacity: 1, transform: 'none' }], { duration: ms, easing });
  /** El bloque del ticket, que se desplaza por dentro (SPEC 3.30, dos bloques). */
  const caja = () => $('.tk-scroll');
  /** Deja `el` a la vista dentro del bloque del ticket, sin mover nada más de la pantalla. */
  function aLaVista(el, { centro = false, suave = false } = {}) {
    const c = caja();
    if (!el || !c) return;
    const r = el.getBoundingClientRect();
    const b = c.getBoundingClientRect();
    const margen = 12;
    const d = centro ? r.top + r.height / 2 - (b.top + b.height / 2)
      : r.top < b.top + margen ? r.top - b.top - margen
        : r.bottom > b.bottom - margen ? Math.min(r.bottom - b.bottom + margen, r.top - b.top - margen) : 0;
    if (d) c.scrollBy({ top: d, behavior: suave && !quieto() ? 'smooth' : 'auto' });
  }

  // ---------- Leer la foto ----------

  function reparte(t, F, gente) {
    t.dec = usaCentimos(monedaPanel(F)) ? 2 : 0;
    const l = leeTicket(t.trozos, { dec: t.dec });
    t.reparto = l.lineas.length ? R.nuevoReparto(l, gente, t.dec ? 1 : 100) : null;
    t.renglones = t.reparto ? renglones(t.trozos, l.lineas, t.ancho, t.alto, t.dec) : []; // dónde está cada línea en la foto (ui/lecturas/)
    Object.assign(t, { estado: t.reparto ? 'listo' : 'nada', abre: 0, edita: 0, puesto: null });
    alLeer();
  }

  /** Cambia solo la fila del gasto, sin repintar el panel. */
  function pintaFila() {
    const el = $('#f-lineas');
    if (el) el.innerHTML = filaTicket(gasto());
  }

  /** Al elegir una foto: si se puede, lee las líneas mientras se sigue apuntando el gasto. */
  async function lee(archivo) {
    const F = gasto();
    F.tk = null;
    if (!hayLector() || grupo().miembros.length < 2) return pintaFila();
    const t = { estado: 'leyendo', trozos: [], dec: 2, reparto: null, abierto: false, abre: 0, edita: 0, puesto: null };
    F.tk = t;
    pintaFila();
    try {
      const foto = await leeFoto(archivo);
      Object.assign(t, { trozos: foto.trozos, ancho: foto.ancho, alto: foto.alto });
      reparte(t, F, F.participantes);
    } catch {
      F.tk = F.tk === t ? null : F.tk; // no se ha podido abrir: ya lo dice el aviso de la foto
    }
    if (gasto() === F && (F.tk === t || !F.tk)) pintaFila();
  }

  /** Con otra moneda puede cambiar cómo se escriben los precios («1.200» yenes): se vuelve a interpretar lo leído, sin releer la foto. */
  function cambiaMoneda() {
    const F = gasto();
    const t = F.tk;
    if (t?.guardado) return void (F.tk = null); // recuperado al editar: sin lo leído no se puede reinterpretar (SPEC 3.30)
    if (t && t.estado !== 'leyendo' && t.dec !== (usaCentimos(monedaPanel(F)) ? 2 : 0)) reparte(t, F, F.participantes);
  }

  /**
   * Al editar un gasto que se repartió por líneas, el panel se puede volver a abrir como se dejó (SPEC 3.30, 18/12/2026).
   * Si el reparto guardado no vale o alguien de él ya no está en el grupo, el gasto se edita como siempre.
   */
  function reabre(guardado) {
    const F = gasto();
    const r = R.desdeGuardado(guardado);
    const ids = grupo().miembros.map((m) => m.id);
    if (!r || !r.gente.every((id) => ids.includes(id))) return;
    F.tk = { estado: 'listo', trozos: [], dec: usaCentimos(monedaPanel(F)) ? 2 : 0, reparto: r, abierto: false, abre: 0, edita: 0, puesto: null, guardado: true };
    F.tk.puesto = { huella: huella(F), texto: resumenComun(r, monedaPanel(F)) };
  }

  /** Lo que guarda el gasto: las líneas, solo si el gasto sigue como lo dejó «Listo». */
  const paraGuardar = () => {
    const F = gasto();
    return F.tk?.reparto && F.tk.puesto?.huella === huella(F) ? R.paraGuardar(F.tk.reparto) : null;
  };

  // ---------- Pintar el panel ----------

  const html = () => {
    const F = gasto();
    return hojaTicket(grupo(), F.tk, monedaPanel(F), F.ticketUrl);
  };

  /**
   * Repinta sin mover lo que se está tocando.
   * @param {{ fija?: number, muestra?: boolean, cara?: { l: number, p: string }, foco?: string, elige?: boolean }} [o]
   *   `fija`: la línea que no cambia de sitio. `muestra`: la línea recién elegida, que se vea entera. `cara`: la persona recién puesta.
   */
  function pinta({ fija = 0, muestra = false, cara, foco, elige = false } = {}) {
    const fila = () => $(`[data-l="${fija}"]`);
    const antes = fija ? fila()?.getBoundingClientRect().top : 0;
    const arriba = caja()?.scrollTop ?? 0;
    const lado = $('.tk-gente')?.scrollLeft ?? 0;
    const eligiendo = !!$('.tk-bandeja.eligiendo');
    const aviso = () => $('.tk-scroll > .tk-estado')?.offsetHeight ?? 0;
    const avisoAntes = aviso();
    hoja.innerHTML = html();
    hoja.scrollTop = 0;
    // Si el aviso de arriba aparece o se va con la lista ya bajada, las líneas no se mueven y el aviso no sale a medias.
    if (caja()) caja().scrollTop = arriba > 0 ? arriba + aviso() - avisoAntes : 0;
    if ($('.tk-gente')) $('.tk-gente').scrollLeft = lado;
    // La bandeja cambia la altura del bloque del ticket: la línea tocada se queda donde estaba.
    if (fija && fila() && caja()) caja().scrollTop += fila().getBoundingClientRect().top - antes;
    if (muestra) aLaVista($('.tk-ln.abre'), { suave: true });
    if (!eligiendo && $('.tk-bandeja.eligiendo')) anima($('.tk-bandeja'), { opacity: 0, transform: 'translateY(10px)' }, T_BANDEJA, CURVA_BANDEJA);
    if (cara) {
      const n = linea(cara.l).de.indexOf(cara.p);
      if (n >= 0) anima(hoja.querySelectorAll(`[data-l="${cara.l}"] .tk-caras .av`)[n], { opacity: 0, transform: 'scale(.7)' }, T_CARAS);
    }
    if (foco) {
      const f = $(foco);
      f?.focus({ preventScroll: true });
      if (elige) f?.select();
      aLaVista(f, { centro: true });
    }
  }

  /** El panel del ticket entra por la derecha, como una pantalla que sigue a otra, y se va por donde vino. */
  const entra = (signo) => [...hoja.children].forEach((el) => !el.matches('.grab') && anima(el, { opacity: 0, transform: `translateX(${signo * LADO}px)` }, T_ENTRA));

  /** Un cambio que se puede deshacer desde el aviso. */
  function conDeshacer(texto, hacer) {
    const t = tk();
    const antes = structuredClone(t.reparto);
    hacer(t.reparto);
    pinta();
    aviso(texto, () => {
      t.reparto = antes;
      Object.assign(t, { abre: 0, edita: 0 });
      if (tk() === t && t.abierto) pinta();
    });
  }

  // ---------- El editor de una línea o del total ----------

  /**
   * Pasa lo escrito al reparto. Sin importe (vacío o cero), se cierra sin cambiar nada: tocar fuera
   * o en otra cosa siempre deja salir (18/12/2026: «Escribir» el total obligaba a escribir algo).
   */
  function cierraEditor() {
    const t = tk();
    const campo = $('#tk-c');
    if (!t.edita || !campo) return (t.edita = 0), true;
    const l = t.edita === 'total' ? null : linea(t.edita);
    const cent = R.leeImporte(campo.value);
    if (!cent) {
      if (l && !l.cent) R.quitaLinea(t.reparto, l); // recién añadida y sin importe
    } else if (l) R.corrigeLinea(t.reparto, l, { n: $('#tk-n').value, uds: parseInt($('#tk-u').value, 10), cent: l.cent < 0 ? -cent : cent });
    else R.corrigeTotal(t.reparto, cent);
    t.edita = 0;
    return true;
  }

  function abreEditor(v, foco = '#tk-c') {
    const t = tk();
    const era = t.edita;
    if (!cierraEditor()) return;
    const va = v === 'total' ? v : Number(v);
    Object.assign(t, { abre: 0, edita: era === va ? 0 : va });
    pinta(t.edita ? { foco, elige: true } : {});
  }

  // ---------- Acciones ----------

  const acciones = {
    'tk-abre': () => {
      leeGasto();
      const F = gasto();
      const t = F.tk;
      if (F.participantes.length < 2) return aviso(txt('Elige al menos dos personas en el reparto'));
      // Si el gasto sigue como lo dejó «Listo», se conserva también a quien se quedó sin nada.
      if (t.puesto?.huella !== huella(F)) R.cambiaGente(t.reparto, grupo().miembros.map((m) => m.id).filter((id) => F.participantes.includes(id)));
      Object.assign(t, { abierto: true, abre: 0, edita: 0, sube: hoja.scrollTop });
      document.activeElement?.blur?.(); // baja el teclado
      hoja.innerHTML = html();
      hoja.scrollTop = 0;
      entra(1);
    },
    // Volver sin «Listo» no cambia el gasto; lo repartido se conserva por si se vuelve a entrar.
    'tk-atras': () => {
      const t = tk();
      cierraEditor();
      quitaAviso();
      Object.assign(t, { abierto: false, abre: 0 });
      pintaGasto();
      hoja.scrollTop = t.sube;
      entra(-1);
    },
    'tk-toca': (v) => {
      const t = tk();
      const id = Number(v);
      if (linea(id)?.fuera) return; // ya pagada aparte: no es de nadie
      t.abre = t.abre === id ? 0 : id;
      pinta({ fija: id, muestra: !!t.abre });
    },
    // «Hecho» de la bandeja: suelta la línea elegida (18/12/2026: ya no hay «Anterior» ni «Siguiente»).
    'tk-paso': () => {
      const t = tk();
      const id = t.abre;
      t.abre = 0;
      pinta({ fija: id });
    },
    // `v`: la línea y la persona, «3:m1».
    'tk-cara': (v) => {
      const corte = v.indexOf(':');
      const l = linea(v.slice(0, corte));
      const p = v.slice(corte + 1);
      R.alternaPersona(tk().reparto, l, p);
      pinta({ fija: l.id, cara: { l: l.id, p } });
      $(`.tk-cara[data-v="${CSS.escape(v)}"]`)?.focus({ preventScroll: true });
    },
    'tk-edita': (v) => abreEditor(v),
    'tk-nombre': (v) => abreEditor(v, '#tk-n'),
    'tk-vale': () => pinta(),
    // Deslizar una línea hacia la derecha, o «Incluir», la tacha como ya pagada aparte o la vuelve a meter (18/12/2026).
    'tk-fuera': (v) => {
      const t = tk();
      const l = linea(v);
      if (!l) return;
      if (!R.alternaFuera(t.reparto, l)) return aviso(txt('Tiene que quedar una línea por repartir'));
      Object.assign(t, { abre: t.abre === l.id ? 0 : t.abre, edita: 0 });
      pinta({ fija: l.id });
      $(`.tk-ln[data-l="${l.id}"]`)?.classList.add(l.fuera ? 'tacha' : 'incluye');
    },
    // «Quitar línea» del editor: para una línea mal leída, que no es del ticket.
    'tk-quita': (v) => {
      const t = tk();
      if (t.reparto.lineas.length < 2) return aviso(txt('Tiene que quedar una línea'));
      if (!linea(v).fuera && R.dentro(t.reparto).length < 2) return aviso(txt('Tiene que quedar una línea por repartir'));
      t.edita = 0;
      if (linea(v).cent) return conDeshacer(txt('Línea quitada'), (r) => R.quitaLinea(r, linea(v)));
      R.quitaLinea(t.reparto, linea(v));
      pinta();
    },
    'tk-separa': (v) => conDeshacer(txt('{n}, en {uds} líneas', { n: linea(v).n, uds: linea(v).uds }), (r) => {
      tk().abre = 0;
      R.separaLinea(r, linea(v));
    }),
    // Con importe (lo que falta), solo queda ponerle nombre; sin él, es lo primero que se escribe.
    'tk-anade': (v) => {
      const t = tk();
      const l = R.anadeLinea(t.reparto, Number(v) ? R.SIN_NOMBRE : txt('Propina'), Number(v) || 0);
      Object.assign(t, { abre: 0, edita: l.id });
      pinta({ foco: Number(v) ? '#tk-n' : '#tk-c', elige: true });
    },
    // El IVA que falta, y la respuesta a si el total ya lo lleva (28/12/2026).
    'tk-iva': () => conDeshacer(txt('IVA añadido'), (r) => R.anadeIva(r)),
    'tk-iva-suma': () => conDeshacer(txt('IVA añadido'), (r) => R.respondeIva(r, false)),
    'tk-iva-dentro': () => (R.respondeIva(tk().reparto, true), pinta()),
    'tk-suma': () => (R.usaSuma(tk().reparto), pinta()),
    'tk-pon': (v) => (R.ponCuenta(tk().reparto, linea(v)), pinta({ fija: Number(v) })),
    'tk-bien': (v) => (R.daPorBuena(tk().reparto, linea(v)), pinta({ fija: Number(v) })),
    'tk-bien-todo': () => (R.daPorBuenoElTicket(tk().reparto), pinta()),
    'tk-ir': () => aLaVista($('.tk-ln.dud'), { centro: true, suave: true }),
    'tk-ver': () => gasto().ticketUrl && abreVisor(gasto().ticketUrl),
    'tk-listo': () => {
      const F = gasto();
      const r = F.tk.reparto;
      if (!R.cuadra(r)) return caja()?.scrollTo({ top: 0, behavior: quieto() ? 'auto' : 'smooth' }); // arriba del ticket está qué falla y cómo arreglarlo
      if (R.enNegativo(r)) return; // lo dice la línea roja sobre el botón
      const { importe, participantes, fijos } = R.alGasto(r);
      const maximo = importeMaximo(monedaPanel(F));
      if (importe > maximo) return aviso(txt('El importe máximo es {importe}', { importe: formato(maximo, monedaPanel(F)) }));
      const varios = !!fijos && participantes.length > 1;
      Object.assign(F, {
        importe: aTeclado(importe), participantes, aMano: varios,
        fijos: varios ? Object.fromEntries(Object.entries(fijos).map(([id, c]) => [id, aCasilla(c)])) : {},
      });
      F.tk.puesto = { huella: huella(F), texto: resumenComun(r, monedaPanel(F)) };
      F.tk.sube = 0; // que se vea el importe puesto
      acciones['tk-atras']();
    },
  };

  // Lo que se esté escribiendo en el editor se guarda antes de hacer otra cosa.
  const SIN_GUARDAR = new Set(['tk-abre', 'tk-atras', 'tk-edita', 'tk-nombre', 'tk-quita', 'tk-ver']);
  for (const [k, hacer] of Object.entries(acciones)) {
    if (SIN_GUARDAR.has(k)) continue;
    acciones[k] = (v) => (tk()?.edita && !cierraEditor() ? undefined : (quitaAviso(), hacer(v)));
  }

  /** Tocar fuera del editor abierto (no en un botón, que ya lo cierra) lo cierra y guarda lo escrito. */
  function tocaFuera(destino) {
    const t = tk();
    if (!t?.abierto || !t.edita || destino.closest('.tk-ed, [data-a]')) return;
    cierraEditor();
    pinta();
  }

  return { acciones, lee, pintaFila, cambiaMoneda, tocaFuera, reabre, paraGuardar, abierto: () => !!tk()?.abierto };
}
