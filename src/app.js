// TrikiTown: arranque, navegación entre pantallas, paneles, avisos, gestos y acciones.
// Las pantallas se pintan como HTML en src/features; aquí se decide qué pasa al tocar.
import * as A from './lib/almacen.js?v=0.9.59';
import { yaDentro } from './domain/personas.js?v=0.9.59';
import { rotuloValido } from './domain/rotulo.js?v=0.9.59';
import { formato, aCentimos, aTeclado, aCasilla, ponMoneda, monedaActiva } from './domain/dinero.js?v=0.9.59';
import { importeEscrito, limpiaImporte, seEntiende, esCuenta, noCabe, IMPORTE_POSIBLE } from './domain/importe.js?v=0.9.59';
import { cambioEntre, leeCambio, convierteFijos, MONEDAS, nombreMoneda, cifrasImporte, importeMaximo } from './domain/monedas.js?v=0.9.59';
import { cambios, guardados } from './lib/cambio.js?v=0.9.59';
import { esc, partido } from './ui/html.js?v=0.9.59';
import { hojaImportar, paisesImportar } from './features/grupos/importar.js?v=0.9.59';
import { deTricount, deSplitwise, textoDe, claveTricount, buscaFijos, nombreDeFichero } from './domain/importa.js?v=0.9.59';
import { pintaInicio, cuerpoInicio, tengoTrikis, hojaNuevoGrupo, caraGrupo, caraTuya, fraseModo, hojaUnirme, menuMas, LI, menuFiltro } from './features/grupos/inicio.js?v=0.9.59';
import { enciendeMapa, reencuadraMapa, misPaises, vueloA, vaEnMapa, atrasEnMapa, cambiaMapa, preparaEjemplo, enMapaDeEjemplo } from './features/grupos/mapa.js?v=0.9.59';
import { cargaEjemplo } from './features/grupos/mapa-datos.js?v=0.9.59';
import { hojaMapa, pestanaMapa, buscaMapa, despliegaGastos } from './features/grupos/mapa-hojas.js?v=0.9.59';
import { hojaCamino, enciendeCamino } from './features/grupos/camino.js?v=0.9.59';
import { propuesta, paradasLimpias, destinosLimpios, indiceDestinos, destinosDelNombre, clave } from './domain/viaje.js?v=0.9.59';
import { restoLugar, chipsCiudades, chipsMonedaGrupo, chipsDestinos, chipsDestinosMoneda } from './features/grupos/lugar.js?v=0.9.59';
import { cargaCiudades, hayCiudades, lugaresDelMundo } from './lib/lugares.js?v=0.9.59';
import { pintaGrupo, hojaOpciones, hojaEditarGrupo, hojaEliminarGrupo, hojaSalirGrupo } from './features/grupos/grupo.js?v=0.9.59';
import { bloqueRepite, hojaFijo, esVariable } from './features/gastos/fijos.js?v=0.9.59';
import { hoy, diaMes } from './lib/fechas.js?v=0.9.59';
import { reglaPorDefecto, diaPara, MAXIMOS } from './domain/repetir.js?v=0.9.59';
import { chipFecha, menuFecha, giraRueda, eligeDia, ciudadParaGuardar } from './features/gastos/fecha.js?v=0.9.59';
import { hojaGasto, hojaDetalle, hojaEliminar, repartoTexto, importeHtml, mideImporte, largoImporte, cuadreDe, casillaRara, daCambio, textoCuadre, autoDe, partesTexto, botonCategoria, botonFoto, propiasDe, importeDe, lineaCambio, listaMonedas, filasMonedas, menuMoneda, monedaPanel } from './features/gastos/hojas.js?v=0.9.59';
import { ticketPorLineas } from './features/gastos/ticket-acciones.js?v=0.9.59';
import { hojaCategoria, hojaDia, porCasa, mesCasa, bajaCasa, cuerpoRatos } from './features/graficas/graficas.js?v=0.9.59';
import { enciendeCielo } from './ui/cielo.js?v=0.9.59';
import { enciendeSaldo, alPrincipio } from './ui/saldo-arriba.js?v=0.9.59';
import { buscaOAnade } from './domain/propias.js?v=0.9.59';
import { CATS, catInfo } from './lib/categorias.js?v=0.9.59';
import { abreCamara, camaraAbierta, cierraCamara } from './features/gastos/camara.js?v=0.9.59';
import { abreVisor, cierraVisor, visorAbierto } from './features/gastos/visor.js?v=0.9.59';
import * as T from './lib/tickets.js?v=0.9.59';
import * as P from './lib/perfil.js?v=0.9.59';
import { selectorAvatar, categoriaDe } from './lib/avatares.js?v=0.9.59';
import { pintaPersona } from './features/personas/ficha.js?v=0.9.59';
import { hojaInvitar, hojaYaDentro, pintaQuien, pintaFranja, enlaceDe, mensajeDe, frasesDe, codigoDe } from './features/invitar/invitar.js?v=0.9.59';
import { otraInvitacion } from './domain/invitacion.js?v=0.9.59';
import * as Mv from './ui/movimiento.js?v=0.9.59';
import { pintaAcceso, montaGoogle } from './features/acceso/acceso.js?v=0.9.59';
import { pintaAjustes, hojaTuMoneda, listaTuMoneda, cajaTuMoneda, miMoneda, hojaBorrarDatos, hojaBorrarCuenta, hojaAvisos, hojaCuenta, hojaPerfil, hojaSugiere, hojaSugerida, LARGO_SUGERENCIA, vistaFormato, VERSION } from './features/ajustes/ajustes.js?v=0.9.59';
import * as Av from './lib/avisos.js?v=0.9.59';
import * as Ub from './lib/ubicacion.js?v=0.9.59';
import { ciudadCerca, ciudadesPorFecha } from './domain/ciudad.js?v=0.9.59';
import { hojaUbicacion, hojaCiudad, filaCiudad, botonCiudad } from './features/gastos/ciudad.js?v=0.9.59';
import { intro } from './features/intro/intro.js?v=0.9.59';
import { hojaPagar, abreDeuda, verTodos, hojaInvito, hojaInvitado, textoInvita } from './features/saldos/saldos.js?v=0.9.59';
import { hojaExplica } from './features/saldos/explica.js?v=0.9.59';
import { alternaTodos } from './domain/reparto.js?v=0.9.59';
import { hojaInforme, pintaInforme, archivoDe } from './features/saldos/informe.js?v=0.9.59';
import { pintaNovedades, enciendeNovedades, creaNovedades } from './features/novedades/novedades.js?v=0.9.59';
import { NUMERO as NOVEDADES } from './features/novedades/contenido.js?v=0.9.59';
import { creaRuleta } from './features/ruleta/ruleta.js?v=0.9.59';
import { recordatorio, otraFrase, FRASES as FRASES_RECUERDA, NIVELES, nivelDe, anotaEnvio, OLVIDO, historialDe } from './domain/recordatorio.js?v=0.9.59';
import { hojaRecordar, pintaTarjeta, ponTexto, archivoRecordatorio, personasDe } from './features/saldos/recordar.js?v=0.9.59';
import * as catalogo from './features/saldos/catalogo.js?v=0.9.59';
import * as N from './lib/nube.js?v=0.9.59';
import * as U from './lib/uso.js?v=0.9.59';
import { pideAccesoNativo, esApp, esAppAndroid, hayTricount, leeTricountNativo, hayActualizaciones, ponActualizaciones, leeInvitacion } from './lib/plataforma.js?v=0.9.59';
import { resumenWidgets } from './domain/widgets.js?v=0.9.59';
import { csvGastos, nombreCsv } from './domain/exporta.js?v=0.9.59';
import { publica, alAbrirDesdeWidget } from './lib/widgets.js?v=0.9.59';
import { pintaGuia, pieGuia, pintaUna, navInicial, cuantosPasos, instalaYa, enMovil, esIOS, instalada } from './features/instalar/instalar.js?v=0.9.59';
import { variosDedos } from './ui/dedos.js?v=0.9.59';
import { enciendeVolver } from './ui/volver.js?v=0.9.59';
import { tipoError } from './lib/errores.js?v=0.9.59';
import { txt, eligeIdioma, idioma } from './lib/idioma.js?v=0.9.59';

const $ = (s) => document.querySelector(s);
const app = $('#app');
const hoja = $('#hoja');

// En la app (la de iPhone o la web instalada) la pantalla es fija, como en cualquier app: sin zoom con dos dedos
// ni con doble toque, y sin seleccionar texto al dejar el dedo (DECISIONS, 21/12/2026). En el navegador sí se amplía.
if (esApp || instalada()) {
  document.documentElement.classList.add('fija');
  const vista = document.querySelector('meta[name="viewport"]');
  vista?.setAttribute('content', `${vista.getAttribute('content')}, maximum-scale=1, user-scalable=no`);
  addEventListener('gesturestart', (ev) => ev.preventDefault()); // el pellizco de iOS sobre la página
}
const avisoEl = $('#aviso');
const guia = $('#guia');
// Lo fijo de index.html, en su idioma (el resto se pinta ya traducido).
$('#hoja').setAttribute('aria-label', txt('Panel'));
$('#guia').setAttribute('aria-label', txt('Instala TrikiTown'));
$('#visor').setAttribute('aria-label', txt('Foto del ticket'));
$('#camara').setAttribute('aria-label', txt('Cámara del ticket'));
const sinMovimiento = matchMedia('(prefers-reduced-motion: reduce)');
const css = getComputedStyle(document.documentElement);
const T_CUENTA = parseFloat(css.getPropertyValue('--t-count')) || 650;
const T_PISTA = parseFloat(css.getPropertyValue('--t-pista')) || 1100;
const T_MENU_SALE = parseFloat(css.getPropertyValue('--t-press')) || 150;
const T_CAJON_SALE = parseFloat(css.getPropertyValue('--t-cajon')) || 320;
const AVISO_CON_DESHACER = 4500;
const AVISO_CORTO = 1900;
const UMBRAL_GESTO = 80;
const TOPE_GESTO = 110; // a partir de aquí la fila cede cada vez menos
const PESTANAS = ['gastos', 'saldos', 'graficas', 'actividad'];

// Dónde está la persona. Niveles: Inicio (0) → Grupo, Acceso o ¿Quién eres? (1) → Ficha de persona (2).
const V = { vista: 'inicio', gid: null, pestana: 'gastos', persona: null, codigo: null, deNovedades: null };
/** Cómo se ve Inicio: 'lista' o 'mapa' (SPEC 3.21). Va aparte de V para que volver atrás no lo cambie. */
let vistaInicio = 'lista';
let mapaSinTrikis = false; // el mapa de ejemplo se abrió sin tener ningún Triki (SPEC 3.38)
const NIVEL = { inicio: 0, grupo: 1, acceso: 1, quien: 1, persona: 2, ajustes: 3, novedades: 1 };
/** Detrás de un grupo está Inicio; o «Novedades y dudas», si es el ejemplo que se abrió desde allí (SPEC 3.48). */
const detrasDeGrupo = () => (V.gid && V.deNovedades === V.gid ? 'novedades' : 'inicio');
/** Qué pantalla queda detrás de la actual. A Ajustes se llega desde Inicio o desde un grupo; a Acceso, desde Inicio, un grupo o Ajustes. */
const padre = () => ({ grupo: detrasDeGrupo(), novedades: 'inicio', quien: 'inicio', persona: 'grupo', ajustes: V.desde ?? 'inicio', acceso: V.desdeAcceso ?? 'inicio' }[V.vista] ?? null);
let profundidad = 0; // pasos hacia delante en el historial del navegador, para saber si "volver" puede usarlo

let F = null; // formulario de gasto abierto
let R = null; // panel de un gasto fijo abierto (grupos Casa)
let G = null; // formulario de grupo nuevo
let ED = null; // nombre, icono, lugar y personas de un grupo que se están cambiando
let M = null; // «Traer un grupo» de otra app: en qué paso va y lo leído
let FG = null; // grupo que se elimina o se abandona desde su tarjeta de Inicio (si no, el abierto)
let AV = null; // avatar que se está eligiendo: al crear un grupo, al unirse, desde la ficha o en ajustes
/** Pantalla de acceso. `primera`: la de bienvenida, la primera vez (SPEC 7); `despues`: enlace de invitación al que seguir. */
let C = { modo: 'entrar', correo: '', primera: false, despues: null };
let buscando = null; // código de enlace que se está pidiendo al servidor
let ocupado = false; // hay una petición de cuenta en curso: no se lanza otra
let GU = null; // guía de instalación abierta: { paso, codigo, manual, hecha }
let ultimaFrase = null; // frase del último recordatorio por WhatsApp, para no repetirla
let REC = null; // recordatorio abierto: { gid, clave, nivel, dias, texto }
let sugerencia = ''; // lo escrito en el cajón de sugerencias y sin enviar
let fraseInvita = null; // frase de invitación que se está enseñando (cambia con «Otra frase»)
/** @type {File|null} la imagen del informe abierto, lista antes del toque para que compartir no pierda el gesto en iOS */
let informeArchivo = null;
/** El camino que lleva el informe que se está haciendo (SPEC 3.36), o null. */
let paradasInforme = null;
/** «El camino del viaje» o «Tu viaje en el mapa» abierto (SPEC 3.36). */
let CM = null;
let CI = null; // la ciudad de un gasto que se está cambiando (SPEC 3.35): { id, pais, ciudad, qPais, obliga }
let alCerrar = null; // lo que hay que hacer cuando se cierre el panel abierto, se cierre como se cierre
/** El enlace del informe abre «Tu viaje en el mapa» de este Triki (su código) en cuanto se entra en él. */
let mapaTrasEntrar = null;
const avatarNuevo = (donde, avatar = null) => ({ donde, avatar, cat: categoriaDe(avatar), abierto: donde === 'ficha', nombre: '', foto: P.miFoto() });

const grupoActual = () => (V.gid ? A.grupo(V.gid) : null);
const enEjemplo = () => (V.vista === 'grupo' || V.vista === 'persona') && A.esEjemplo(grupoActual());
/**
 * Cuenta los países de un viaje que no estaban antes, uno a uno y sin decir de qué viaje ni de quién (SPEC 3.17).
 * El país va en el campo de la pantalla: dos letras. `donde`: 'triki' (destino de un Triki) o 'mapa' (alguien lo llevó a su mapa).
 */
const anotaPaises = (paises, antes, donde) => (paises ?? []).filter((p) => !antes.includes(p)).forEach((p) => U.anota('pais', p.toLowerCase(), donde));
/** Los países que este viaje ilumina en mi mapa. null si lo quité: al volver a ponerlo no se cuenta dos veces. */
const paisesEnMiMapa = (g) => (g.mapas?.[g.yo]?.quitado ? null : A.miMapa(g) ? [...new Set([...A.miMapa(g).map((p) => p.pais), ...A.destinosDe(g)])] : []);
// Nombre de la pantalla para las estadísticas de uso. Una pantalla del grupo de ejemplo no se cuenta: queda sin nombre.
const pantallaUso = () => (enEjemplo() ? '' : V.vista === 'grupo' ? V.pestana : V.vista === 'persona' ? 'ficha' : V.vista);

// ---------- Respuesta háptica ----------

// Android vibra con la API estándar. Safari en iPhone no la tiene, pero da un toque háptico al
// cambiar un interruptor (<input type="checkbox" switch>): se pulsa uno invisible.
// La app de iPhone tiene su propio motor (VistaWeb.swift): ahí el golpe se nota de verdad.
function haptico(fuerte = false) {
  if (A.ajuste('vibra') === false) return;
  if (navigator.userActivation && !navigator.userActivation.isActive) return; // solo tras un toque real
  const nativo = globalThis.webkit?.messageHandlers?.vibra;
  if (nativo) return void nativo.postMessage(fuerte ? 'fuerte' : 'suave');
  if (navigator.vibrate) return void navigator.vibrate(fuerte ? 30 : 8);
  const etiqueta = document.createElement('label');
  etiqueta.hidden = true;
  const interruptor = document.createElement('input');
  interruptor.type = 'checkbox';
  interruptor.setAttribute('switch', '');
  etiqueta.append(interruptor);
  // Este clic es solo para vibrar: que no llegue a la app. Como nace fuera de ella, se tomaba por un toque fuera del panel
  // y lo cerraba, con lo que se estuviera haciendo dentro (web en iPhone, de la 0.9.36 a la 0.9.42).
  etiqueta.addEventListener('click', (ev) => ev.stopPropagation());
  document.head.append(etiqueta);
  etiqueta.click();
  etiqueta.remove();
}

// La bola de nieve del cielo claro (cielo.js) avisa al reventar contra la pantalla: el móvil da un golpe (SPEC 3.2).
document.addEventListener('bola-golpe', () => haptico(true));

// ---------- Alto visible ----------

// Con el teclado del iPhone abierto, la app ocupa solo lo que se ve: los paneles quedan encima
// del teclado en vez de irse bajo la barra de estado.
const vista = window.visualViewport;
let remide = 0;
let entera = { ancho: 0, alto: 0 }; // lo más alta que se ha visto la pantalla con este ancho
/** En la app instalada, el iPhone a veces no devuelve el alto que quitó al sacar el teclado: todo se queda como en un móvil
 *  más pequeño, con una franja abajo, hasta cerrar la app (fallo de iOS, 22/12/2026). Quitar y poner la app hace que la mida otra vez. */
function recuperaAlto() {
  if (innerWidth !== entera.ancho) entera = { ancho: innerWidth, alto: 0 };
  const falta = entera.alto - innerHeight;
  entera.alto = Math.max(entera.alto, innerHeight);
  if (falta <= 4 || !instalada() || document.hidden || document.activeElement?.matches?.('input, textarea, select, [contenteditable]')) return;
  const bajados = [...app.querySelectorAll('*')].filter((e) => e.scrollTop || e.scrollLeft).map((e) => [e, e.scrollTop, e.scrollLeft]);
  app.style.display = 'none';
  void app.offsetHeight;
  app.style.display = '';
  for (const [e, y, x] of bajados) { e.scrollTop = y; e.scrollLeft = x; }
  for (const a of app.getAnimations?.({ subtree: true }) ?? []) try { a.finish(); } catch { /* las que no acaban nunca siguen */ } // que nada vuelva a entrar en escena
}
/** Los buscadores y lo que sube con cada uno (su lista sale justo debajo). */
const SUBE = { 'f-qmon': '.monedas', 'aj-qmon': '.monedas', 'gm-q': '.monedas', 'dt-q': '#dt-q', 'lg-pais': '#lg-pais', 'lg-ciudad': '#lg-ciudad', 'mn-q': '.mn-busca' };
/** Escribiendo en uno, sube a lo alto del panel para que el teclado no tape los resultados. Se repite cada vez que cambia el alto
 *  visible: al salir el teclado, `ajustaAlto` lo dejaba pegado a él, con los países debajo, y no se podían tocar (23/12/2026). */
function subeBuscador() {
  const campo = document.activeElement, que = SUBE[campo?.id] && campo.closest(SUBE[campo.id]);
  que?.scrollIntoView({ block: 'start', behavior: sinMovimiento.matches ? 'auto' : 'smooth' });
}
let altoAntes = 0;
function ajustaAlto() {
  if (vista.scale > 1.01) return; // con zoom de pellizco no se toca nada
  const cambia = vista.height !== altoAntes;
  altoAntes = vista.height;
  // Sin un campo activo, nada justifica que la página siga desplazada. El teclado la sube y, en la app
  // instalada, iOS a veces no la devuelve: la cabecera se queda bajo la barra de estado y los toques caen
  // más abajo de donde se ve cada cosa.
  const enCampo = document.activeElement?.matches?.('input, textarea, select, [contenteditable]');
  if (!enCampo && (scrollY || vista.offsetTop)) scrollTo(0, 0);
  const raiz = document.documentElement.style;
  // Solo se encoge mientras se escribe. Sin teclado la app ocupa la pantalla entera (100dvh en base.css):
  // en el iPhone, el alto visible a veces llega sin las zonas de la hora y del indicador de inicio, y la
  // barra de pestañas se quedaba flotando sobre una franja vacía (14/12/2026).
  if (!enCampo) {
    raiz.removeProperty('--alto');
    raiz.removeProperty('--arriba');
    clearTimeout(remide);
    remide = setTimeout(recuperaAlto, 450); // cuando el teclado y el panel ya se han ido
    return;
  }
  raiz.setProperty('--alto', `${vista.height}px`);
  raiz.setProperty('--arriba', `${vista.offsetTop}px`);
  // Un buscador solo sube cuando el teclado sale o se va: si no, al deslizar los resultados volvería arriba.
  if (SUBE[document.activeElement.id]) cambia && subeBuscador();
  else if (document.activeElement.matches('input')) document.activeElement.scrollIntoView({ block: 'nearest' });
}
if (vista) {
  vista.addEventListener('resize', ajustaAlto);
  vista.addEventListener('scroll', ajustaAlto);
  // Al cerrar el teclado o volver a la app, se recoloca cuando iOS ha terminado de mover la vista.
  addEventListener('focusout', () => setTimeout(ajustaAlto, 80));
  addEventListener('focusin', (ev) => {
    if (SUBE[ev.target.id]) setTimeout(subeBuscador, 300);
  });
  addEventListener('pageshow', ajustaAlto);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) ajustaAlto(); });
  ajustaAlto();
}

// ---------- Pintar ----------

function pinta(nombre) {
  const g = grupoActual();
  ponMoneda(nombre === 'inicio' ? 'EUR' : A.monedaDe(g)); // SPEC 3.25: los importes del grupo, en su moneda
  if (nombre === 'inicio') return pintaInicio(vistaInicio);
  if (nombre === 'acceso') return pintaAcceso(C);
  if (nombre === 'novedades') return pintaNovedades();
  if (nombre === 'ajustes') {
    if (AV?.donde !== 'ajustes') AV = { ...avatarNuevo('ajustes', A.miAvatar()), nombre: A.ajuste('miNombre') ?? '' };
    return pintaAjustes(AV);
  }
  if (nombre === 'quien') {
    if (AV?.donde !== 'quien') AV = { ...avatarNuevo('quien', A.miAvatar()), nombre: A.ajuste('miNombre') ?? '' };
    return pintaQuien(V.codigo ? A.porCodigo(V.codigo) : null, AV, buscando === V.codigo);
  }
  if (!g) return '';
  const k = A.cuentas(g);
  return nombre === 'grupo' ? pintaGrupo(g, k, V) : pintaPersona(g, k, V);
}

/** Lo que hace el mapa de Inicio fuera de sí mismo: abrir un panel, avisar y vibrar. */
const alMapa = { abre: (html) => abreHoja(html), avisa: (texto) => aviso(texto), vibra: () => haptico() };

/** Repinta la pantalla actual (y la que queda detrás). Con `anim`, lanza las animaciones de entrada. */
function refresca(anim = false) {
  if (V.vista === 'acceso' && Mv.entrando()) return; // el botón está esperando a la cuenta
  const g = grupoActual();
  // Quien miraba el mapa de ejemplo sin tener Trikis y acaba de crear uno o de unirse, vuelve a su lista.
  if (mapaSinTrikis && tengoTrikis()) {
    mapaSinTrikis = false;
    if (enMapaDeEjemplo()) {
      vistaInicio = 'lista';
      reencuadraMapa();
    }
  }
  if ((V.vista === 'grupo' || V.vista === 'persona') && (!g || !g.yo)) V.vista = 'inicio';
  if (padre() === 'grupo' && !g?.yo) V.desde = V.desdeAcceso = null;
  // Detrás quedan la pantalla de la que se viene y las anteriores a esa.
  const detrasDe = new Set();
  for (let p = padre(), vista = V.vista; p; ) {
    detrasDe.add(p);
    vista = p;
    p = { grupo: detrasDeGrupo(), novedades: 'inicio', persona: 'grupo', ajustes: V.desde ?? 'inicio' }[vista] ?? null;
  }
  for (const nombre of Object.keys(NIVEL)) {
    const el = $(`#v-${nombre}`);
    const actual = nombre === V.vista;
    const detras = !actual && detrasDe.has(nombre);
    if (actual || detras) {
      const arriba = el.querySelector('.scroll')?.scrollTop ?? 0;
      if (nombre === 'inicio') {
        if (pintaInicioEn(el, anim && actual)) enciendeMapa(el, alMapa);
      } else if (nombre === 'novedades') {
        // No depende de los datos: solo se pinta al entrar. Así, al llegar cambios o al volver del ejemplo, la duda sigue abierta (SPEC 3.48).
        if ((anim && actual) || !el.firstElementChild) {
          el.innerHTML = pinta(nombre);
          enciendeNovedades(el);
        }
      } else el.innerHTML = pinta(nombre);
      const sc = el.querySelector('.scroll');
      if (sc && !(anim && actual)) sc.scrollTop = arriba;
    }
    // `anim` puede ser 'der' o 'izq': cambio de pestaña, el contenido entra desde ese lado.
    // «Novedades y dudas» se recoge en su botón, salvo si se vuelve deslizando: entonces se va con el dedo, como las demás.
    const recoge = nombre === 'novedades' && !actual && !detras && !sinMovimiento.matches
      && (el.classList.contains('recoge') || (el.classList.contains('on') && V.vista === 'inicio' && !volver.yendo() && !app.classList.contains('quieto')));
    el.className = `view${actual ? ' on' : detras ? ' back' : ''}${recoge ? ' recoge' : ''}${anim && actual ? ` enter${typeof anim === 'string' ? ` cambio ${anim}` : ''}` : ''}`;
    el.inert = !actual || app.classList.contains('hoja');
  }
  // El enlace del informe (SPEC 3.36): al entrar en ese Triki, «Tu viaje en el mapa».
  if (mapaTrasEntrar && V.vista === 'grupo' && g?.yo && g.codigo === mapaTrasEntrar) {
    mapaTrasEntrar = null;
    setTimeout(() => !app.classList.contains('hoja') && grupoActual()?.id === g.id && acciones['mi-mapa'](), 450);
  }
  if (anim) {
    app.classList.remove('nav-compacta'); // al navegar o cambiar de pestaña, la barra vuelve a su tamaño
    ultimoScroll = 0;
  }
  if (anim) cuenta($(`#v-${V.vista}`));
  revelaAlDeslizar($(`#v-${V.vista}`), anim);
  if (V.vista === 'grupo') Mv.giraRueda($('#v-grupo'), anim === true);
  enciendeCielo($(`#v-${V.vista}`));
  enciendeSaldo($(`#v-${V.vista}`)); // en Gastos, el saldo sube a la cabecera al bajar (SPEC 3.2)
  U.pantalla(pantallaUso());
  ensenaPistas();
  if (V.vista === 'grupo') T.limpia(grupoActual()); // fotos de tickets que ya no usa nadie, una vez al día
  if (V.vista === 'acceso') montaGoogle($('#g-boton'), (token, nonce) => conCuenta(() => N.entraGoogleToken(token, nonce), () => U.anota('cuenta', '', 'google')));
  Mv.trasPintar();
  aWidgets();
}

/** Pasa a los widgets de iPhone el resumen de los grupos (SPEC 3.23). Fuera de la app no hace nada. */
const aWidgets = () => esApp && publica(resumenWidgets(A.grupos(), { archivados: A.ajuste('archivados'), ultimo: A.ajuste('ultimoGrupo') ?? null }));

/**
 * Inicio se repinta tras cada sincronización. Si la cabecera no ha cambiado se deja como está, y el cuerpo
 * solo se cambia si es distinto: así un toque en el selector o en una tarjeta no se pierde porque el botón
 * se sustituya entre que se pulsa y se suelta. Devuelve si el cuerpo se ha pintado de nuevo.
 */
let cuerpoPintado = '';

/** Abre o cierra el menú del + de Inicio, sin repintar el botón (SPEC 3.1). */
function pintaMenuMas(abre) {
  const mas = document.querySelector('#mas');
  if (!mas) return;
  mas.querySelector('#menu-mas')?.remove();
  mas.querySelector('.fab').setAttribute('aria-expanded', String(abre));
  if (abre) mas.insertAdjacentHTML('beforeend', menuMas());
}

// ---------- La lista de Inicio: filtro y Archivados (SPEC 3.45) ----------

/** Pone el cuerpo de la lista y se queda con lo pintado, para no repintarlo si no cambia. */
function ponLista() {
  const cuerpo = $('#v-inicio #inicio-cuerpo');
  cuerpo.innerHTML = cuerpoInicio('lista');
  cuerpoPintado = cuerpo.innerHTML;
}
/** Abre o cierra el menú del filtro, sin repintar su botón. */
function pintaFiltro(abre) {
  const boton = $('#v-inicio [data-a="ini-menu"]');
  const menu = document.getElementById('menu-filtro');
  boton?.setAttribute('aria-expanded', String(abre));
  if (!abre && menu) {
    menu.removeAttribute('id'); // se está yendo: ya no cuenta como abierto
    menu.classList.add('sale');
    setTimeout(() => menu.remove(), sinMovimiento.matches ? 0 : T_MENU_SALE);
  } else if (abre && !menu) boton?.insertAdjacentHTML('afterend', menuFiltro());
}
/** Abre o cierra Archivados debajo de su píldora, sin repintar la lista: su flecha gira y las tarjetas entran una detrás de otra. */
let antesDeAbrir = 0; // dónde estaba la lista, para volver ahí al cerrar
function abreArchivados(abre) {
  LI.archivados = abre;
  const nueva = document.createElement('template');
  nueva.innerHTML = cuerpoInicio('lista');
  cuerpoPintado = nueva.innerHTML;
  const lista = $('#v-inicio #ini-lista'), pildora = lista.querySelector('.ini-arch'), sc = lista.closest('.scroll');
  const suave = sinMovimiento.matches ? 'instant' : 'smooth';
  pildora.classList.toggle('on', abre);
  pildora.setAttribute('aria-expanded', String(abre));
  const viejo = lista.querySelector('.ini-cajon');
  if (!abre) {
    viejo?.classList.add('sale');
    sc.scrollTo({ top: Math.min(antesDeAbrir, sc.scrollTop), behavior: suave });
    return void setTimeout(() => viejo?.remove(), sinMovimiento.matches ? 0 : T_CAJON_SALE); // cuando la lista ya ha vuelto: antes daba un salto
  }
  viejo?.remove();
  antesDeAbrir = sc.scrollTop;
  const cajon = nueva.content.querySelector('.ini-cajon');
  cajon.classList.add('entra');
  pildora.after(cajon);
  // Sube lo justo para que se vean, sin meter la píldora debajo de la cabecera.
  const s = sc.getBoundingClientRect();
  const falta = Math.min(cajon.getBoundingClientRect().bottom - s.bottom + 24, pildora.getBoundingClientRect().top - s.top - 84);
  if (falta > 0) sc.scrollBy({ top: falta, behavior: suave });
  setTimeout(ensenaDesarchivar, T_CUENTA);
}
function pintaInicioEn(el, desdeCero) {
  const html = pinta('inicio');
  const viejo = el.querySelector('.inicio');
  if (!desdeCero && viejo) {
    const t = document.createElement('template');
    t.innerHTML = html;
    const nuevo = t.content.querySelector('.inicio');
    const cuerpo = nuevo.querySelector('#inicio-cuerpo').innerHTML;
    if (nuevo.className === viejo.className && [0, 1].every((i) => nuevo.children[i].outerHTML === viejo.children[i]?.outerHTML)) {
      if (cuerpo === cuerpoPintado) return false;
      const conMenu = document.getElementById('menu-filtro');
      viejo.querySelector('#inicio-cuerpo').innerHTML = cuerpoPintado = cuerpo;
      if (conMenu) { // llegan cambios con el filtro abierto: sigue abierto, con sus números al día
        pintaFiltro(true);
        document.getElementById('menu-filtro')?.style.setProperty('animation', 'none');
      }
      return true;
    }
  }
  el.innerHTML = html;
  cuerpoPintado = el.querySelector('#inicio-cuerpo')?.innerHTML ?? '';
  return true;
}

/** Última cifra que se vio de cada cifra principal en esta apertura de la app (pantalla y orden → importe y signo). */
const cifrasVistas = new Map();

/**
 * La cifra principal cuenta desde cero la primera vez que se ve en cada apertura de la app. Después, solo si ha
 * cambiado, desde la cifra que se vio la última vez: así la cuenta avisa de un cambio de verdad. Si no ha cambiado,
 * se queda quieta (la pantalla ya la pinta con su valor final).
 */
function cuenta(raiz) {
  const pantalla = `${V.vista}/${V.gid}/${V.pestana}/${V.persona ?? ''}`;
  raiz.querySelectorAll('[data-count]').forEach((el, i) => {
    const fin = Number(el.dataset.count);
    const signo = el.dataset.signo ?? '';
    const clave = `${pantalla}#${i}`;
    const antes = cifrasVistas.get(clave);
    cifrasVistas.set(clave, { fin, signo });
    if (sinMovimiento.matches || (antes && antes.fin === fin && antes.signo === signo)) return;
    const desde = antes && antes.signo === signo ? antes.fin : 0;
    const t0 = performance.now();
    const paso = (t) => {
      if (!el.isConnected) return; // la pantalla se ha vuelto a pintar: la cifra nueva ya tiene su valor
      const q = Math.min(1, Math.max(0, (t - t0) / T_CUENTA));
      const texto = signo + formato(Math.round(desde + (fin - desde) * (1 - (1 - q) ** 3)));
      if ('partido' in el.dataset) el.innerHTML = partido(texto);
      else el.textContent = texto;
      if (q < 1) requestAnimationFrame(paso);
    };
    requestAnimationFrame(paso);
  });
}

/** Prueba (SPEC 3.16): las filas de gastos y las barras que no se ven al entrar aparecen al llegar
 *  a la pantalla, una sola vez. Las que ya se ven entran con la animación de siempre. */
let observaRevela = null;
let revelados = new Set(); // filas y barras que ya han aparecido en esta visita a la pantalla
let pantallaRevela = '';
function revelaAlDeslizar(raiz, anim) {
  observaRevela?.disconnect();
  const pantalla = `${V.vista}/${V.gid}/${V.pestana}/${V.persona ?? ''}`;
  // Al llegar a una pantalla se empieza de cero. Un repintado sin navegar (sincronización, guardar,
  // deshacer) conserva lo ya visto: si no, las filas de más abajo dejarían de aparecer al deslizar.
  const nueva = Boolean(anim) || pantalla !== pantallaRevela;
  if (nueva) revelados = new Set();
  pantallaRevela = pantalla;
  if (sinMovimiento.matches || !('IntersectionObserver' in window)) return;
  const sc = raiz.querySelector('.scroll');
  if (!sc) return;
  // Por encima de la barra de pestañas, que flota sobre la lista: lo que aparece detrás de ella no se ve.
  const fondo = sc.getBoundingClientRect().bottom; // el borde de la lista, no el de la ventana: Safari mide distinto
  const barra = raiz.querySelector('.nav')?.getBoundingClientRect();
  const abajo = barra?.height ? Math.min(fondo, barra.top) : fondo;
  const piezas = [];
  // Al navegar, los bloques y las filas llegan desplazados (la entrada «sube», --sube-y): la fila se mide donde va a quedar,
  // no donde está en ese instante. Si no, la que queda justo en el borde de la barra se da por no vista al llegar y por vista al volver.
  const subidas = new Map();
  const subida = (el) => {
    if (!anim) return 0;
    let y = 0;
    for (let e = el; e && e !== sc; e = e.parentElement) {
      if (!subidas.has(e)) subidas.set(e, new DOMMatrixReadOnly(getComputedStyle(e).transform).m42);
      y += subidas.get(e);
    }
    return y;
  };
  sc.querySelectorAll('.card > .sw, .track').forEach((el, i) => {
    const clave = el.querySelector('[data-v]')?.dataset.v ?? `#${i}`;
    el.dataset.clave = clave;
    if (revelados.has(clave)) return;
    if (el.getBoundingClientRect().top - subida(el) > abajo) return piezas.push(el);
    revelados.add(clave);
    // Aparece a la vista sin haber navegado: es un gasto nuevo (tuyo o de otra persona). Entra igual.
    if (!nueva) el.classList.add('visto');
  });
  if (!piezas.length) return;
  observaRevela = new IntersectionObserver((entradas) => {
    let n = 0;
    for (const e of entradas) {
      if (!e.isIntersecting) continue;
      observaRevela.unobserve(e.target);
      revelados.add(e.target.dataset.clave);
      e.target.style.setProperty('--orden', String(n++)); // las que llegan juntas, una detrás de otra
      e.target.classList.replace('por-ver', 'visto');
    }
  }, { root: sc, rootMargin: `0px 0px -${Math.round(fondo - abajo + 12)}px 0px` });
  for (const el of piezas) {
    el.classList.add('por-ver');
    observaRevela.observe(el);
  }
}

// ---------- Pistas de los gestos de deslizar ----------

// SPEC 3.1 y 3.4: una vez por apertura de la app, como mucho PISTAS_MAX veces, hasta que la persona hace el gesto.
// La fila o la tarjeta se aparta solo lo justo para leer la palabra que espera detrás, y vuelve.
const PISTAS_MAX = 3;
const CURVA_PISTA = 'cubic-bezier(.77, 0, .175, 1)';
const tocaPista = (hecho, veces, enEstaApertura) => !enEstaApertura && !sinMovimiento.matches && !A.ajuste(hecho) && (A.ajuste(veces) ?? 0) < PISTAS_MAX;
const tapada = () => document.getElementById('intro') || app.classList.contains('hoja') || GU || document.visibilityState !== 'visible';
/** Lo que se aparta para dejar ver la palabra: desde su borde (izquierdo o derecho) hasta el final de la palabra, y un poco de aire. */
function asoma(hint) {
  if (!hint) return '60px';
  const c = hint.parentElement.getBoundingClientRect();
  const h = hint.getBoundingClientRect();
  return `${Math.round((hint.classList.contains('hl') ? h.right - c.left : c.right - h.left) + 10)}px`;
}

/** La ayuda del gesto de la pantalla que se ve, si toca. Se llama al pintar y al quitarse lo que la tapaba. */
function ensenaPistas() {
  if (V.vista === 'inicio') ensenaArchivar();
  else if (V.vista === 'grupo' && V.pestana === 'gastos') ensenaGesto();
}

let pista = null;
let pistaGastosVista = false;
function ensenaGesto() {
  if (pista || !tocaPista('gestoVisto', 'pistasGesto', pistaGastosVista)) return;
  pista = setTimeout(() => {
    const fila = $('#v-grupo.on .sw .row');
    if (!fila || tapada()) return void (pista = null);
    const sw = fila.parentElement;
    const ida = (dx) => ({ transform: `translateX(${dx})`, easing: CURVA_PISTA });
    const vuelta = { transform: 'translateX(0)', easing: CURVA_PISTA };
    const izq = ida(`-${asoma(sw.querySelector('.hr'))}`); // enseña "Eliminar"
    const der = ida(asoma(sw.querySelector('.hl'))); // enseña "Editar"
    const a = fila.animate([vuelta, { ...izq, offset: 0.22 }, { ...izq, offset: 0.36 }, { ...vuelta, offset: 0.5 }, { ...der, offset: 0.72 }, { ...der, offset: 0.86 }, vuelta], { duration: 2 * T_PISTA });
    const corta = () => a.cancel();
    document.addEventListener('pointerdown', corta, { once: true });
    a.onfinish = () => {
      document.removeEventListener('pointerdown', corta);
      pistaGastosVista = true;
      pista = null;
      A.ponAjuste('pistasGesto', (A.ajuste('pistasGesto') ?? 0) + 1);
    };
    a.oncancel = () => (pista = null);
  }, T_CUENTA);
}

/** Aparta una tarjeta de Inicio lo justo para enseñar lo que hay detrás, y vuelve. Promete si se ha visto entera (tocar la corta). */
function asomaTarjeta(tarjeta) {
  const quieta = { transform: 'translateX(0)', easing: CURVA_PISTA };
  const fuera = { transform: `translateX(-${asoma(tarjeta.parentElement.querySelector('.hint'))})`, easing: CURVA_PISTA };
  tarjeta.parentElement.classList.add('mueve');
  const a = tarjeta.animate([quieta, { ...fuera, offset: 0.4 }, { ...fuera, offset: 0.65 }, quieta], { duration: T_PISTA });
  const corta = () => a.cancel();
  document.addEventListener('pointerdown', corta, { once: true });
  return a.finished.then(() => true, () => false).then((entera) => {
    document.removeEventListener('pointerdown', corta);
    tarjeta.parentElement?.classList.remove('mueve');
    return entera;
  });
}

// En Inicio, la primera tarjeta activa enseña «Archivar».
let pistaInicio = null;
let pistaInicioVista = false;
function ensenaArchivar() {
  if (pistaInicio || !tocaPista('archivarHecho', 'pistasArchivar', pistaInicioVista)) return;
  const primera = () => document.querySelector('#v-inicio.on .tarjeta.desliza > .grupo:not(.archivado)');
  if (!primera()) return;
  pistaInicio = setTimeout(async () => {
    const tarjeta = primera();
    // Si algo la tapa (la animación de entrada, un panel, la guía), se deja para cuando se vea.
    if (tarjeta && !tapada() && (await asomaTarjeta(tarjeta))) {
      pistaInicioVista = true;
      A.ponAjuste('pistasArchivar', (A.ajuste('pistasArchivar') ?? 0) + 1);
    }
    pistaInicio = null;
  }, T_CUENTA);
}

// «Desarchivar», la primera vez que se abre Archivados en cada apertura de la app (SPEC 3.45). Los ejemplos no gastan la ayuda.
let pistaArchivadosVista = false;
async function ensenaDesarchivar() {
  const tarjeta = document.querySelector('#v-inicio.on .ini-cajon:not(.sale) .grupo.archivado:not([data-v^="demo-"])');
  if (!tarjeta || gesto || tapada() || !tocaPista('desarchivarHecho', 'pistasDesarchivar', pistaArchivadosVista)) return;
  if (!(await asomaTarjeta(tarjeta))) return;
  pistaArchivadosVista = true;
  A.ponAjuste('pistasDesarchivar', (A.ajuste('pistasDesarchivar') ?? 0) + 1);
}

// ---------- Guía de instalación ----------

function abreGuia(codigo = null) {
  GU = { paso: 0, codigo, manual: false, hecha: false, nav: navInicial() };
  pintaLaGuia();
  guia.classList.add('ver');
  guia.focus({ preventScroll: true });
}

function pintaLaGuia() {
  guia.innerHTML = pintaGuia(GU);
  ponPasoGuia();
}

/** Cambia de paso sin repintar: la pista se desliza y los dibujos del paso nuevo arrancan. */
function ponPasoGuia() {
  GU.paso = Math.max(0, Math.min(GU.paso, cuantosPasos(GU) - 1));
  guia.querySelector('.g-pista').style.setProperty('--p', GU.paso);
  for (const s of guia.querySelectorAll('.g-paso')) {
    const on = Number(s.dataset.i) === GU.paso;
    s.classList.toggle('on', on);
    s.inert = !on;
    s.setAttribute('aria-hidden', String(!on));
  }
  guia.querySelector('.g-pie').innerHTML = pieGuia(GU);
}

function cierraGuia() {
  A.ponAjuste('guiaVista', true);
  guia.classList.remove('ver');
  GU = null;
  ensenaPistas(); // la guía tapaba la pantalla: la ayuda del gesto sale ahora
}

// Deslizar la guía con el dedo: sigue 1:1, cede en los extremos y al soltar decide por distancia o velocidad.
let arrastreGuia = null;
guia.addEventListener('pointerdown', (ev) => {
  if (variosDedos()) return anulaGuia();
  if (!GU || !ev.target.closest('.g-pista')) return;
  arrastreGuia = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, dx: 0, t: ev.timeStamp, v: 0, activo: false };
});
/** Con un segundo dedo, la guía vuelve a la página en la que estaba. */
function anulaGuia() {
  if (!arrastreGuia) return;
  arrastreGuia = null;
  const pista = guia.querySelector('.g-pista');
  if (pista) {
    pista.style.transition = '';
    pista.style.transform = '';
  }
}
guia.addEventListener('pointermove', (ev) => {
  const d = arrastreGuia;
  if (!d || ev.pointerId !== d.id) return;
  if (variosDedos()) return anulaGuia();
  const dx = ev.clientX - d.x;
  if (!d.activo) {
    if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(ev.clientY - d.y)) d.activo = true;
    else return;
  }
  const fin = (dx > 0 && GU.paso === 0) || (dx < 0 && GU.paso === cuantosPasos(GU) - 1);
  const mueve = fin ? dx / 3 : dx;
  const dt = ev.timeStamp - d.t;
  if (dt > 0) d.v = (mueve - d.dx) / dt;
  d.dx = mueve;
  d.t = ev.timeStamp;
  const pista = guia.querySelector('.g-pista');
  pista.style.transition = 'none';
  pista.style.transform = `translateX(calc(-100% * ${GU.paso} + ${mueve}px))`;
});
function sueltaGuia(ev) {
  const d = arrastreGuia;
  if (d && ev.pointerId !== d.id) return;
  arrastreGuia = null;
  if (!d?.activo || !GU) return;
  reciénDeslizado = true;
  setTimeout(() => (reciénDeslizado = false), 60);
  const pista = guia.querySelector('.g-pista');
  pista.style.transition = '';
  pista.style.transform = '';
  const ancho = guia.offsetWidth;
  if (d.dx < -ancho * 0.22 || d.v < -0.45) GU.paso++;
  else if (d.dx > ancho * 0.22 || d.v > 0.45) GU.paso--;
  ponPasoGuia();
}
guia.addEventListener('pointerup', sueltaGuia);
guia.addEventListener('pointercancel', (ev) => arrastreGuia && ev.pointerId === arrastreGuia.id && anulaGuia());

/** Un grupo archivado en el que otra persona ha cambiado algo vuelve a activos, y se avisa. */
function revisaArchivados() {
  const vuelven = A.despiertaArchivados();
  if (vuelven.length) aviso(txt('«{x}» vuelve a activos: hay cambios nuevos', { x: vuelven[0] }));
  return vuelven.length > 0;
}

/** Un grupo que otra persona ha eliminado desaparece de aquí al sincronizar (SPEC 3.19): se avisa y, si estaba abierto, se vuelve a Inicio. */
function revisaEliminados() {
  const idos = A.recienEliminados();
  if (!idos.length) return;
  if ((V.vista === 'grupo' || V.vista === 'persona') && !grupoActual() && app.classList.contains('hoja')) cierraHoja();
  aviso(txt('«{x}» se ha eliminado', { x: idos[0] }));
}

// ---------- Navegación ----------

function ir(cambios, { anim = true, reemplaza = false } = {}) {
  // Un panel es de la pantalla que lo abrió: no se queda encima de la siguiente.
  if (cambios.vista && cambios.vista !== V.vista && app.classList.contains('hoja')) cierraHoja();
  Object.assign(V, cambios);
  if (reemplaza) history.replaceState({ ...V }, '');
  else {
    history.pushState({ ...V }, '');
    profundidad++;
  }
  refresca(anim);
}

function atras() {
  if (profundidad > 0) history.back();
  else ir({ vista: padre() ?? 'inicio' }, { anim: false, reemplaza: true });
}

// Gesto de volver del navegador (deslizar desde el borde izquierdo en iPhone): el navegador ya anima el
// cambio con su captura de la pantalla, así que la app cambia sin su propia transición. Si no, se ve doble.
let bordeTocado = 0;
addEventListener('touchstart', (ev) => {
  if (ev.touches[0]?.clientX < 30) bordeTocado = performance.now();
}, { passive: true, capture: true });
const gestoDelNavegador = (ev) => ev.hasUAVisualTransition || performance.now() - bordeTocado < 1500;

/** Cambia de pantalla sin transiciones y las devuelve en el siguiente fotograma. */
function sinTransicion(cambio) {
  app.classList.add('quieto');
  cambio();
  void app.offsetWidth; // aplica el estado nuevo antes de volver a activar las transiciones
  requestAnimationFrame(() => app.classList.remove('quieto'));
}

addEventListener('popstate', (ev) => {
  if (app.classList.contains('hoja')) {
    // El gesto de volver con un panel abierto solo cierra el panel; con el catálogo de imágenes encima, vuelve al recordatorio.
    if (catalogo.abierto()) catalogo.vuelve();
    else cierraHoja();
    history.pushState({ ...V }, '');
    return;
  }
  profundidad = Math.max(0, profundidad - 1);
  if (ev.state) Object.assign(V, ev.state);
  const cambia = () => (refresca(false), volver.coloca());
  if (!volver.yendo() && gestoDelNavegador(ev)) sinTransicion(cambia);
  else cambia();
});

// El mismo gesto dentro de la app, en cualquier pantalla con botón de volver y sin nada delante (ui/volver.js).
const volver = enciendeVolver(app, {
  detras: () => {
    const p = padre() && $(`#v-${padre()}`);
    if (!p?.classList.contains('back') || app.classList.contains('hoja') || GU || visorAbierto()) return null;
    return $(`#v-${V.vista}`).querySelector('[data-a="atras"]') ? p : null;
  },
  vuelve: () => {
    bordeTocado = 0; // el toque no era para el navegador: el siguiente «volver» lleva su transición
    reciénDeslizado = true;
    setTimeout(() => (reciénDeslizado = false), 60);
    atras();
  },
});

// ---------- Llevar el viaje al mapa (SPEC 3.36) ----------

/** Las paradas con las que se abre el camino: las mías, las que dejó quien cerró, las de los gastos o, si no, el lugar del Triki. */
function paradasIniciales(g, modo) {
  const mias = modo === 'mio' ? A.miMapa(g) : null; // guardado solo con destinos, no trae paradas (SPEC 3.37)
  const ps = (mias?.length ? mias : null) ?? A.caminoDe(g) ?? propuesta(A.cuentas(g).vivos);
  if (ps.length) return ps.map((p) => ({ ...p }));
  const l = Array.isArray(g.destinos) ? null : A.lugarDe(g); // el «¿Dónde?» de un Triki de antes
  return l?.ciudad ? [{ pais: l.pais, ciudad: l.ciudad }] : [];
}
function pintaCamino(abrir = false) {
  const g = A.grupo(CM?.gid);
  if (!g) return;
  const html = hojaCamino(g, CM, misPaises());
  if (abrir) abreHoja(html);
  else repintaConScroll(html);
  enciendeCamino(hoja, (i, j) => {
    const [p] = CM.paradas.splice(i, 1);
    CM.paradas.splice(j, 0, p);
    haptico();
    pintaCamino();
    $(`#hoja .cm-asa[data-i="${j}"]`)?.focus({ preventScroll: true });
  });
}
/** El botón «Añadir {ciudad}» aparece en cuanto hay país y ciudad escrita, sin repintar el campo. */
function pintaBotonAnade() {
  const L = CM?.anade;
  const hay = $('#hoja [data-a="camino-anade-ok"]');
  if (!(L?.pais && L.ciudad.trim())) return hay?.remove();
  const html = `<button class="btn pri alto" data-a="camino-anade-ok">${txt('Añadir {ciudad}', { ciudad: esc(L.ciudad.trim()) })}</button>`;
  if (hay) hay.outerHTML = html;
  else $('#lg-resto')?.insertAdjacentHTML('afterend', html);
}
/** El informe de cierre (SPEC 3.14), con el camino si lo hay. Cerrar es simbólico: no cambia datos. */
async function hazInforme(g) {
  informeArchivo = null;
  CM = null;
  abreHoja(hojaInforme(g));
  const lienzo = $('#informe');
  const blob = await pintaInforme(lienzo, g, paradasInforme);
  if (blob && lienzo.isConnected) informeArchivo = new File([blob], archivoDe(g), { type: 'image/png' });
}

/** `deNovedades`: es el ejemplo que se abre desde una duda; al volver, se vuelve a ella (SPEC 3.48). */
function abreGrupo(gid, pestana = 'gastos', deNovedades = false) {
  const g = A.grupo(gid);
  if (!g) return;
  if (!g.yo) return ir({ vista: 'quien', codigo: g.codigo });
  A.apuntaRepetidos(); // los gastos fijos que han llegado se apuntan solos (grupos Casa)
  A.ponAjuste('ultimoGrupo', gid); // por defecto, los widgets enseñan el último grupo usado (SPEC 3.23)
  if (LI.filtro !== A.modoDe(g)) LI.filtro = 'todos'; // recién creado, por un enlace o un aviso: al volver a Inicio se tiene que ver (SPEC 3.45)
  ir({ vista: 'grupo', gid, pestana, deNovedades: deNovedades ? gid : null });
}

async function abreCodigo(codigo) {
  const g = A.porCodigo(codigo);
  if (g?.yo) return abreGrupo(g.id);
  if (g) return ir({ vista: 'quien', codigo });
  // Este dispositivo no conoce el grupo: se pide al servidor con el código del enlace.
  buscando = codigo;
  ir({ vista: 'quien', codigo });
  const encontrado = await A.traePorCodigo(codigo).catch(() => null);
  buscando = null;
  if (V.vista !== 'quien' || V.codigo !== codigo) return;
  if (encontrado?.yo) ir({ vista: 'grupo', gid: encontrado.id, pestana: 'gastos' }, { reemplaza: true });
  else refresca(false);
}

/** Una invitación que abre la app de iPhone, recién arrancada o ya abierta (SPEC 3.47). */
function abreInvitacion({ codigo, mapa }) {
  if (mapa) mapaTrasEntrar = codigo;
  if (V.vista === 'acceso' && C.primera) return void (C.despues = codigo); // primero la bienvenida; después sigue con ella
  if (V.vista === 'quien' && V.codigo === codigo && A.porCodigo(codigo)) return; // ya está delante
  cierraHoja();
  abreCodigo(codigo);
}

/** Quita la franja «Abrir en la app»: la app sube y la tapa. */
function quitaFranja() {
  const franja = $('#franja'), alto = franja.offsetHeight;
  document.documentElement.classList.remove('con-franja');
  if (sinMovimiento.matches || !alto) return franja.replaceChildren();
  const css = getComputedStyle(app);
  app.animate([{ transform: `translate(-50%, ${alto}px)` }, { transform: 'translate(-50%, 0)' }],
    { duration: parseFloat(css.getPropertyValue('--t-enter')), easing: css.getPropertyValue('--ease-drawer') }).finished.catch(() => {}).then(() => franja.replaceChildren());
}

// ---------- Panel inferior y aviso ----------

/**
 * @param {string} html
 * @param {boolean} [centro] tarjeta en mitad de la pantalla con el fondo difuminado, en vez de panel que sube desde abajo (SPEC 3.16)
 */
function pintaImportar(estado) {
  M = estado;
  repintaHoja(hojaImportar(M));
}
function repintaConScroll(html) {
  const sc = hoja.scrollTop;
  repintaHoja(html);
  hoja.scrollTop = sc;
}
function leeNombreImportar() {
  const n = $('#imp-nombre')?.value.trim();
  if (n && M?.borrador) M.borrador.nombre = n;
}
/** El texto de un grupo en una moneda que la app no tiene, o null si el fallo es otro. */
const sinMoneda = (e) => (e?.moneda ? txt('Ese grupo está en {moneda}, una moneda que TrikiTown todavía no tiene', { moneda: e.moneda }) : null);
/** Enseña cómo quedará el grupo traído. Si el nombre de alguien coincide con el mío, ya sé quién soy. */
function muestraBorrador(b) {
  if (!b.personas.length || !b.gastos.length) return pintaImportar({ paso: 'elige', tricount: hayTricount(), error: [txt('Ese grupo no tiene gastos que traer'), ...b.avisos].join('. ') });
  const fijos = buscaFijos(b);
  const mio = (A.ajuste('miNombre') ?? '').trim().toLowerCase();
  const yo = b.personas.find((n) => mio && n.toLowerCase() === mio) ?? null;
  pintaImportar({ paso: 'vista', borrador: b, fijos, marcados: new Set(fijos.map((_, i) => i)), tipo: fijos.length ? 'casa' : 'viaje', yo, ...destinosNuevos() }); // con fijos a la vista, propone Casa
  hoja.scrollTop = 0;
  // Los países del viaje salen de su nombre, como en «Nuevo Triki». «Finde en Lisboa» necesita además la lista de ciudades.
  const m = M, sigue = () => M === m && sigueAlNombre(m, m.borrador.nombre) && repintaPaisesImportar();
  sigue();
  cargaCiudades().then(() => document.activeElement?.id !== 'dt-q' && sigue(), () => {});
}
/** Al traer un viaje, sus países (importar.js). */
function repintaPaisesImportar() {
  const c = $('#imp-paises');
  if (c) c.outerHTML = paisesImportar(M, misPaises());
}

function abreHoja(html, centro = false) {
  if (app.classList.contains('hoja-centro') !== centro) {
    // Cambia de sitio estando cerrado: sin animación, para que no cruce la pantalla al abrirse.
    hoja.style.transition = 'none';
    app.classList.toggle('hoja-centro', centro);
    hoja.getBoundingClientRect();
    hoja.style.transition = '';
  }
  alCerrar = null;
  hoja.innerHTML = html;
  hoja.scrollTop = 0;
  app.classList.add('hoja');
  abierta = performance.now();
  $(`#v-${V.vista}`).inert = true;
  hoja.focus({ preventScroll: true });
}

function cierraHoja() {
  app.classList.remove('hoja');
  arrastre = toque = null;
  hoja.style.transform = hoja.style.transition = '';
  $(`#v-${V.vista}`).inert = false;
  if (hoja.contains(document.activeElement)) document.activeElement.blur(); // baja el teclado
  if (F && !F.id && !F.guardado) U.anota('gasto-abandona', '', U.tramoTiempo(Date.now() - F.t0));
  F = G = ED = M = CM = CI = null;
  Mv.olvidaLectura();
  catalogo.apaga();
  setTimeout(ensenaPistas, 0); // si el panel tapó la ayuda del gesto, sale al cerrarlo
  if (AV?.donde !== 'quien' && AV?.donde !== 'ajustes') AV = null;
  const f = alCerrar;
  alCerrar = null;
  f?.();
}

/** Lo que cierra la persona (fuera del panel, arrastrando o con Escape): desde el ticket por líneas se vuelve al gasto. */
const cierraPanel = () => (lineasTicket.abierto() ? acciones['tk-atras']() : cierraHoja());
/** «Repartir por líneas» solo se deja con su flecha: ni arrastrar ni tocar fuera lo cierran (SPEC 3.30, 18/12/2026). */
const panelFijo = () => lineasTicket.abierto();

/** Abre el panel o, si ya hay uno abierto, cambia su contenido. */
function muestraHoja(html) {
  if (!app.classList.contains('hoja')) return abreHoja(html);
  alCerrar = null;
  hoja.innerHTML = html;
  hoja.scrollTop = 0;
}

// Arrastrar el panel: sigue al dedo y, al soltar, se cierra si iba hacia abajo con ganas
// o ha bajado unos 80 pt (un cuarto si el panel es pequeño); si no, vuelve a su sitio (SPEC 3.16).
// Con el ratón se coge por el asa; con el dedo, desde cualquier parte si el panel está arriba del todo.
let arrastre = null;
let reciénArrastrado = 0;
let abierta = 0; // cuándo se abrió el panel
hoja.addEventListener('pointerdown', (ev) => {
  const asa = ev.target.closest('.grab');
  if (!asa || panelFijo()) return;
  asa.setPointerCapture(ev.pointerId);
  arrastre = { y: ev.clientY, dy: 0, t: ev.timeStamp, v: 0 };
  hoja.style.transition = 'none';
});
function mueveHoja(y, t) {
  const crudo = y - arrastre.y;
  const dy = crudo > 0 ? crudo : crudo / 6; // hacia arriba apenas cede
  const dt = t - arrastre.t;
  if (dt > 0) arrastre.v = (dy - arrastre.dy) / dt;
  arrastre.dy = dy;
  arrastre.t = t;
  hoja.style.transform = `translateY(${dy}px)`;
}
hoja.addEventListener('pointermove', (ev) => {
  if (arrastre && !toque) mueveHoja(ev.clientY, ev.timeStamp);
});

// Con el dedo: el gesto pasa a ser arrastre si baja más de lo que se mueve de lado y el panel
// estaba arriba del todo; si sube o va de lado, es scroll normal. El campo en el que se escribe no arrastra.
let toque = null;
hoja.addEventListener('touchstart', (ev) => {
  toque = null;
  if (ev.touches.length > 1 || arrastre || panelFijo() || ev.target.closest('.grab, .cm-asa, .ru-esc, .rueda-dias')) return; // sobre la ruleta o la rueda del día, el dedo gira: no cierra el panel
  const campo = ev.target.closest('input, textarea, select, [contenteditable]');
  if (campo && campo === document.activeElement) return; // escribiendo, el dedo mueve el cursor
  const t = ev.touches[0];
  toque = { x: t.clientX, y: t.clientY, arriba: (hoja.scrollTop <= 0 && !(ev.target.closest('.rec, .rec-cat')?.scrollTop > 0)) || !!ev.target.closest('.gasto-barra') }; // de la barra fija de arriba se puede tirar siempre
  // Si el panel se repinta con el dedo puesto, el final del toque solo le llega a lo que se tocó: sin esto se quedaba a medio bajar.
  for (const e of ['touchend', 'touchcancel']) ev.target.addEventListener(e, sueltaToque, { once: true });
}, { passive: true });
hoja.addEventListener('touchmove', (ev) => {
  if (!toque) return;
  if (ev.touches.length > 1) {
    // Un segundo dedo anula el arrastre: el panel vuelve arriba y no se cierra.
    toque = null;
    if (arrastre) {
      arrastre = null;
      hoja.style.transition = '';
      hoja.style.transform = '';
    }
    return;
  }
  const t = ev.touches[0];
  if (!arrastre) {
    const dx = t.clientX - toque.x;
    const dy = t.clientY - toque.y;
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
    if (!toque.arriba || dy <= Math.abs(dx)) return void (toque = null);
    arrastre = { y: toque.y, dy: 0, t: ev.timeStamp, v: 0 }; // desde donde se tocó: va pegado al dedo
    hoja.style.transition = 'none';
  }
  ev.preventDefault(); // el panel sigue al dedo en vez de hacer scroll
  mueveHoja(t.clientY, ev.timeStamp);
}, { passive: false });
const sueltaToque = () => {
  if (!toque) return;
  toque = null;
  if (arrastre) sueltaHoja();
};
hoja.addEventListener('touchend', sueltaToque);
hoja.addEventListener('touchcancel', sueltaToque);
function sueltaHoja() {
  if (!arrastre) return;
  const { dy, v } = arrastre;
  arrastre = null;
  if (dy > 8) reciénArrastrado = performance.now(); // el toque que arrastró no pulsa el botón de debajo
  hoja.style.transition = '';
  hoja.style.transform = '';
  if (v > 0.3 || (v >= 0 && dy > Math.min(80, hoja.offsetHeight / 4))) {
    haptico();
    cierraPanel();
  }
}
// El arrastre con el dedo lo cierran touchend y touchcancel; estos, el del ratón y el del asa.
addEventListener('pointerup', () => !toque && sueltaHoja());
addEventListener('pointercancel', () => !toque && sueltaHoja());

function repintaHoja(html) {
  const arriba = hoja.scrollTop;
  const lado = $('#hoja .carril')?.scrollLeft ?? 0; // las filas que se deslizan no vuelven al principio
  hoja.innerHTML = html;
  hoja.scrollTop = arriba;
  const carril = $('#hoja .carril');
  if (carril) carril.scrollLeft = lado;
}

const hojaAvatar = () => `<div class="grab"></div><h1>${txt('Tu avatar')}</h1>${AV.foto ? `<p class="mut">${txt('Tienes foto de perfil: es lo que se ve. Puedes cambiarla o quitarla en Ajustes.')}</p>` : ''}${selectorAvatar(AV)}`;

/** Repinta el sitio donde se está eligiendo avatar, sin perder lo escrito. */
function pintaAvatar() {
  if (AV.donde === 'grupo') {
    leeGrupoNuevo();
    repintaHoja(hojaNuevoGrupo(G, AV));
  } else if (AV.donde === 'ajustes') {
    AV.nombre = $('#aj-nombre')?.value ?? AV.nombre;
    repintaHoja(hojaPerfil(AV));
    refresca(false);
  } else if (AV.donde === 'quien') {
    AV.nombre = $('#q-nombre')?.value ?? AV.nombre;
    refresca(false);
  } else repintaHoja(hojaAvatar());
}

let relojAviso;
let fotoDeshacer = null;
/** El mensaje de recordatorio con la frase elegida. */
function textoRecordatorio(g, p, nivel, dias) {
  return recordatorio({ deudor: A.miembro(g, p.de).nombre, cobra: A.miembro(g, g.yo).nombre, importe: p.importe, grupo: g.nombre, enlace: enlaceDe(g), dias }, ultimaFrase, nivel);
}

/** Los recordatorios enviados de una deuda. Si esa persona ya pagó después del último, la de ahora es otra: el alquiler de este mes, no el del pasado. */
function recordadoDe(g, clave) {
  const [de, a] = clave.split(':')[0].split('>');
  const pagada = Math.max(0, ...g.gastos.filter((x) => x.saldada && !x.eliminado && x.pagador === de && x.participantes[0] === a).map((x) => Date.parse(x.creado) || 0));
  return historialDe(A.ajuste('recordados')?.[`${g.id}|${clave}`], pagada);
}

/** ¿Sigue pendiente lo que se iba a recordar? Con el panel abierto puede haber llegado el pago. */
function sigueDebiendo() {
  if (A.cuentas(A.grupo(REC.gid)).pagos.some((x) => x.clave === REC.clave && !x.hecho)) return true;
  REC = null;
  cierraHoja();
  refresca(false);
  aviso(txt('Las cuentas acaban de cambiar. Míralo otra vez.'));
  return false;
}

/** Apunta que se ha enviado el recordatorio abierto: sube el tono del siguiente y lo cuenta en las estadísticas. */
function recordado(como) {
  const ahora = Date.now();
  const clave = `${REC.gid}|${REC.clave}`;
  const todos = { ...(A.ajuste('recordados') ?? {}) };
  for (const [k, h] of Object.entries(todos)) if (ahora - h.ultimo > OLVIDO) delete todos[k];
  todos[clave] = anotaEnvio(recordadoDe(A.grupo(REC.gid), REC.clave), ahora);
  A.ponAjuste('recordados', todos);
  U.anota('recuerda', NIVELES[REC.nivel], como);
  REC = null;
}

/** Descarga un fichero generado en el dispositivo (la imagen del informe). */
function guardaImagen(f) {
  const url = URL.createObjectURL(f);
  const a = Object.assign(document.createElement('a'), { href: url, download: f.name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

/** Aviso con «Verlo»: lleva al mapa de Inicio volando al viaje `gid` (SPEC 3.36). */
function avisoVer(texto, gid) {
  aviso(texto);
  avisoEl.innerHTML = `<span>${esc(texto)}</span><button data-a="ver-mapa" data-v="${esc(gid)}">${txt('Verlo')}</button>`;
  clearTimeout(relojAviso);
  relojAviso = setTimeout(quitaAviso, AVISO_CON_DESHACER);
}
/** Quita el aviso. Su botón deja de poder usarse a la vez que deja de verse, también con el teclado y con VoiceOver (SPEC 3.7). */
function quitaAviso() {
  clearTimeout(relojAviso);
  fotoDeshacer = null;
  avisoEl.classList.remove('ver');
  const boton = avisoEl.querySelector('button');
  if (boton) boton.disabled = true;
}
/**
 * Aviso inferior. Con `foto` (el estado anterior, o una función que lo recupera) ofrece "Deshacer" durante 4,5 s.
 * `largo`: un texto que no cabe en una línea; ocupa dos y dura lo mismo que uno con "Deshacer". Si no cabe, lo es aunque no se pida.
 */
function aviso(texto, foto = null, { largo = false } = {}) {
  fotoDeshacer = foto;
  avisoEl.classList.toggle('largo', largo);
  avisoEl.innerHTML = `<span>${esc(texto)}</span>${foto ? `<button data-a="deshacer">${txt('Deshacer')}</button>` : ''}`;
  const linea = avisoEl.firstElementChild;
  if (!foto && !largo && linea.scrollWidth > linea.clientWidth) avisoEl.classList.toggle('largo', (largo = true));
  avisoEl.classList.add('ver');
  clearTimeout(relojAviso);
  relojAviso = setTimeout(quitaAviso, foto || largo ? AVISO_CON_DESHACER : AVISO_CORTO);
  if (foto) Mv.anillo(avisoEl, AVISO_CON_DESHACER);
}
// Si el móvil no deja guardar, se dice (SPEC 6). Un instante después, para salir en lugar del «Gasto guardado» de esa misma acción.
A.alGuardar((bien) => setTimeout(() => (bien ? aviso(txt('Ya está guardado')) : aviso(txt('No se ha guardado en el móvil. No cierres la app hasta que se suba'), null, { largo: true }))));

// ---------- Avisos al móvil (SPEC 3.12) ----------

// El panel espera a que se vaya el aviso de "Grupo creado" o "Ya estás dentro": encima del cristal se transparenta.
const ESPERA_OFRECER_AVISOS = AVISO_CORTO + 400;

/** Tras crear o unirse a un grupo, una sola vez: panel propio antes de la ventana del sistema. */
function ofreceAvisos() {
  if (!Av.hay || Av.permiso() !== 'default' || A.ajuste('avisosPreguntado') || A.ajuste('avisos')) return;
  setTimeout(() => {
    if (app.classList.contains('hoja') || GU) return;
    abreHoja(hojaAvisos());
  }, ESPERA_OFRECER_AVISOS);
}

// Primera vez que se llega a Inicio en la app de iPhone o en la web instalada (SPEC 3.20): el mismo panel, sin esperar a un grupo.
const ESPERA_PRIMER_AVISO = 600;
function ofreceAvisosAlAbrir() {
  if (!(esApp || instalada()) || !Av.hay || Av.permiso() !== 'default' || A.ajuste('avisosPreguntado') || A.ajuste('avisos')) return;
  setTimeout(() => {
    if (V.vista !== 'inicio' || app.classList.contains('hoja') || GU || A.ajuste('avisosPreguntado')) return;
    abreHoja(hojaAvisos());
  }, ESPERA_PRIMER_AVISO);
}

// ---------- La ciudad de cada gasto (SPEC 3.35) ----------

/**
 * Tras guardar un gasto de hoy en un viaje: si hay permiso, se mira dónde está el móvil y se apunta la ciudad, sin avisar ni repintar.
 * La primera vez, cuando se va el «Gasto guardado», sale la pantalla que lo explica y, al cerrarla, la ventana del sistema.
 */
async function buscaCiudad(gid, id) {
  const g = A.grupo(gid);
  if (!Ub.hay || !g || !A.esViaje(g) || A.esEjemplo(g) || !A.destinosDe(g).length || A.ajuste('ubicacion') === false) return;
  const que = Ub.queToca({ permiso: await Ub.mira(), activa: A.ajuste('ubicacion'), dijo: A.ajuste('ubicacionDijo'), dia: A.ajuste('ubicacionDia'), hoy: hoy() });
  if (que === 'mira') return apuntaCiudad(gid, id);
  if (que === 'pregunta') return preguntaUbicacion(gid, id);
  if (que !== 'explica') return;
  setTimeout(() => {
    const x = A.grupo(gid)?.gastos.find((y) => y.id === id);
    if (A.ajuste('ubicacionDia')) return; // con dos gastos seguidos, ya se explicó con el primero
    if (!x || x.eliminado || V.vista !== 'grupo' || V.gid !== gid || app.classList.contains('hoja') || GU || visorAbierto()) return; // otra vez será: con el siguiente gasto
    abreHoja(hojaUbicacion());
    alCerrar = () => preguntaUbicacion(gid, id);
  }, AVISO_CON_DESHACER + 300);
}
/** La ventana del sistema. `gid` e `id`: el gasto recién guardado, para apuntarle la ciudad si dice que sí. */
async function preguntaUbicacion(gid = null, id = null) {
  const r = await Ub.pregunta();
  A.ponAjuste('ubicacionDia', hoy());
  A.ponAjuste('ubicacionDijo', r === 'granted' ? 'si' : 'no');
  if (r === 'granted' && id) await apuntaCiudad(gid, id);
  return r;
}
async function apuntaCiudad(gid, id) {
  const [pos, ciudades] = await Promise.all([Ub.posicion(), cargaCiudades().catch(() => null)]);
  const g = A.grupo(gid);
  if (!pos || !ciudades || !g) return; // no se ha podido mirar: contará la ciudad de los demás gastos de ese día
  if (A.ponCiudadGasto(gid, id, ciudadCerca(pos, ciudades, A.destinosDe(g)), 'movil')) repintaCiudad(gid, id);
}
/** La ciudad ha cambiado: solo se repinta donde se ve. */
function repintaCiudad(gid, id) {
  if (V.gid !== gid || V.vista !== 'grupo') return;
  const g = grupoActual(), fila = $('#hoja .fila-ciudad');
  if (app.classList.contains('hoja') && fila?.dataset.v === id) fila.outerHTML = filaCiudad(g, A.cuentas(g), g.gastos.find((x) => x.id === id));
  if (V.pestana === 'graficas') refresca(false);
}
/** El panel para cambiar la ciudad de un gasto. */
function panelCiudad() {
  const g = grupoActual();
  return hojaCiudad(g, A.cuentas(g), g.gastos.find((x) => x.id === CI.id), CI);
}
/** Pone o quita la ciudad a mano y vuelve al detalle. */
function cambiaCiudad(lugar) {
  const { id } = CI;
  CI = null;
  A.ponCiudadGasto(V.gid, id, lugar, 'mano');
  haptico();
  acciones.detalle(id);
  repintaCiudad(V.gid, id);
}

/** Mueve el relleno de un selector de Ajustes a la opción tocada, sin repintar: así se ve deslizarse. */
function mueveSelector(accion, v) {
  const b = $(`.seg [data-a="${accion}"][data-v="${v}"]`);
  if (!b) return;
  const botones = [...b.parentNode.querySelectorAll('button')];
  for (const x of botones) {
    x.classList.toggle('on', x === b);
    x.setAttribute('aria-pressed', String(x === b));
  }
  b.parentNode.dataset.i = String(botones.indexOf(b));
}
function repintaRatos() {
  const c = $('#v-grupo .meses-cuerpo');
  if (!c) return;
  c.outerHTML = cuerpoRatos(A.cuentas(grupoActual()).vivos);
  $('#v-grupo .meses-cuerpo').classList.add('entra');
}
// Lo que tarda el relleno en llegar (--t-tab): la pantalla se repinta después.
const T_SELECTOR = parseFloat(css.getPropertyValue('--t-tab')) || 220;

let vaAAjustes = false; // se ha ido a los ajustes del iPhone a permitir los avisos
async function activaAvisos() {
  const r = await Av.activa(A.ajuste('formatoAvisos') ?? 'completa');
  A.ponAjuste('avisos', r === 'granted');
  if (r === 'granted') {
    aviso(txt('Avisos activados'));
    U.anota('avisos-activa');
  }
  else if (r === 'denied') aviso(txt('Avisos bloqueados en el móvil'));
  else if (r === 'error') aviso(txt('No se han activado. Prueba otra vez'));
}

/** Abre el grupo de un aviso tocado. */
function abreAviso(gid) {
  if (!A.grupo(gid)) return;
  cierraHoja();
  abreGrupo(gid);
}

// ---------- Formularios ----------

/** Repinta solo la fila «Se repite» de Nuevo gasto, sin perder lo escrito. */
function pintaRepite() {
  const el = $('#f-repite');
  if (el && F) el.outerHTML = bloqueRepite(F.rep ?? null);
}

/** Lo escrito en el panel de un fijo. */
function leeFijo() {
  const i = $('#fj-importe');
  if (R && i) R.importe = i.value;
}

/**
 * Un desplegable de cada cuánto o qué día ha cambiado (`p`: f-rep en Nuevo gasto, fj en el panel de un fijo).
 * Al cambiar de unidad, el número no pasa del máximo y el día pasa a ser del mes, de la semana o ninguno.
 */
function cambiaCada(r, p, el) {
  const n = Number(el.value);
  if (el.id === `${p}-cada`) r.cada = n;
  else if (el.id === `${p}-dia`) r.dia = n;
  else if (el.id === `${p}-imp`) r.variable = el.value === 'variable';
  else if (el.id === `${p}-paga`) r.pagador = el.value;
  else if (el.id === `${p}-unidad` && el.value in MAXIMOS) {
    r.unidad = el.value;
    r.cada = Math.min(r.cada, MAXIMOS[r.unidad]);
    r.dia = diaPara(r.unidad, hoy());
  }
}

function leeGasto() {
  const c = $('#f-concepto');
  if (F && c) F.concepto = c.value;
}

/** Cambia solo el botón de la foto del ticket, sin repintar el panel (no se pierde lo que se está escribiendo). */
function repintaFoto() {
  const el = $('#f-ticket');
  if (el && F) el.outerHTML = botonFoto(F);
}

/**
 * La foto elegida (SPEC 3.3): se reduce y empieza a subirse ya; el gasto se puede seguir rellenando.
 * Si falla, se avisa y el gasto se guarda sin ella.
 */
function eligeTicket(archivo) {
  const f = F;
  const g = grupoActual();
  if (!f || !g) return;
  Object.assign(f, { subiendo: true, ticket: null, ticketUrl: null });
  // Todo el trabajo (reducir y subir) es una promesa: Guardar la espera entera.
  const trabajo = (async () => {
    let r;
    try {
      r = await T.prepara(g, archivo);
    } catch (e) {
      throw Object.assign(e ?? new Error('foto'), { alLeer: true });
    }
    if (f.subida !== trabajo || F !== f) return; // se quitó la foto o se cerró el panel sin guardar
    Object.assign(f, { ticket: r.ticket, ticketUrl: r.url });
    repintaFoto();
    Mv.preparaLectura();
    await r.subida;
  })();
  f.subida = trabajo;
  repintaFoto();
  lineasTicket.lee(archivo);
  trabajo.then(
    () => {
      if (f.subida !== trabajo) return;
      Object.assign(f, { subida: null, subiendo: false });
      if (F === f) repintaFoto();
    },
    (e) => {
      if (f.subida !== trabajo) return;
      Object.assign(f, { subida: null, subiendo: false, ticket: null, ticketUrl: null });
      if (F !== f) return;
      repintaFoto();
      aviso(e?.alLeer ? txt('No se ha podido leer la foto') : txt('No se ha podido subir la foto. Prueba otra vez'));
    },
  );
}

/** La miniatura del ticket en el detalle del gasto, cuando llega; si la foto ya no está, se dice (SPEC 3.4). */
function pintaMiniatura(x) {
  T.urlDe(x.ticket).then(
    (u) => {
      const b = $('#hoja .ticket-mini');
      if (b) b.innerHTML = `<img src="${esc(u)}" alt="">`;
    },
    () => {
      const b = $('#hoja .ticket-mini');
      if (b) b.outerHTML = `<p class="mut peq centro">${txt('La foto del ticket no se puede ver ahora.')}</p>`;
    },
  );
}

function leeGrupoNuevo() {
  if (!G) return;
  G.nombre = $('#ng-nombre')?.value ?? G.nombre;
  G.yo = $('#ng-yo')?.value ?? G.yo;
}

// Destinos del viaje (SPEC 3.37): el mismo buscador al crear un grupo (G) y al cambiarlo (ED).
const destinosNuevos = (destinos = []) => ({ destinos: [...destinos], delNombre: false, aMano: false, donde: false, qPais: '' });
/** El selector de país y ciudad abierto: el de añadir una parada al camino. */
const elLugar = () => CM?.anade ?? CI;
let indiceNombres = null;
/** Los países que dice el nombre de un viaje. El índice se rehace cuando llegan las ciudades. */
function destinosDelTitulo(nombre) {
  if (!indiceNombres || indiceNombres.ciudades !== hayCiudades()) indiceNombres = { ciudades: hayCiudades(), mapa: indiceDestinos(lugaresDelMundo()) };
  return destinosDelNombre(nombre, indiceNombres.mapa);
}
/** En un viaje nuevo, los destinos siguen al nombre hasta que se toca uno a mano. Devuelve si han cambiado. */
function sigueAlNombre(L = G, nombre = L.nombre) {
  if (L.tipo !== 'viaje' || L.aMano) return false;
  const ds = destinosDelTitulo(nombre);
  if (ds.join() === L.destinos.join()) return false;
  Object.assign(L, { destinos: ds, delNombre: ds.length > 0 });
  return true;
}
function repintaLugar() {
  if (CM) return pintaCamino();
  if (CI) return repintaHoja(panelCiudad());
  if (G) {
    leeGrupoNuevo();
    repintaHoja(hojaNuevoGrupo(G, AV));
    if (G.donde || G.monAbierta) $('#hoja .ng-extra').scrollIntoView({ block: 'start' }); // con el teclado abierto, que se vea la lista
  } else if (ED) repintaEdicion();
  else if (M) repintaPaisesImportar();
}

/** «Editar Triki» (SPEC 3.19), con lo que lleva escrito. */
function repintaEdicion() {
  ED.nombre = $('#eg-nombre')?.value ?? ED.nombre;
  repintaHoja(hojaEditarGrupo(ED, A.grupos().indexOf(grupoActual())));
}

/** El panel que tiene abierto «Añadir persona»: «Nuevo grupo» o «Editar Triki». */
function repintaPersonas() {
  if (!G) return repintaEdicion();
  leeGrupoNuevo();
  repintaHoja(hojaNuevoGrupo(G, AV));
}

/** Falta un dato en «Nuevo grupo»: el aviso sale junto al campo y el cursor se pone en él. */
function faltaEnGrupo(falta, campo) {
  G.falta = falta;
  repintaHoja(hojaNuevoGrupo(G, AV));
  $(campo).focus();
}

function anadePersona() {
  leeGrupoNuevo();
  const L = G ?? ED;
  const nombre = $('#ng-persona')?.value.trim(); // sin el hueco abierto no hay nadie que añadir
  if (!nombre) return false;
  if ([...(L.estan ?? [L.yo.trim()]), ...L.otros].some((n) => n.toLowerCase() === nombre.toLowerCase())) {
    aviso(txt('Esa persona ya está en la lista'));
    return false;
  }
  L.otros.push(nombre);
  L.anade = false;
  return true;
}

/** «Añadir persona» vuelve a ser un botón: el hueco para escribir solo se abre al tocarlo. */
function cierraHueco() {
  (G ?? ED).anade = false;
  repintaPersonas();
}

/** Al escribir en el campo que faltaba, se va su aviso. */
function quitaFalta(campo) {
  if (!G.falta) return;
  G.falta = '';
  campo.classList.remove('falta');
  $('#hoja .ng-error')?.remove();
}

/** Dice por qué lo escrito no vale como importe: se ha pegado algo que no se entiende o se ha tecleado una cuenta. */
function avisaImporteRaro(texto, pegado) {
  const raro = pegado ? !seEntiende(texto) : esCuenta(texto);
  if (raro) aviso(pegado ? txt('No se entiende el importe') : txt('Solo la cifra, sin cuentas'));
  return raro;
}

const avisaMaximo = (moneda) => aviso(txt('El importe máximo es {importe}', { importe: formato(importeMaximo(moneda), moneda) }));

/** Mientras se escribe el importe: el número grande, lo que toca a cada uno y, con importes a mano, lo que queda. */
function escribeImporte(campo, pegado = false) {
  // Lo pegado que no se entiende no cambia nada: juntar sus cifras daría otro importe (SPEC 3.3).
  if (avisaImporteRaro(campo.value, pegado) && pegado) return void (campo.value = F.importe ?? '');
  const cifras = cifrasImporte(monedaPanel(F));
  const limpio = limpiaImporte(campo.value, pegado, undefined, cifras);
  if (limpio === null || (!pegado && noCabe(campo.value, cifras))) avisaMaximo(monedaPanel(F));
  const s = limpio ?? '';
  if (campo.value !== s) campo.value = s;
  F.importe = s;
  const cifra = $('#f-importe');
  cifra.innerHTML = importeHtml(s, F.moneda ?? monedaActiva());
  cifra.dataset.largo = String(largoImporte(s));
  cifra.style.setProperty('--mide', mideImporte(s, F.moneda ?? monedaActiva()).toFixed(2));
  pintaTrasImporte();
}

/** Lo que decide las cuentas de un gasto en el panel, para saber si se ha tocado al editarlo. */
const cuentasDe = (F) => JSON.stringify([F.importe, F.moneda, F.cambio, F.aMano, F.participantes.map((p) => [p, F.fijos[p] ?? '']).sort()]);

/** Tras cambiar el importe o el cambio: lo que toca a cada uno, lo que queda con importes a mano y la línea del cambio. */
function pintaTrasImporte() {
  if (F.aMano) pintaCuadre();
  else $('#f-reparto').textContent = repartoTexto(F);
  pintaPartes();
  const l = $('#f-cambio');
  if (l && l.tagName === 'BUTTON') l.outerHTML = lineaCambio(F);
  const da = $('#f-cambio-da');
  if (da) da.textContent = daCambio(F);
  lineasTicket.pintaFila();
}

/** Elige la moneda del gasto (SPEC 3.26) y trae el cambio del BCE del día. */
function eligeMoneda(m) {
  leeGasto();
  const g = grupoActual();
  const delGrupo = A.monedaDe(g);
  F.monedas = false;
  F.buscaMon = false;
  F.menuMon = false;
  F.qMon = '';
  F.editaCambio = false;
  // Lo escrito puede no caber en la moneda nueva (25.000.000 de rupias, en euros): se vacía, como al pegarlo (SPEC 3.3).
  if (noCabe(F.importe, cifrasImporte(m))) {
    F.importe = '';
    avisaMaximo(m);
  }
  if (m === delGrupo) {
    Object.assign(F, { moneda: null, cambio: 0, fechaCambio: null, trayendo: false });
    lineasTicket.cambiaMoneda();
    repintaHoja(hojaGasto(g, F));
    return;
  }
  Object.assign(F, { moneda: m, cambio: 0, fechaCambio: null, trayendo: true });
  lineasTicket.cambiaMoneda();
  repintaHoja(hojaGasto(g, F));
  const f = F;
  cambios().then((c) => {
    if (F !== f || f.moneda !== m) return;
    f.trayendo = false;
    const x = c ? cambioEntre(m, delGrupo, c.tabla) : 0;
    if (x > 0) Object.assign(f, { cambio: x, fechaCambio: c.fecha });
    if (lineasTicket.abierto()) return; // el formulario se pinta al volver
    repintaHoja(hojaGasto(grupoActual(), f));
    if (!(f.cambio > 0)) $('#f-cambio-in')?.focus();
  });
}

/** Las monedas usadas hace poco en un grupo, en este dispositivo: la primera es con la que se abre el gasto (SPEC 3.26). */
const usadasEn = (gid) => (A.ajuste('monedasUsadas') ?? {})[gid] ?? [];
function anotaUsada(gid, m) {
  const u = A.ajuste('monedasUsadas') ?? {};
  A.ponAjuste('monedasUsadas', { ...u, [gid]: [m, ...(u[gid] ?? []).filter((x) => x !== m)].slice(0, 6) });
}

/** Abre o cierra el menú corto de monedas sin repintar el panel. */
function pintaMenuMoneda() {
  $('#f-menu-mon')?.remove();
  const b = $('#hoja .chip-mon');
  if (!b || !F) return;
  b.setAttribute('aria-expanded', String(!!F.menuMon));
  if (F.menuMon) b.parentNode.insertAdjacentHTML('afterend', menuMoneda(grupoActual(), F, usadasEn(V.gid)));
}

/** El toque que cierra la rueda del día no pulsa lo que hay debajo: quitaba a alguien del reparto sin querer. Guardar sí se pulsa. */
function comeToque() {
  const para = (ev) => { ev.stopPropagation(); ev.preventDefault(); };
  const quita = () => document.removeEventListener('click', para, true);
  document.addEventListener('click', para, { capture: true, once: true });
  addEventListener('pointerup', () => setTimeout(quita, 350), { once: true });
  addEventListener('pointercancel', quita, { once: true });
  addEventListener('pointerdown', quita, { capture: true, once: true }); // si el dedo se levantó fuera de la pantalla, el toque siguiente vale
}
/** Abre o cierra la rueda del día (SPEC 3.3) sin repintar el panel. */
function pintaMenuFecha() {
  $('#f-menu-fecha')?.remove();
  const b = $('#f-fecha');
  if (!b || !F) return;
  b.setAttribute('aria-expanded', String(!!F.menuFecha));
  if (!F.menuFecha) return;
  b.parentNode.insertAdjacentHTML('afterend', menuFecha(grupoActual(), F));
  const f = F;
  giraRueda($('#f-dias'), {
    pasa: (fila) => { if (F === f) { eligeDia(grupoActual(), F, fila); if (navigator.vibrate || globalThis.webkit?.messageHandlers?.vibra) haptico(); } },
    para: () => F === f && pintaFecha(),
  });
}
/** El botón del día, sin repintar el panel. Con la rueda en marcha se espera a que pare: si no, el botón baila. */
function pintaFecha() {
  const b = $('#f-fecha');
  if (b) b.outerHTML = chipFecha(F);
}

/** Con un gasto abierto en otra moneda, trae el cambio de hoy y cambia solo su línea. */
function refrescaCambio(f) {
  const m = f.moneda;
  cambios().then((c) => {
    if (F !== f || f.moneda !== m || f.fechaCambio === 'mano' || f.editaCambio) return;
    const x = c ? cambioEntre(m, A.monedaDe(grupoActual()), c.tabla) : 0;
    f.trayendo = false;
    if (x > 0) Object.assign(f, { cambio: x, fechaCambio: c.fecha });
    const l = $('#f-cambio');
    if (l) l.outerHTML = lineaCambio(f);
  });
}

/** Lo que toca a cada uno en la lista del reparto, sin repintar el panel. */
function pintaPartes() {
  const parte = partesTexto(grupoActual(), F);
  for (const e of document.querySelectorAll('[data-parte]')) e.textContent = parte(e.dataset.parte);
}

/** Mientras se escriben importes a mano: el gris de cada casilla, la línea de lo que queda y el resumen, sin repintar el panel. */
function pintaCuadre() {
  const g = grupoActual();
  const auto = autoDe(g, F);
  for (const i of document.querySelectorAll('[data-fijo]')) i.placeholder = auto(i.dataset.fijo);
  const c = textoCuadre(g, F);
  const linea = $('#f-cuadre');
  linea.textContent = c.texto;
  linea.classList.toggle('neg', c.mal);
  linea.classList.toggle('mut', !c.mal);
  $('#f-reparto').textContent = repartoTexto(F);
}


/**
 * Lanza una petición de cuenta (entrar, crear, cambiar contraseña…) sin dejar que se repita mientras dura.
 * `hacer` devuelve `{ error }` con el texto para la persona o el resultado; con éxito se llama a `despues`.
 */
async function conCuenta(hacer, despues = () => {}) {
  if (ocupado) return;
  if (!N.activa) return aviso(txt('No hay conexión con el servidor de cuentas'));
  ocupado = true;
  try {
    const r = (await hacer()) ?? {};
    if (!r.error) despues(r);
    else if (!Mv.cuentaFalla(r.error, !!r.clave)) aviso(r.error);
  } catch {
    if (!Mv.cuentaFalla(txt('No se ha podido. Prueba otra vez'), false)) aviso(txt('No se ha podido. Prueba otra vez'));
  } finally {
    ocupado = false;
    Mv.cuentaAcaba();
  }
}

/** En la app de iPhone: la app consigue el comprobante de Apple o Google y aquí se entrega al servidor. Cancelar no avisa. */
function entraNativo(proveedor) {
  return conCuenta(async () => {
    const c = await pideAccesoNativo(proveedor);
    if ('cancelado' in c) return { cancelado: true };
    return 'error' in c ? c : N.entraNativo(proveedor, c);
  }, (r) => r.cancelado || U.anota('cuenta', '', proveedor));
}

/** Tras la bienvenida (con cuenta o como invitado): a Inicio y, si se llegó por un enlace, a ese grupo. */
function sigueTrasAcceso() {
  const codigo = C.despues;
  ponEjemplos(codigo);
  C = { modo: 'entrar', correo: '', primera: false, despues: null };
  ir({ vista: 'inicio', desdeAcceso: null }, { reemplaza: true });
  if (codigo) abreCodigo(codigo);
  else ofreceAvisosAlAbrir();
}

/**
 * Los tres ejemplos de quien entra por primera vez (SPEC 3.41). Como invitado, en el momento. Con cuenta hay que saber
 * antes si ya trae Trikis; si no se puede (sin conexión), se queda pendiente para la próxima vez que se abra.
 * @param {string|null} [enlace] código del enlace con el que llega
 */
async function ponEjemplos(enlace = null) {
  if (A.ajuste('ejemplos') !== 'pendiente') return;
  const conSesion = N.usuario() && !N.usuario().anonimo;
  if (conSesion) {
    await A.sincroniza();
    if (A.nube().fallo || A.ajuste('ejemplos') !== 'pendiente') return;
  }
  A.estrenaEjemplos(enlace);
  if (conSesion && !app.classList.contains('hoja')) refresca(false);
}

/**
 * Elimina el grupo abierto o sale de él (SPEC 3.19) y vuelve a Inicio. Va al servidor, así que el botón espera
 * y no se puede repetir. No ofrece Deshacer.
 */
async function fueraGrupo(hacer, esperando, hecho, v) {
  if (ocupado) return;
  ocupado = true;
  const boton = hoja.querySelector(`.btn[data-v="${v}"]`) ?? hoja.querySelector('.btn.peligro');
  const texto = boton?.textContent;
  if (boton) [boton.disabled, boton.textContent] = [true, esperando];
  try {
    // «lista»: se quita solo de la lista y el viaje queda en mi mapa (SPEC 3.22).
    const r = await hacer(FG ?? V.gid, { recuerdo: v === 'lista' });
    if (r.error) return aviso(r.error);
    cierraHoja();
    if (FG) refresca(false);
    else atras();
    aviso(hecho);
  } catch {
    if (boton?.isConnected) [boton.disabled, boton.textContent] = [false, texto];
    aviso(navigator.onLine === false ? txt('Sin conexión. Prueba cuando vuelva') : txt('No se ha podido. Prueba otra vez'));
  } finally {
    ocupado = false;
  }
}

/** Hace un cambio en los datos, repinta y ofrece deshacerlo. */
function cambia(texto, hacer, { cerrar = true, anim = false } = {}) {
  const foto = A.instantanea();
  hacer();
  if (cerrar) cierraHoja();
  refresca(anim);
  aviso(texto, foto);
}

// ---------- Acciones ----------

const acciones = {
  // Inicio
  abrir: (v) => abreGrupo(v),
  /** Desde Ajustes o con Inicio vacío: los tres ejemplos, archivados, y a la vista (SPEC 3.41). */
  demo: () => {
    const foto = A.instantanea();
    A.cargaEjemplos();
    vistaInicio = 'lista';
    Object.assign(LI, { filtro: 'todos', archivados: true }); // están archivados: que se vean
    if (V.vista === 'inicio') refresca(true);
    else ir({ vista: 'inicio', gid: null, desde: null, desdeAcceso: null });
    $('#v-inicio [data-v="demo-india"]')?.scrollIntoView({ block: 'center' });
    aviso(txt('En Archivados'), foto);
  },
  // El + de Inicio (SPEC 3.1): abre o cierra el menú con «Nuevo Triki» y «Unirme con enlace».
  mas: () => pintaMenuMas(!document.querySelector('#menu-mas')),
  'nuevo-grupo': () => {
    pintaMenuMas(false);
    G = { paso: 1, tipo: 'viaje', nombre: '', yo: A.ajuste('miNombre') ?? '', otros: [], icono: null, iconoAbierto: false, ...destinosNuevos(), moneda: miMoneda() };
    // «Finde en Lisboa» necesita la lista de ciudades. Si llega mientras se escribe en el buscador de países, no se repinta: se perdería el cursor.
    cargaCiudades().then(() => G?.paso === 1 && document.activeElement?.id !== 'dt-q' && sigueAlNombre() && $('#ng-extra') && ($('#ng-extra').outerHTML = chipsDestinosMoneda(G, misPaises())), () => {});
    AV = avatarNuevo('grupo', A.miAvatar());
    abreHoja(hojaNuevoGrupo(G, AV), true);
  },
  // Modo del Triki (paso 1, SPEC 3.37): Viaje, Plan o Casa. El relleno del selector se desliza; debajo solo cambia lo que depende del modo.
  'ng-tipo': (v) => {
    leeGrupoNuevo();
    G.tipo = v === 'plan' || v === 'casa' ? v : 'viaje';
    G.donde = false; // solo el viaje tiene destinos, y al volver a él el buscador sale recogido
    if (G.falta === 'destinos') G.falta = '';
    sigueAlNombre();
    mueveSelector('ng-tipo', G.tipo);
    $('#modo-frase').textContent = fraseModo(G.tipo);
    $('#ng-extra').outerHTML = chipsDestinosMoneda(G, misPaises());
    $('#ng-cara').innerHTML = caraGrupo(G);
  },
  'ng-siguiente': () => {
    leeGrupoNuevo();
    if (!G.nombre.trim()) return faltaEnGrupo('nombre', '#ng-nombre');
    // Un viaje va a algún sitio (SPEC 3.37): sin destino se abren los países, sin el teclado, que los taparía.
    if (G.tipo === 'viaje' && !G.destinos.length) {
      Object.assign(G, { falta: 'destinos', donde: true, qPais: '', iconoAbierto: false, monAbierta: false });
      return repintaLugar();
    }
    Object.assign(G, { paso: 2, falta: '', iconoAbierto: false, donde: false, monAbierta: false });
    repintaHoja(hojaNuevoGrupo(G, AV));
    hoja.scrollTop = 0;
  },
  'ng-atras': () => {
    leeGrupoNuevo();
    Object.assign(G, { paso: 1, falta: '', anade: false });
    AV.abierto = false;
    repintaHoja(hojaNuevoGrupo(G, AV));
    hoja.scrollTop = 0;
  },
  'anadir-persona': () => {
    // Con el hueco vacío, la tecla de aceptar lo cierra: nadie se queda atascado con el teclado abierto.
    if ($('#ng-persona').value.trim() && !anadePersona()) return;
    cierraHueco();
  },
  'otra-persona': () => {
    (G ?? ED).anade = true;
    repintaPersonas();
    $('#ng-persona').focus();
  },
  'cerrar-persona': () => cierraHueco(),
  'ng-icono-abrir': () => {
    leeGrupoNuevo();
    G.iconoAbierto = !G.iconoAbierto;
    repintaHoja(hojaNuevoGrupo(G, AV));
  },
  'ng-icono-cat': (v) => {
    leeGrupoNuevo();
    G.iconoCat = v;
    repintaHoja(hojaNuevoGrupo(G, AV));
  },
  'ng-icono': (v) => {
    leeGrupoNuevo();
    G.icono = v || null;
    G.iconoAbierto = false;
    repintaHoja(hojaNuevoGrupo(G, AV));
  },
  // Destinos del viaje (SPEC 3.37), al crearlo o al cambiarlo: se marcan los países que hagan falta.
  'destinos-abrir': () => {
    const L = G ?? ED ?? M;
    if (!L) return;
    Object.assign(L, { donde: !L.donde, qPais: '' });
    if (G) G.monAbierta = false; // de uno en uno
    repintaLugar(); // sin llevar el cursor al buscador: primero se ven los países, que el teclado taparía (SPEC 3.37)
  },
  destino: (v) => {
    const L = G ?? ED ?? M;
    if (!L) return;
    // Tocar uno a mano: el nombre deja de mandar. Tras elegir uno buscado, vuelve la lista corta con él delante;
    // sin búsqueda, la lista se queda donde estaba (no salta arriba al marcar un país del final).
    const y = L.qPais ? 0 : $('#dt-paises')?.scrollTop ?? 0;
    Object.assign(L, { destinos: L.destinos.includes(v) ? L.destinos.filter((d) => d !== v) : destinosLimpios([...L.destinos, v]), delNombre: false, aMano: true, qPais: '' });
    if (L.falta === 'destinos') L.falta = '';
    repintaLugar();
    if (y && $('#dt-paises')) $('#dt-paises').scrollTop = y;
  },
  // País y ciudad de una parada que se añade al camino (SPEC 3.36)
  'lugar-pais': (v) => {
    const L = elLugar();
    if (!L) return;
    Object.assign(L, { pais: v, ciudad: '', qPais: '' });
    repintaLugar();
  },
  'lugar-ciudad': (v) => {
    const L = elLugar();
    if (!L) return;
    L.ciudad = v;
    if (CM && L === CM.anade) return acciones['camino-anade-ok'](); // en el camino, tocar una ciudad la añade
    if (L === CI) return acciones['ciudad-ok'](); // y en un gasto, la pone
    repintaLugar();
  },
  // Moneda del grupo (SPEC 3.25), al crearlo o, sin gastos, al cambiarlo.
  'moneda-abrir': () => {
    const L = G ?? ED;
    if (!L) return;
    L.monAbierta = !L.monAbierta;
    L.qMonG = '';
    if (G) G.donde = false;
    repintaLugar();
    if (L.monAbierta) $('#gm-q')?.focus({ preventScroll: true });
  },
  'moneda-es': (v) => {
    const L = G ?? ED;
    if (!L) return;
    Object.assign(L, { moneda: v, monElegida: true, monAbierta: false, qMonG: '' });
    repintaLugar();
  },
  // La lista de Inicio (SPEC 3.45): el filtro por tipo y la píldora de Archivados.
  'ini-menu': () => pintaFiltro(!document.getElementById('menu-filtro')),
  'ini-filtro': (v) => {
    pintaFiltro(false);
    if (LI.filtro === v) return;
    LI.filtro = v;
    ponLista();
  },
  'ini-archivados': () => abreArchivados(!LI.archivados),
  // «Lista | Mapa» (SPEC 3.22): el selector no se repinta, su relleno se desliza; solo cambia lo de debajo.
  'vista-inicio': (v) => {
    const nueva = v === 'mapa' ? 'mapa' : 'lista';
    if (vistaInicio === nueva) return;
    vistaInicio = nueva;
    const el = $('#v-inicio');
    const sc = el.querySelector('.inicio');
    const cuerpo = el.querySelector('#inicio-cuerpo');
    if (!sc || !cuerpo) return refresca();
    mueveSelector('vista-inicio', nueva);
    sc.classList.toggle('en-mapa', nueva === 'mapa');
    sc.scrollTop = 0;
    cuerpo.innerHTML = cuerpoInicio(nueva);
    cuerpoPintado = cuerpo.innerHTML; // antes de que el mapa dibuje dentro
    cuerpo.classList.remove('cambia', 'der', 'izq');
    void cuerpo.offsetWidth; // para que la entrada vuelva a empezar si se cambia rápido
    cuerpo.classList.add('cambia', nueva === 'mapa' ? 'der' : 'izq');
    enciendeMapa(el, alMapa);
    revelaAlDeslizar(el, false);
    ensenaPistas();
  },
  'abrir-del-mapa': (v) => {
    cierraHoja();
    abreGrupo(v);
  },
  // El mapa (SPEC 3.43): sus paneles se abren unos desde otros, y una fila puede llevar a volar a un sitio.
  'mapa-abre': (v) => abreHoja(hojaMapa(v)),
  'mapa-hoja': (v) => muestraHoja(hojaMapa(v, true)),
  'mapa-atras': () => muestraHoja(hojaMapa(null)),
  'mapa-pestana': (v) => pestanaMapa(v),
  'mapa-gastos': (v) => despliegaGastos(v),
  'mapa-ir': (v) => {
    cierraHoja();
    vaEnMapa(v);
  },
  // El mapa de ejemplo (SPEC 3.43): desde el mapa vacío o desde Ajustes. Sus datos se descargan aquí.
  'mapa-ejemplo': async () => {
    const donde = V.vista;
    try { await cargaEjemplo(); } catch { return aviso(txt('No se ha podido abrir el ejemplo. Mira si tienes conexión')); }
    if (V.vista !== donde) return; // ya se ha ido a otra pantalla
    mapaSinTrikis = !tengoTrikis();
    U.anota('mapa-ejemplo', '', donde === 'ajustes' ? 'ajustes' : 'mapa');
    if (donde === 'inicio' && vistaInicio === 'mapa') return cambiaMapa(true);
    preparaEjemplo();
    vistaInicio = 'mapa';
    ir({ vista: 'inicio', gid: null, desde: null });
  },
  'ejemplo-crea': () => {
    cambiaMapa(false);
    acciones['nuevo-grupo']();
  },
  'quitar-persona': (v) => {
    (G ?? ED).otros.splice(Number(v), 1);
    repintaPersonas();
  },

  // Avatar: al crear un grupo, al unirse por enlace o desde la ficha propia
  'av-abrir': () => {
    AV.abierto = !AV.abierto;
    pintaAvatar();
  },
  'av-cat': (v) => {
    AV.cat = v;
    pintaAvatar();
  },
  'av-elige': (v) => {
    AV.avatar = v || null;
    A.ponMiAvatar(AV.avatar); // en todos mis Trikis, como la foto (SPEC 3.24)
    if (AV.donde !== 'ficha') {
      AV.abierto = false;
      return pintaAvatar();
    }
    cierraHoja();
    refresca(false);
    aviso(v ? txt('Avatar cambiado') : txt('Avatar quitado'));
  },
  'av-ficha': () => {
    const g = grupoActual();
    AV = avatarNuevo('ficha', A.miembro(g, g.yo).avatar ?? null);
    abreHoja(hojaAvatar());
  },
  'crear-grupo': () => {
    anadePersona();
    if (!G.yo.trim()) return faltaEnGrupo('yo', '#ng-yo');
    if (G.otros.some((n) => n.toLowerCase() === G.yo.trim().toLowerCase())) {
      aviso(txt('Ya hay alguien con ese nombre'));
      return void $('#ng-yo')?.focus();
    }
    const datos = { nombre: G.nombre.trim(), yo: G.yo.trim(), otros: [...G.otros], avatar: AV.avatar, icono: G.icono, destinos: G.tipo === 'viaje' ? G.destinos : [], moneda: G.moneda, tipo: G.tipo };
    const gid = A.creaGrupo(datos);
    U.anota('grupo-crea');
    anotaPaises(A.destinosDe(A.grupo(gid)), [], 'triki');
    A.ponAjuste('miNombre', datos.yo);
    cierraHoja();
    abreGrupo(gid);
    aviso(txt('Grupo creado'));
    ofreceAvisos();
  },
  unirme: () => (pintaMenuMas(false), abreHoja(hojaUnirme())),

  // Traer un grupo de Tricount o Splitwise: vista previa, quién eres y fijos que parece haber.
  importar: () => {
    pintaMenuMas(false);
    M = { paso: 'elige', tricount: hayTricount() };
    abreHoja(hojaImportar(M));
  },
  'imp-tricount': async () => {
    const enlace = $('#imp-enlace').value;
    const clave = claveTricount(enlace);
    if (!clave) return pintaImportar({ paso: 'elige', tricount: hayTricount(), enlace, error: txt('Pega el enlace de Tricount completo (tricount.com/…)') });
    pintaImportar({ paso: 'leyendo' });
    const r = hayTricount() ? await leeTricountNativo(clave) : await N.leeTricount(clave);
    if (!M || M.paso !== 'leyendo') return; // cerró la hoja mientras tanto
    if (r.error) {
      const textos = { 'no-existe': txt('Ese enlace de Tricount no existe o ya no está compartido'), red: txt('Sin conexión. Prueba otra vez cuando tengas red'), tricount: txt('Tricount no responde ahora. Prueba más tarde o usa Splitwise') };
      return pintaImportar({ paso: 'elige', tricount: hayTricount(), error: textos[r.error] ?? textos.tricount });
    }
    try {
      muestraBorrador(deTricount(r));
    } catch (e) {
      pintaImportar({ paso: 'elige', tricount: hayTricount(), error: sinMoneda(e) ?? txt('No hemos podido leer ese grupo de Tricount') });
    }
  },
  'imp-yo': (v) => {
    M.yo = M.borrador.personas[Number(v)];
    M.falta = false;
    leeNombreImportar();
    repintaConScroll(hojaImportar(M));
  },
  'imp-fijo': (v) => {
    const i = Number(v);
    if (M.marcados.has(i)) M.marcados.delete(i);
    else M.marcados.add(i);
    leeNombreImportar();
    repintaConScroll(hojaImportar(M));
  },
  // Viaje, Plan o Casa (SPEC 3.37): decide qué funciones tendrá el Triki. Los fijos solo van con Casa.
  'imp-tipo': (v) => {
    M.tipo = v === 'plan' || v === 'casa' ? v : 'viaje';
    M.donde = false;
    leeNombreImportar();
    sigueAlNombre(M, M.borrador.nombre);
    mueveSelector('imp-tipo', M.tipo);
    const m = M;
    setTimeout(() => M === m && $('.seg [data-a="imp-tipo"]') && repintaConScroll(hojaImportar(M)), T_SELECTOR); // cuando el relleno ya ha llegado
  },
  // Gráficas: ver otra vez cómo se construye el viaje, y mirar el gasto de una casa por mes, semana o día.
  'vj-otra': () => Mv.recorre(true),
  'casa-por': (v) => {
    porCasa(v);
    mueveSelector('casa-por', v);
    repintaRatos();
  },
  'casa-mes': (v) => (mesCasa(v), repintaRatos()),
  // Junto a la cifra: de un mes a sus semanas, de una semana a sus días y, en un día, sus gastos (SPEC 3.8).
  'casa-ver': (v) => {
    const g = grupoActual(), k = A.cuentas(g), va = bajaCasa(k.vivos, v);
    if (!va) return abreHoja(hojaDia(g, k, v));
    mueveSelector('casa-por', va);
    repintaRatos();
  },
  'imp-atras': () => pintaImportar({ paso: 'elige', tricount: hayTricount() }),
  // Pegar el enlace de Tricount del portapapeles y traerlo directamente.
  'imp-pegar': async () => {
    let t = '';
    try { t = await navigator.clipboard.readText(); } catch { /* sin permiso: que lo pegue a mano */ }
    if (!t) return $('#imp-enlace')?.focus();
    $('#imp-enlace').value = t.trim();
    acciones['imp-tricount']();
  },
  'imp-crear': () => {
    leeNombreImportar();
    if (!M.yo) {
      M.falta = true;
      return repintaConScroll(hojaImportar(M));
    }
    const fijos = M.tipo === 'casa' ? M.fijos.filter((_, i) => M.marcados.has(i)) : [];
    const gid = A.importaGrupo(M.borrador, { yo: M.yo, tipo: M.tipo, destinos: M.destinos, fijos, avatar: A.miAvatar() });
    anotaPaises(A.destinosDe(A.grupo(gid)), [], 'triki');
    M = null;
    cierraHoja();
    abreGrupo(gid);
    aviso(txt('Grupo traído. Comparte el enlace para que entren los demás'));
  },
  'entrar-enlace': () => {
    const codigo = codigoDe($('#un-enlace').value);
    if (!codigo) return aviso(txt('Pega el enlace completo del grupo'));
    cierraHoja();
    abreCodigo(codigo);
  },

  'franja-fuera': quitaFranja,

  // ¿Quién eres? y acceso
  soy: (v) => {
    const g = A.porCodigo(V.codigo);
    if (yaDentro(g).has(v)) return abreHoja(hojaYaDentro(A.miembro(g, v)));
    acciones['soy-si'](v);
  },
  /** Entra con ese nombre: está libre, o es la misma persona desde otro móvil. */
  'soy-si': (v) => {
    const g = A.porCodigo(V.codigo);
    if (app.classList.contains('hoja')) cierraHoja();
    A.unirse(g.id, { id: v });
    U.anota('entra-enlace', '', 'elige');
    ir({ vista: 'grupo', gid: g.id, pestana: 'gastos' }, { reemplaza: true });
    aviso(txt('Ya estás dentro'));
    ofreceAvisos();
  },
  'soy-nuevo': () => {
    const g = A.porCodigo(V.codigo);
    const nombre = $('#q-nombre').value.trim();
    if (!nombre) return aviso(txt('Escribe tu nombre'));
    if (A.unirse(g.id, { nombre, avatar: AV?.avatar ?? null }).error) return aviso(txt('Ya hay alguien con ese nombre. Elígelo en la lista'));
    AV = null;
    U.anota('entra-enlace', '', 'nuevo');
    Mv.hazSitio(nombre).catch(() => {}).then(() => { // ya está dentro: si falla el movimiento, se entra igual
      if (V.vista !== 'quien') return; // ha salido mientras tanto
      ir({ vista: 'grupo', gid: g.id, pestana: 'gastos' }, { reemplaza: true });
      aviso(txt('Ya estás dentro'));
      ofreceAvisos();
    });
  },
  acceso: () => {
    if (app.classList.contains('hoja')) cierraHoja();
    A.ponAjuste('accesoVisto', true);
    C = { modo: 'entrar', correo: '' };
    ir({ vista: 'acceso', desdeAcceso: V.vista });
  },
  'ac-modo': () => {
    C = { ...C, modo: C.modo === 'crear' ? 'entrar' : 'crear', correo: $('#ac-correo')?.value ?? '' };
    refresca(false);
  },
  // Bienvenida: seguir sin cuenta. Se puede entrar después desde Ajustes.
  invitado: () => {
    A.ponAjuste('accesoVisto', true);
    U.anota('cuenta', '', 'invitado');
    sigueTrasAcceso();
  },
  'no-acceso': () => {
    A.ponAjuste('accesoVisto', true);
    refresca(false);
  },
  'entrar-correo': () => {
    const correo = $('#ac-correo').value.trim();
    const clave = $('#ac-clave').value;
    if (!/^\S+@\S+\.\S+$/.test(correo)) return aviso(txt('Escribe tu correo'));
    if (clave.length < 8) return aviso(C.modo === 'crear' ? txt('La contraseña necesita al menos 8 caracteres') : txt('Escribe tu contraseña'));
    C.correo = correo;
    const crear = C.modo === 'crear';
    conCuenta(() => (crear ? N.registra(correo, clave) : N.entraCorreo(correo, clave)), (r) => {
      if (crear) U.anota('cuenta', '', 'correo');
      if (!r.confirmar) return; // con sesión abierta, el aviso de sesión nueva cierra la pantalla
      C.modo = 'entrar';
      Mv.cuentaQuita();
      refresca(false);
      aviso(txt('Te hemos enviado un correo. Ábrelo para confirmar'));
    });
  },
  'entrar-google': () =>
    conCuenta(async () => ((await N.hayGoogle()) ? N.entraGoogle() : { error: txt('El acceso con Google aún no está activado') })),
  'entrar-apple': () => entraNativo('apple'),
  'entrar-google-app': () => entraNativo('google'),
  olvido: () => {
    const correo = $('#ac-correo').value.trim();
    if (!/^\S+@\S+\.\S+$/.test(correo)) return aviso(txt('Escribe tu correo y vuelve a tocar'));
    conCuenta(() => N.olvido(correo), () => aviso(txt('Te hemos enviado un correo para cambiarla')));
  },

  // Ajustes
  ajustes: () => {
    AV = null;
    ir({ vista: 'ajustes', desde: V.vista === 'grupo' ? 'grupo' : 'inicio' });
    miraUbicacion(); // el permiso puede haber cambiado en los ajustes del navegador
  },
  'aj-perfil': () => abreHoja(hojaPerfil(AV)),
  // Foto de perfil (SPEC 3.24): «Quitar foto» vuelve al avatar o a la inicial en todos los grupos.
  'aj-foto-quita': () => {
    P.quitaFoto();
    AV.foto = null;
    pintaAvatar();
    aviso(txt('Foto quitada'));
  },
  'aj-cuenta': () => abreHoja(hojaCuenta()),
  'aj-nombre': () => {
    AV.nombre = $('#aj-nombre').value.trim();
    A.ponAjuste('miNombre', AV.nombre);
    cierraHoja();
    refresca(false);
    aviso(AV.nombre ? txt('Nombre guardado') : txt('Nombre quitado'));
  },
  // Tema (SPEC 3.15): se aplica al momento; tema.js lo vuelve a poner al abrir la app.
  // Atajo de Inicio (SPEC 3.15): pasa al tema contrario del que se ve y lo deja fijo.
  'aj-tema': (v) => {
    A.ponAjuste('tema', v);
    U.anota('tema', '', v);
    window.ponTema?.(v);
    mueveSelector('aj-tema', v);
  },
  'aj-avisos': async (v) => {
    mueveSelector('aj-avisos', v);
    const repinta = () => V.vista === 'ajustes' && refresca(false);
    if (v === 'no') {
      A.ponAjuste('avisos', false);
      setTimeout(repinta, T_SELECTOR);
      await Av.desactiva();
      return aviso(txt('Avisos apagados'));
    }
    await activaAvisos();
    repinta();
  },
  // Con los avisos bloqueados (SPEC 3.12), solo el iPhone puede volver a permitirlos: la app lleva a sus ajustes.
  'aj-iphone': async () => {
    vaAAjustes = true;
    if (!(await Av.abreAjustes())) {
      vaAAjustes = false;
      aviso(txt('No se ha podido. Prueba otra vez'));
    }
  },
  'aj-formato': (v) => {
    A.ponAjuste('formatoAvisos', v);
    mueveSelector('aj-formato', v);
    const vista = $('#aj-vista');
    if (vista) vista.innerHTML = vistaFormato(v);
    $('#aj-vista .noti')?.classList.add('cambia');
    Av.actualiza(v);
  },
  'avisos-si': async () => {
    A.ponAjuste('avisosPreguntado', true);
    cierraHoja();
    await activaAvisos();
  },
  'avisos-no': () => {
    A.ponAjuste('avisosPreguntado', true);
    cierraHoja();
  },
  'aj-ubicacion': async (v) => {
    A.ponAjuste('ubicacion', v === 'si');
    mueveSelector('aj-ubicacion', v);
    if (v !== 'si' || (await Ub.mira()) === 'granted') return;
    if ((await preguntaUbicacion()) !== 'granted' && V.vista === 'ajustes') refresca(false);
  },
  'aj-ub-iphone': async () => {
    if (!(await Ub.abreAjustes())) aviso(txt('No se ha podido. Prueba otra vez'));
  },
  'aj-uso': (v) => {
    if (v === 'no') U.vacia(); // lo ya sumado se envía; desde ahora no se cuenta nada
    A.ponAjuste('uso', v === 'si');
    mueveSelector('aj-uso', v);
  },
  'aj-actualiza': (v) => {
    A.ponAjuste('actualiza', v === 'si');
    ponActualizaciones(v === 'si');
    U.anota('actualiza', 'ajustes', v);
    mueveSelector('aj-actualiza', v);
  },
  'aj-moneda': () => abreHoja(hojaTuMoneda()),
  'aj-moneda-es': (v) => {
    A.ponAjuste('miMoneda', v);
    cierraHoja();
    if (V.vista === 'ajustes') refresca(false);
    aviso(txt('Tu moneda: {v}', { v: nombreMoneda(v) }));
  },
  'aj-idioma': (v) => {
    mueveSelector('aj-idioma', v);
    U.anota('idioma', 'ajustes', v);
    eligeIdioma(v === 'auto' ? null : v);
    // Las listas fijas (categorías, días…) nacen en su idioma al cargar: se vuelve a abrir la app en Ajustes.
    setTimeout(() => location.reload(), 250);
  },
  // Cajón de sugerencias: lo escrito se guarda mientras la app esté abierta, por si se cierra el panel sin querer.
  sugiere: () => abreHoja(hojaSugiere(sugerencia)),
  'sugiere-envia': async () => {
    const boton = $('#hoja [data-a="sugiere-envia"]');
    if (!boton || boton.disabled) return;
    boton.disabled = true;
    // En local no se envía nada: el cajón de verdad es solo para la gente.
    const r = enLocal ? 'bien' : await N.enviaSugerencia(sugerencia.trim(), idioma(), VERSION);
    if (r !== 'bien') {
      boton.disabled = false;
      return aviso(r === 'red' ? txt('Sin conexión. Prueba otra vez') : txt('No se ha podido. Prueba otra vez'));
    }
    sugerencia = '';
    if (!boton.isConnected) return aviso(txt('Sugerencia enviada. ¡Gracias!')); // ha cerrado el panel mientras se enviaba
    await Mv.alCajon($('#sug-texto'), $('#hoja .cajon'));
    if (boton.isConnected) muestraHoja(hojaSugerida());
  },
  'aj-vibra': (v) => {
    A.ponAjuste('vibra', v === 'si');
    mueveSelector('aj-vibra', v);
  },
  'cambiar-clave': () => {
    const clave = $('#aj-clave').value;
    if (clave.length < 8) return aviso(txt('La contraseña necesita al menos 8 caracteres'));
    conCuenta(() => N.cambiaClave(clave), () => {
      $('#aj-clave').value = '';
      $('#aj-clave').blur();
      aviso(txt('Contraseña cambiada'));
    });
  },
  salir: () =>
    conCuenta(() => A.cierraSesion(), () => {
      if (app.classList.contains('hoja')) cierraHoja();
      refresca(false);
      aviso(txt('Sesión cerrada'));
    }),
  'borrar-cuenta': () => abreHoja(hojaBorrarCuenta()),
  'borrar-cuenta-si': () =>
    conCuenta(() => A.borraCuenta(), () => {
      cierraHoja();
      A.borraTodo();
      AV = null;
      window.ponTema?.();
      ir({ vista: 'inicio', gid: null, desde: null, desdeAcceso: null }, { anim: false, reemplaza: true });
      aviso(txt('Cuenta borrada'));
    }),
  'borrar-datos': () => abreHoja(hojaBorrarDatos()),
  'borrar-si': async () => {
    cierraHoja();
    await A.cierraSesion({ igual: true }).catch(() => null);
    A.borraTodo();
    AV = null;
    window.ponTema?.();
    ir({ vista: 'inicio', gid: null, desde: null, desdeAcceso: null }, { anim: false, reemplaza: true });
    aviso(txt('Datos borrados'));
  },

  // Guía de instalación
  guia: () => abreGuia(null),
  'g-sigue': () => {
    GU.paso++;
    ponPasoGuia();
  },
  'g-atras': () => {
    GU.paso--;
    ponPasoGuia();
  },
  'g-manual': () => {
    GU.manual = true;
    GU.paso = 1;
    pintaLaGuia();
  },
  'g-instalar': async () => {
    const hecha = await instalaYa();
    if (!GU) return;
    if (hecha) Object.assign(GU, { hecha: true, paso: 1 });
    else Object.assign(GU, { manual: true, paso: 0 });
    pintaLaGuia();
  },
  'g-copiar': async () => {
    const enlace = `${location.origin}${location.pathname}?g=${encodeURIComponent(GU.codigo)}`;
    try {
      await navigator.clipboard.writeText(enlace);
      cierraGuia();
      aviso(txt('Enlace copiado. Pégalo al abrir la app'));
    } catch {
      cierraGuia();
    }
  },
  'g-nav': (v) => {
    if (!GU || GU.nav === v) return;
    GU.nav = v;
    const c = guia.querySelector('.g-una-c');
    c.innerHTML = pintaUna(GU);
    c.classList.remove('cambia');
    void c.offsetWidth; // vuelve a lanzar la entrada de los pasos
    c.classList.add('cambia');
    c.querySelector(`[data-v="${v}"]`)?.focus({ preventScroll: true });
  },
  'g-fin': cierraGuia,
  'g-cerrar': cierraGuia,
  // Grupo
  atras,
  opciones: () => abreHoja(hojaOpciones(grupoActual())),
  archivar: () => {
    const foto = A.instantanea();
    A.archiva(V.gid, true);
    cierraHoja();
    atras();
    aviso(txt('Archivado: ya no cuenta en tu saldo'), foto);
  },
  desarchivar: () => cambia(txt('Desarchivado'), () => A.archiva(V.gid, false)),
  /** Desde Inicio, deslizando la tarjeta: cambia de activo a archivado o al revés. */
  'archivar-inicio': (gid) => {
    const g = A.grupo(gid);
    if (!g) return;
    const ya = A.archivado(g);
    cambia(ya ? txt('Desarchivado') : txt('Archivado'), () => A.archiva(gid, !ya), { cerrar: false });
  },
  // Nombre, icono y eliminar (SPEC 3.19)
  'editar-grupo': () => {
    const g = grupoActual();
    ED = { mio: A.soyCreador(g), estan: g.miembros.map((m) => m.nombre), otros: [], anade: false, nombre: g.nombre, icono: g.icono ?? null, tipo: A.modoDe(g), ...destinosNuevos(A.destinosDe(g)), moneda: A.monedaDe(g), monElegida: true, monFija: A.monedaFija(g) };
    abreHoja(hojaEditarGrupo(ED, A.grupos().indexOf(g)));
  },
  'eg-icono-cat': (v) => {
    ED.iconoCat = v;
    repintaEdicion();
  },
  'eg-icono': (v) => {
    ED.icono = v || null;
    repintaEdicion();
  },
  'guardar-grupo': () => {
    const nombre = ($('#eg-nombre')?.value ?? ED.nombre).trim();
    if (!nombre) return aviso(txt('Pon un nombre al grupo'));
    if ($('#ng-persona')?.value.trim() && !anadePersona()) return; // escrito y sin aceptar: también entra
    const { icono } = ED;
    const foto = A.instantanea();
    const antes = A.destinosDe(A.grupo(V.gid));
    const hay = A.renombra(V.gid, { nombre, icono, destinos: ED.tipo === 'viaje' ? ED.destinos : undefined, moneda: ED.moneda });
    const nuevas = A.anadePersonas(V.gid, ED.otros);
    if (hay) reencuadraMapa();
    cierraHoja();
    if (!hay && !nuevas.length) return;
    anotaPaises(A.destinosDe(A.grupo(V.gid)), antes, 'triki');
    refresca(false);
    aviso(!nuevas.length ? txt('Grupo cambiado') : nuevas.length === 1 ? txt('{nombre} ya está en el Triki', { nombre: nuevas[0] }) : txt('{n} personas añadidas', { n: nuevas.length }), foto);
  },
  'eliminar-grupo': () => ((FG = null), abreHoja(hojaEliminarGrupo(grupoActual()))),
  'salir-grupo': () => ((FG = null), abreHoja(hojaSalirGrupo(grupoActual()))),
  /** Desde Inicio, con el botón rojo de una tarjeta archivada: la misma confirmación (SPEC 3.1 y 3.19). */
  'fuera-inicio': (gid) => {
    const g = A.grupo(gid);
    if (!g || !A.archivado(g) || A.esEjemplo(g)) return;
    FG = gid;
    abreHoja((A.soyCreador(g) ? hojaEliminarGrupo : hojaSalirGrupo)(g));
  },
  'eliminar-grupo-si': (v) => fueraGrupo(A.eliminaGrupo, txt('Eliminando…'), v === 'lista' ? txt('Grupo eliminado. Sigue en tu mapa') : txt('Grupo eliminado'), v),
  'salir-grupo-si': (v) => fueraGrupo(A.saleGrupo, txt('Saliendo…'), v === 'lista' ? txt('Has salido. Sigue en tu mapa') : txt('Has salido del grupo'), v),
  'quitar-recuerdo': (v) => {
    A.quitaRecuerdo(v);
    cierraHoja();
    refresca(false);
    aviso(txt('Quitado del mapa'));
  },
  'quitar-ejemplo': () => cambia(txt('Ejemplo quitado'), () => A.quitaEjemplo(V.gid)),
  'quitar-ejemplo-inicio': (v) => cambia(txt('Ejemplo quitado'), () => A.quitaEjemplo(v)),
  pestana: (v) => {
    if (v === V.pestana) return;
    const antes = PESTANAS.indexOf(V.pestana);
    ir({ pestana: v, antes: V.pestana }, { anim: PESTANAS.indexOf(v) > antes ? 'der' : 'izq', reemplaza: true });
    V.antes = null; // el indicador solo se desliza una vez
  },
  persona: (v) => {
    cierraHoja();
    ir({ vista: 'persona', persona: v });
  },
  // «¿De dónde sale?»: el saldo de una persona explicado (pagado − parte, gasto a gasto y por qué paga a quien paga).
  explica: (v) => {
    const g = grupoActual();
    if (!g) return;
    U.anota('explica', pantallaUso(), !v || v === g.yo ? 'mio' : 'otro');
    abreHoja(hojaExplica(g, v || g.yo));
  },
  'explica-todos': (v) => {
    const arriba = hoja.scrollTop;
    muestraHoja(hojaExplica(grupoActual(), v, true));
    hoja.scrollTop = arriba;
  },
  // Marcar un pago pide confirmación; desmarcarlo no, y se puede deshacer (SPEC 3.5).
  pagar: (v) => {
    const g = grupoActual();
    const p = A.cuentas(g).pagos.find((x) => x.clave === v);
    if (!p) return;
    if (p.hecho) return cambia(p.invita ? txt('Invitación deshecha') : txt('Pago desmarcado'), () => A.alternaPago(V.gid, v));
    muestraHoja(hojaPagar(g, p));
  },
  'pagar-si': (v) => {
    // Con el panel abierto puede haber llegado un gasto o ese mismo pago: no se dice «Pago marcado» sin haberlo marcado.
    if (!A.cuentas(grupoActual()).pagos.some((x) => x.clave === v && !x.hecho)) {
      cierraHoja();
      refresca(false);
      return aviso(txt('Las cuentas acaban de cambiar. Míralo otra vez.'));
    }
    U.anota('pago-marca');
    cambia(txt('Pago marcado'), () => A.alternaPago(V.gid, v));
  },
  // «Invito yo» (31/12/2026): quien cobra perdona una deuda pequeña. Se confirma, se avisa a la otra persona y se dice si le ha llegado.
  invito: (v) => {
    const g = grupoActual();
    const p = A.cuentas(g).pagos.find((x) => x.clave === v && !x.hecho);
    if (p) abreHoja(hojaInvito(g, p));
  },
  'invito-si': async (v) => {
    const gid = V.gid, p = A.cuentas(grupoActual()).pagos.find((x) => x.clave === v && !x.hecho);
    if (!p) {
      cierraHoja();
      refresca(false);
      return aviso(txt('Las cuentas acaban de cambiar. Míralo otra vez.'));
    }
    const antes = new Set(A.cuentas(grupoActual()).pagos.filter((x) => x.hecho).map((x) => x.clave));
    A.alternaPago(gid, v, true);
    U.anota('pago-marca', '', 'invita');
    haptico(true);
    const boton = hoja.querySelector('[data-a="invito-si"]');
    boton.disabled = true;
    boton.textContent = txt('Avisando…');
    refresca(false);
    const hecho = A.cuentas(A.grupo(gid)).pagos.find((x) => x.hecho && !antes.has(x.clave));
    // Con mala conexión no se espera para siempre: ya está apuntado y se ofrece decírselo a mano.
    const n = await Promise.race([A.avisaInvita(gid).catch(() => null), new Promise((r) => setTimeout(() => r(null), 8000))]);
    const g = A.grupo(gid);
    if (!g || !A.cuentas(g).pagos.some((x) => x.clave === hecho.clave)) return; // el grupo ya no está, o alguien lo ha desmarcado
    if (V.gid === gid && boton.isConnected && app.classList.contains('hoja')) return muestraHoja(hojaInvitado(g, hecho, n));
    aviso(n > 0 ? txt('{nombre} ya sabe que invitas tú', { nombre: A.miembro(g, hecho.de).nombre }) : txt('Invitación apuntada. El aviso no le ha llegado'));
  },
  'invito-wa': (v) => {
    const g = grupoActual(), p = A.cuentas(g).pagos.find((x) => x.clave === v);
    if (p) window.open(`https://wa.me/?text=${encodeURIComponent(textoInvita(g, p))}`, '_blank', 'noopener');
  },
  'invito-deshaz': (v) => {
    if (A.cuentas(grupoActual()).pagos.some((x) => x.clave === v && x.hecho)) A.alternaPago(V.gid, v);
    cierraHoja();
    refresca(false);
    aviso(txt('Invitación deshecha'));
  },
  'abre-deuda': abreDeuda, // en Saldos, tocar un pago enseña sus botones
  'ver-pagos': () => (verTodos(V.gid), refresca()), // los del resto del grupo, cuando son muchos (SPEC 3.45)
  // Recordar por WhatsApp (SPEC 3.5): sube de tono cada vez que se recuerda la misma deuda (amable, pícaro, épico).
  // La hoja enseña la tarjeta con el importe y el mensaje; se envía con la tarjeta o solo el texto.
  // La app no tiene teléfonos: el chat se elige en WhatsApp.
  recordar: (v) => {
    const g = grupoActual();
    const p = A.cuentas(g).pagos.find((x) => x.clave === v);
    if (!p) return;
    const { nivel, dias } = nivelDe(recordadoDe(g, v), Date.now());
    ultimaFrase = otraFrase(ultimaFrase, FRASES_RECUERDA[nivel].length);
    REC = { gid: g.id, clave: v, nivel, dias, texto: textoRecordatorio(g, p, nivel, dias) };
    abreHoja(hojaRecordar(g, p, nivel, REC.texto));
    catalogo.enciende({
      nombre: archivoRecordatorio(A.miembro(g, p.de).nombre),
      importe: formato(p.importe),
      tarjeta: (lienzo) => pintaTarjeta(lienzo, g, p, nivel),
      datos: async (L) => L.datosDe({ ...(await personasDe(g, p)), importe: p.importe, grupo: g.nombre, dias }),
      falla: (que) => aviso(que === 'imagen' ? txt('No se ha podido preparar la imagen. Elige otra o envía solo el texto.') : txt('No se han podido cargar las imágenes. Revisa la conexión.')),
    });
  },
  // El catálogo de imágenes (SPEC 3.32)
  'rec-elige': () => catalogo.abre(),
  'rec-foto': (v) => catalogo.elige(Number(v)),
  'rec-atras': () => catalogo.vuelve(),
  'rec-otra': () => {
    const g = grupoActual();
    const p = REC && A.cuentas(g).pagos.find((x) => x.clave === REC.clave);
    if (!p) return;
    ultimaFrase = otraFrase(ultimaFrase, FRASES_RECUERDA[REC.nivel].length);
    REC.texto = textoRecordatorio(g, p, REC.nivel, REC.dias);
    ponTexto($('#rec-texto'), REC.texto);
  },
  'rec-enviar': async () => {
    if (!REC || !sigueDebiendo()) return;
    const { texto } = REC;
    const archivo = catalogo.archivo();
    if (archivo && navigator.canShare?.({ files: [archivo], text: texto })) {
      recordado('tarjeta');
      cierraHoja();
      try {
        await navigator.share({ files: [archivo], text: texto });
      } catch {
        /* la persona cerró el menú de compartir */
      }
      return;
    }
    // Sin compartir fotos (ordenador, navegador viejo): va el texto y la tarjeta se puede guardar aparte.
    recordado('texto');
    cierraHoja();
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  },
  'rec-solo': () => {
    if (!REC || !sigueDebiendo()) return;
    const { texto } = REC;
    recordado('texto');
    cierraHoja();
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  },
  // Cerrar Triki (SPEC 3.14): simbólico, no cambia datos. Se dibuja la imagen y se deja lista para compartir.
  // SPEC 3.36: en un viaje con ciudades, antes del informe se ordena el camino de todos.
  informe: () => {
    const g = grupoActual();
    if (!g) return;
    U.anota('informe');
    const ps = A.esViaje(g) ? paradasIniciales(g, 'grupo') : [];
    paradasInforme = null;
    if (!ps.length) return hazInforme(g);
    CM = { gid: g.id, modo: 'grupo', paradas: ps, anade: null };
    pintaCamino(true);
  },
  // «Llevar a mi mapa» (SPEC 3.36): el camino de quien cerró, o el de los gastos, con lo que gasté yo.
  'mi-mapa': () => {
    const g = grupoActual();
    if (!g || !A.esViaje(g)) return;
    CM = { gid: g.id, modo: 'mio', paradas: paradasIniciales(g, 'mio'), anade: null };
    pintaCamino(true);
  },
  'camino-quita': (v) => {
    if (!CM) return;
    CM.paradas.splice(+v, 1);
    pintaCamino();
  },
  'camino-anade': () => {
    if (!CM) return;
    CM.anade = CM.anade ? null : { pais: '', ciudad: '', donde: true, qPais: '', obliga: true }; // en el camino, la parada es una ciudad
    pintaCamino();
    if (!CM.anade) return;
    $('#hoja .cm-anade')?.scrollIntoView({ block: 'start', behavior: 'smooth' });
    $('#lg-pais')?.focus({ preventScroll: true });
    cargaCiudades().then(() => CM?.anade?.pais && $('#lg-ciudades') && ($('#lg-ciudades').innerHTML = chipsCiudades(CM.anade)), () => {});
  },
  'camino-anade-ok': () => {
    const L = CM?.anade;
    if (!L?.pais || !String(L.ciudad ?? '').trim()) return;
    CM.paradas = paradasLimpias([...CM.paradas, { pais: L.pais, ciudad: L.ciudad }]);
    CM.anade = null;
    pintaCamino();
  },
  'camino-guardar': () => {
    if (!CM) return;
    const g = A.grupo(CM.gid);
    const { modo, paradas } = CM;
    if (modo === 'grupo') {
      if (!A.esEjemplo(g)) A.ponCamino(g.id, paradas);
      paradasInforme = paradas;
      return hazInforme(g);
    }
    cierraHoja();
    if (A.esEjemplo(g)) return aviso(txt('Es el Triki de ejemplo: no se guarda en tu mapa'));
    const antes = paisesEnMiMapa(g);
    A.ponMiMapa(g.id, paradas);
    if (antes) anotaPaises(paisesEnMiMapa(g), antes, 'mapa');
    reencuadraMapa();
    refresca(false);
    haptico();
    avisoVer(txt('Ya está en tu mapa'), g.id);
  },
  'camino-quitar-mapa': () => {
    if (!CM) return;
    const gid = CM.gid;
    cierraHoja();
    A.ponMiMapa(gid, null);
    reencuadraMapa();
    refresca(false);
    aviso(txt('Quitado de tu mapa'));
  },
  // «Verlo» (SPEC 3.36): al mapa de Inicio, volando al viaje.
  'ver-mapa': (v) => {
    quitaAviso();
    cierraHoja();
    vueloA(v);
    vistaInicio = 'mapa';
    ir({ vista: 'inicio', gid: null, desde: null });
  },
  'informe-compartir': () => {
    const f = informeArchivo;
    if (!f) return;
    U.anota('informe', '', 'comparte');
    // Con camino (SPEC 3.36), el mensaje lleva el enlace para que cada uno lo lleve a su mapa.
    const g = grupoActual();
    const text = paradasInforme?.length && g?.codigo && !A.esEjemplo(g) ? txt('Lleva el viaje a tu mapa: {enlace}', { enlace: `${enlaceDe(g)}&mapa=1` }) : '';
    if (text && navigator.canShare?.({ files: [f], text })) {
      navigator.share({ files: [f], text }).catch(() => {
        /* la persona cerró el menú de compartir */
      });
      return;
    }
    // Sin imagen y texto juntos: el enlace se copia antes de abrir el menú, para pegarlo detrás de la imagen.
    const copiado = text ? navigator.clipboard?.writeText(text).then(() => true, () => false) : Promise.resolve(false);
    if (navigator.canShare?.({ files: [f] })) {
      navigator.share({ files: [f] }).then(async () => (await copiado) && aviso(txt('Enlace del mapa copiado: pégalo después de la imagen')), () => {
        /* la persona cerró el menú de compartir */
      });
      return;
    }
    guardaImagen(f);
    copiado.then((si) => aviso(si ? txt('Imagen guardada y enlace del mapa copiado. Adjúntala en WhatsApp y pega el enlace') : txt('Imagen guardada. Adjúntala en WhatsApp')));
  },
  // Exportar los gastos a un CSV para Excel (SPEC 3.27): hoja de compartir si la hay; si no, se descarga.
  exportar: () => {
    const g = grupoActual();
    if (!g) return;
    const texto = csvGastos(g, A.cuentas(g), (x) => catInfo(g, A.catDe(x)).n);
    const f = new File([texto], nombreCsv(g, new Date().toISOString().slice(0, 10)), { type: 'text/csv' });
    cierraHoja();
    if (navigator.canShare?.({ files: [f] })) {
      navigator.share({ files: [f] }).catch(() => {
        /* la persona cerró el menú de compartir */
      });
      return;
    }
    guardaImagen(f);
    aviso(txt('Fichero descargado. Ábrelo con Excel'));
  },
  'informe-guardar': () => {
    if (!informeArchivo) return;
    guardaImagen(informeArchivo);
    aviso(txt('Imagen guardada'));
  },
  // SPEC 3.2: tocar el saldo posado en la cabecera vuelve arriba del todo.
  'saldo-arriba': () => alPrincipio(),
  // Invitar: cada vez que se abre sale una frase al azar; «Otra frase» la cambia. Se anota el tono enviado.
  invitar: () => {
    const g = grupoActual();
    fraseInvita = otraInvitacion(null, frasesDe(g));
    abreHoja(hojaInvitar(g, mensajeDe(g, fraseInvita)));
  },
  'otra-invita': () => {
    const g = grupoActual();
    fraseInvita = otraInvitacion(fraseInvita, frasesDe(g));
    repintaHoja(hojaInvitar(g, mensajeDe(g, fraseInvita)));
  },
  // Panel de compartir (SPEC 8, 18/12/2026): WhatsApp directo, código QR o el menú del sistema.
  wa: () => {
    const { texto, tono } = mensajeDe(grupoActual(), fraseInvita ?? 0);
    U.anota('invita', tono, 'whatsapp');
    cierraHoja();
    window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  },
  'invita-qr': () => {
    U.anota('invita', '', 'qr');
    repintaHoja(hojaInvitar(grupoActual(), mensajeDe(grupoActual(), fraseInvita ?? 0), 'qr'));
  },
  'invita-menu': () => repintaHoja(hojaInvitar(grupoActual(), mensajeDe(grupoActual(), fraseInvita ?? 0))),
  otros: async () => {
    const { texto, tono } = mensajeDe(grupoActual(), fraseInvita ?? 0);
    U.anota('invita', tono, 'otros');
    if (navigator.share) {
      try {
        await navigator.share({ text: texto });
        cierraHoja();
      } catch {
        /* la persona cerró el menú de compartir: el panel sigue abierto */
      }
      return;
    }
    cierraHoja();
    try {
      await navigator.clipboard.writeText(enlaceDe(grupoActual()));
      aviso(txt('Enlace copiado'));
    } catch {
      aviso(txt('No se ha podido copiar. Usa «Vía WhatsApp»'));
    }
  },
  regenerar: () => {
    cambia(txt('Enlace nuevo. El anterior ya no sirve'), () => A.regeneraEnlace(V.gid), { cerrar: false });
    repintaHoja(hojaInvitar(grupoActual(), mensajeDe(grupoActual(), fraseInvita ?? 0)));
  },

  // Gasto: nuevo, editar, detalle
  nuevo: () => {
    const g = grupoActual();
    F = { id: null, importe: '', concepto: '', pagador: g.yo, participantes: g.miembros.map((m) => m.id), categoria: 'ia', cat: false, aMano: false, fijos: {}, ticket: null, ticketUrl: null, t0: Date.now(), moneda: null, cambio: 0, fechaCambio: null, fecha: null, fechaIni: null };
    // Se abre en la última moneda usada en el grupo (SPEC 3.26), con el cambio guardado mientras llega el de hoy.
    const ultima = usadasEn(g.id)[0];
    if (ultima && ultima !== A.monedaDe(g) && MONEDAS[ultima]) {
      const t = guardados();
      const x = t ? cambioEntre(ultima, A.monedaDe(g), t.tabla) : 0;
      Object.assign(F, { moneda: ultima, cambio: x > 0 ? x : 0, fechaCambio: x > 0 ? t.fecha : null, trayendo: !(x > 0) });
    }
    U.anota('gasto-abre');
    abreHoja(hojaGasto(g, F)); // sin poner el cursor en el importe: el teclado numérico sale al tocar la cifra (22/12/2026)
    if (F.moneda) refrescaCambio(F);
  },
  editar: (v) => {
    const g = grupoActual();
    const x = g.gastos.find((y) => y.id === v);
    const o = x.original; // pagado en otra moneda (SPEC 3.26): se edita lo escrito, en su moneda, y se conserva el cambio
    // Los importes a mano, como se escribieron; en gastos de antes de guardarlos, se pasan de vuelta al cambio.
    const enSuMoneda = o ? o.fijos ?? convierteFijos(x.fijos ?? {}, 1 / o.cambio, o.importe, x.participantes.every((p) => p in (x.fijos ?? {}))) : x.fijos ?? {};
    const fijos = Object.fromEntries(Object.entries(enSuMoneda).map(([id, c]) => [id, aCasilla(c)]));
    F = { id: x.id, visto: x.modificado ?? x.creado, importe: aTeclado(o ? o.importe : x.importe), concepto: x.concepto, pagador: x.pagador, participantes: [...x.participantes], categoria: x.categoria, cat: false, aMano: !!x.fijos, fijos, ticket: x.ticket ?? null, ticketUrl: null, moneda: o?.moneda ?? null, cambio: o?.cambio ?? 0, fechaCambio: o ? o.fecha ?? 'mano' : null, fecha: null, fechaIni: x.fecha };
    F.cuentas = cuentasDe(F);
    if (x.porLineas) lineasTicket.reabre(x.porLineas); // «Repartido por líneas · Cambiar» (SPEC 3.30)
    muestraHoja(hojaGasto(g, F)); // desde el detalle o al deslizar la fila a la derecha (SPEC 3.4)
    if (F.ticket) {
      const f = F;
      T.urlDe(f.ticket).then((u) => { if (F === f && f.ticket) { f.ticketUrl = u; repintaFoto(); } }, () => {});
    }
  },
  // El botón junto al concepto despliega las categorías debajo (SPEC 3.3).
  fcatabre: () => {
    leeGasto();
    F.cat = !F.cat;
    F.escribe = false;
    repintaHoja(hojaGasto(grupoActual(), F));
  },
  'a-concepto': () => $('#f-concepto')?.focus(),
  // Moneda del gasto (SPEC 3.26): el chip abre la lista; elegir una trae el cambio; tocar el cambio deja escribirlo.
  // El día del gasto (SPEC 3.3): la rueda se gira, y tocar un día lo elige y la cierra.
  'ffecha-abre': () => {
    F.menuFecha = !F.menuFecha;
    if (F.menuFecha) document.activeElement?.blur?.();
    pintaMenuFecha();
    if (!F.menuFecha) pintaFecha();
  },
  ffecha: (v) => {
    F.menuFecha = false;
    eligeDia(grupoActual(), F, v);
    pintaMenuFecha();
    pintaFecha();
  },
  fmoneda: () => {
    F.menuMon = !F.menuMon;
    if (F.menuMon) document.activeElement?.blur?.(); // con el teclado abierto, el menú quedaba debajo
    if (F.menuMon && F.monedas) {
      leeGasto();
      F.monedas = false;
      repintaHoja(hojaGasto(grupoActual(), F));
    }
    pintaMenuMoneda();
  },
  'fmoneda-todas': () => {
    leeGasto();
    // Sin teclado: la lista se ve entera y sube a lo alto del panel. El buscador, solo si se toca (SPEC 3.26).
    document.activeElement?.blur?.();
    Object.assign(F, { menuMon: false, monedas: true, buscaMon: false, qMon: '' });
    repintaHoja(hojaGasto(grupoActual(), F));
    $('#f-monedas')?.scrollIntoView({ block: 'nearest', behavior: sinMovimiento.matches ? 'auto' : 'smooth' });
  },
  // La lupa abre el buscador y saca el teclado, dentro del mismo toque (si no, el iPhone no lo saca). La X lo cierra.
  'f-mon-busca': () => {
    Object.assign(F, { buscaMon: true, qMon: '' });
    $('#f-monedas').outerHTML = listaMonedas(grupoActual(), F);
    $('#f-qmon')?.focus();
  },
  'f-mon-cierra': () => {
    Object.assign(F, { buscaMon: false, qMon: '' });
    $('#f-monedas').outerHTML = listaMonedas(grupoActual(), F);
  },
  'aj-mon-busca': () => {
    $('#aj-monedas').outerHTML = cajaTuMoneda(true);
    $('#aj-qmon')?.focus();
  },
  'aj-mon-cierra': () => { $('#aj-monedas').outerHTML = cajaTuMoneda(false); },
  'fmoneda-es': (v) => eligeMoneda(v),
  fcambio: () => {
    leeGasto();
    F.editaCambio = true;
    repintaHoja(hojaGasto(grupoActual(), F));
    const i = $('#f-cambio-in');
    if (i) { i.focus(); i.select(); }
  },
  fpaga: (v) => {
    leeGasto();
    F.pagador = v;
    repintaHoja(hojaGasto(grupoActual(), F));
  },
  // Cada persona se quita o se pone; "Todos" desmarca a todos si lo estaban y, si no, los marca (SPEC 3.3).
  fparte: (v) => {
    leeGasto();
    const g = grupoActual();
    const ids = g.miembros.map((m) => m.id);
    if (v === 'todos') F.participantes = alternaTodos(ids, F.participantes);
    else {
      const dentro = F.participantes.includes(v);
      F.participantes = ids.filter((id) => (id === v ? !dentro : F.participantes.includes(id)));
    }
    for (const id of Object.keys(F.fijos)) if (!F.participantes.includes(id)) delete F.fijos[id]; // quien sale pierde lo escrito
    repintaHoja(hojaGasto(g, F));
  },
  // Importes a mano (SPEC 3.3): abre una casilla por persona; al cerrarlo se borra lo escrito.
  fmano: () => {
    leeGasto();
    F.aMano = !F.aMano;
    if (!F.aMano) F.fijos = {};
    repintaHoja(hojaGasto(grupoActual(), F));
    // Sin teclado (SPEC 3.3): se ven todas las casillas y el teclado sale al tocar la de la persona que se quiere cambiar.
    if (document.activeElement instanceof HTMLElement && hoja.contains(document.activeElement)) document.activeElement.blur();
  },
  fcat: (v) => {
    leeGasto();
    F.categoria = v;
    F.escribe = false;
    repintaHoja(hojaGasto(grupoActual(), F));
  },
  // Escribir una categoría a mano (SPEC 3.3): abre el campo; "Añadir" la elige y la guarda en el grupo al guardar el gasto.
  'fcat-escribe': () => {
    leeGasto();
    F.escribe = true;
    repintaHoja(hojaGasto(grupoActual(), F));
    $('#f-cat-nueva')?.focus({ preventScroll: true });
  },
  'fcat-anade': () => {
    leeGasto();
    const campo = $('#f-cat-nueva');
    const g = grupoActual();
    const fijas = Object.entries(CATS).map(([id, c]) => ({ id, n: c.n }));
    const r = buscaOAnade(propiasDe(g, F), campo?.value ?? '', A.idPropia(), fijas);
    if ('error' in r) {
      if (r.error === 'vacio') { campo?.focus(); return aviso(txt('Escribe el nombre de la categoría')); }
      return aviso(txt('El grupo ya tiene 5 categorías propias'));
    }
    if (r.nueva) F.nueva = r.propias[r.propias.length - 1];
    Object.assign(F, { categoria: r.id, escribe: false, cat: false });
    repintaHoja(hojaGasto(g, F));
  },
  // Foto del ticket (SPEC 3.3): verla en grande o quitarla. Elegirla va por el evento `change` del selector.
  'fticket-camara': () => abreCamara(eligeTicket),
  'fticket-ver': () => F?.ticketUrl && abreVisor(F.ticketUrl),
  'fticket-quita': () => {
    if (!F) return;
    Object.assign(F, { ticket: null, ticketUrl: null, subiendo: false, subida: null, tk: null });
    Mv.olvidaLectura();
    repintaFoto();
    lineasTicket.pintaFila();
  },
  'ver-ticket': (v) => {
    const x = grupoActual()?.gastos.find((y) => y.id === v);
    if (x?.ticket) T.urlDe(x.ticket).then(abreVisor, () => aviso(txt('La foto no se puede abrir ahora')));
  },
  guardar: () => {
    leeGasto();
    // Si la foto aún se está subiendo, se espera y se guarda después (SPEC 3.3).
    if (F.subida) {
      const f = F;
      const b = $('#hoja [data-a="guardar"]');
      if (b) { b.disabled = true; b.textContent = txt('Subiendo foto…'); }
      f.subida.then(() => F === f && acciones.guardar(), () => { if (b?.isConnected) { b.disabled = false; b.textContent = txt('Guardar'); } });
      return;
    }
    if (F.moneda && !(F.cambio > 0)) return aviso(txt('Escribe el cambio'));
    const importe = importeDe(F);
    if (!importe) return aviso(txt('Pon un importe'));
    if (importe > IMPORTE_POSIBLE) return aviso(txt('El importe es demasiado grande'));
    if (!F.participantes.length) return aviso(txt('Elige al menos una persona'));
    if (casillaRara(F)) return aviso(txt('No se entiende el importe de {nombre}', { nombre: A.quien(grupoActual(), casillaRara(F)) }));
    const c = cuadreDe(F);
    if (c.error) return aviso(textoCuadre(grupoActual(), F).texto);
    const { id, pagador, participantes, categoria } = F;
    // Con el panel abierto puede haber llegado un cambio de otra persona: no se pisa sin que se vea.
    const otro = id && A.cambiadoDesde(V.gid, id, F.visto);
    if (otro === 'eliminado') {
      cierraHoja();
      refresca(false);
      return aviso(txt('Otra persona acaba de eliminar este gasto'));
    }
    if (otro) {
      refresca(false);
      acciones.editar(id);
      return aviso(txt('Otra persona acaba de cambiar este gasto. Míralo y guarda otra vez.'));
    }
    if (!id && F.pendiente && A.yaApuntado(V.gid, F.pendiente.regla, F.pendiente.fecha)) {
      cierraHoja();
      refresca(false);
      return aviso(txt('Ya lo ha apuntado otra persona'));
    }
    // En otra moneda, lo escrito a mano se pasa a la del grupo sin perder céntimos; el original se guarda tal cual (SPEC 3.26).
    const aMano = Object.keys(c.fijos ?? {}).length > 0;
    const fijos = F.moneda && aMano ? convierteFijos(c.fijos, F.cambio, importe, !c.libres.length || !c.resto) : c.fijos;
    const original = F.moneda ? { moneda: F.moneda, importe: aCentimos(F.importe), cambio: F.cambio, fecha: F.fechaCambio === 'mano' ? null : F.fechaCambio, ...(aMano ? { fijos: c.fijos } : {}) } : null;
    const datos = { concepto: F.concepto.trim() || txt('Gasto sin nombre'), importe, pagador, participantes, fijos, categoria, ticket: F.ticket ?? null, nueva: F.nueva ?? null, original, porLineas: F.rep ? null : lineasTicket.paraGuardar(), fecha: F.fecha ?? undefined, ciudad: ciudadParaGuardar(F) };
    // Sin tocar las cuentas (solo el concepto, quién pagó, el día…) se quedan como estaban: pasarlas otra vez al cambio podría mover un céntimo.
    const era = id && F.cuentas === cuentasDe(F) ? grupoActual().gastos.find((y) => y.id === id) : null;
    if (era) Object.assign(datos, { importe: era.importe, fijos: era.fijos ?? null, original: era.original ?? null });
    if (!id) anotaUsada(V.gid, monedaPanel(F));
    // Un gasto nuevo lleva a lo alto de la lista y entra solo su fila (revelaAlDeslizar). Repetir la
    // entrada de toda la pantalla mientras se cierra el panel y baja el teclado daba tirones.
    const otraPestana = !id && V.pestana !== 'gastos';
    F.guardado = true;
    if (id) U.anota('gasto-edita');
    else U.anota('gasto-guarda', '', U.tramoTiempo(Date.now() - F.t0));
    if (Object.keys(c.fijos ?? {}).length) U.anota('importes-mano');
    if (!id && categoria !== 'ia') U.anota('categoria-cambia');
    if (!id) {
      Object.assign(V, { pestana: 'gastos' });
      const sc = $(`#v-${V.vista} .scroll`);
      if (sc) sc.scrollTop = 0;
    }
    const { rep, pendiente } = F;
    const dia = F.fecha && diaMes(F.fecha);
    let x = null;
    cambia(id ? txt('Gasto actualizado') : rep ? txt('Gasto fijo guardado') : dia ? txt('Guardado · {dia}', { dia }) : txt('Gasto guardado'), () => {
      if (!id && rep) A.creaRepetido(V.gid, datos, rep);
      else if (!id && pendiente) A.apuntaPendiente(V.gid, pendiente.regla, pendiente.fecha, datos);
      else x = A.guardaGasto(V.gid, datos, id);
      if (!id && !A.ajuste('primerGasto')) A.ponAjuste('primerGasto', true);
    }, { anim: otraPestana });
    // Con otro día no queda el primero de la lista: se baja hasta él.
    if (!id && !dia && x) buscaCiudad(V.gid, x.id);
    if (!id && dia && x) $(`#lista .row[data-v="${CSS.escape(x.id)}"]`)?.scrollIntoView({ block: 'center' });
  },
  // Gastos que se repiten (grupos Casa): la fila «Se repite» de Nuevo gasto y los fijos de arriba.
  frepite: (v) => {
    leeGasto();
    F.rep = v === 'si' ? { ...reglaPorDefecto(hoy()), variable: esVariable(F.concepto.trim()) } : null;
    if (F.rep) F.fecha = null; // el día lo pone la regla (SPEC 3.3)
    pintaRepite();
    $('#f-fecha')?.remove();
    $('#hoja .chips-importe')?.insertAdjacentHTML('beforeend', chipFecha(F));
  },
  'nuevo-fijo': (v) => {
    acciones.nuevo();
    Object.assign(F, { concepto: v, rep: { ...reglaPorDefecto(hoy()), variable: esVariable(v) } });
    repintaHoja(hojaGasto(grupoActual(), F));
  },
  'fijo-apunta': (v) => {
    const r = grupoActual().repetidos?.find((x) => x.id === v);
    const fecha = r && A.pendienteDe(r);
    if (!fecha) return;
    acciones.nuevo();
    Object.assign(F, { concepto: r.concepto, pagador: r.pagador, participantes: [...r.participantes], categoria: r.categoria, pendiente: { regla: r.id, fecha } });
    // Quien tiene su parte puesta a mano la conserva; si la tienen todos, el importe nuevo no cuadraría.
    if (r.fijos && r.participantes.some((p) => !(p in r.fijos))) Object.assign(F, { aMano: true, fijos: Object.fromEntries(Object.entries(r.fijos).map(([id, c]) => [id, aCasilla(c)])) });
    repintaHoja(hojaGasto(grupoActual(), F));
  },
  // Desde el aviso de un fijo que espera su importe: si no, no habría forma de quitarlo sin apuntarlo antes.
  'fijo-cambia': (v) => {
    F = null;
    acciones.fijo(v);
  },
  fijo: (v) => {
    const g = grupoActual();
    const r = g.repetidos?.find((x) => x.id === v);
    if (!r) return;
    R = { id: r.id, concepto: r.concepto, cada: r.cada, unidad: r.unidad, dia: r.dia, variable: r.variable, importe: r.importe ? aTeclado(r.importe) : '', pagador: r.pagador };
    abreHoja(hojaFijo(g, R));
  },
  'fijo-guardar': () => {
    leeFijo();
    const importe = R.variable ? 0 : aCentimos(importeEscrito(R.importe)); // vale con punto o con coma
    if (!R.variable && !importe) return aviso(txt('Pon un importe'));
    // El que ya tenía se respeta: apuntado en otra moneda, en la del Triki puede pasar del máximo.
    const moneda = A.monedaDe(grupoActual());
    if (importe > importeMaximo(moneda) && importe !== grupoActual().repetidos?.find((x) => x.id === R.id)?.importe) return avisaMaximo(moneda);
    const { id, cada, unidad, dia, variable, pagador } = R;
    cambia(txt('Gasto fijo cambiado'), () => A.cambiaRepetido(V.gid, id, { cada, unidad, dia, variable, pagador, ...(variable ? {} : { importe }) }));
  },
  'fijo-quitar': () => cambia(txt('Ya no se repite'), () => A.quitaRepetido(V.gid, R.id)),
  // Gráficas: el desglose de una categoría (SPEC 3.8).
  categoria: (v) => {
    const g = grupoActual();
    abreHoja(hojaCategoria(g, A.cuentas(g), v));
  },
  // La ciudad de un gasto (SPEC 3.35): las del viaje, a un toque; las demás, con el buscador.
  'ciudad-abre': (v) => {
    const ds = A.destinosDe(grupoActual());
    CI = { id: v, pais: ds.length === 1 ? ds[0] : '', ciudad: '', donde: true, qPais: '', obliga: true };
    muestraHoja(panelCiudad());
    cargaCiudades().then(() => CI?.id === v && $('#lg-ciudades') && ($('#lg-ciudades').innerHTML = chipsCiudades(CI)), () => {});
  },
  'ciudad-es': (v) => {
    const g = grupoActual(), x = CI && A.cuentas(g).vivos.find((y) => y.id === CI.id);
    const c = x && [x.lugar, ...ciudadesPorFecha(x.fecha, A.cuentas(g).vivos)].find((l) => l && clave(l) === v);
    if (c) cambiaCiudad(c);
  },
  'ciudad-ok': () => CI?.pais && CI.ciudad.trim() && cambiaCiudad({ pais: CI.pais, ciudad: CI.ciudad.trim().slice(0, 40) }),
  'ciudad-quita': () => CI && cambiaCiudad(null),
  detalle: (v) => {
    const g = grupoActual();
    const x = g.gastos.find((y) => y.id === v);
    if (!x || x.saldada) return; // una deuda saldada no tiene detalle ni se edita (SPEC 3.5)
    muestraHoja(hojaDetalle(g, A.cuentas(g), x));
    if (x.ticket) pintaMiniatura(x);
  },
  // Eliminar pide una segunda comprobación; después sigue pudiéndose deshacer.
  eliminar: (v) => {
    const g = grupoActual();
    muestraHoja(hojaEliminar(g, g.gastos.find((x) => x.id === v)));
  },
  'eliminar-si': (v) => cambia(txt('Gasto eliminado'), () => A.eliminaGasto(V.gid, v)),
  restaurar: (v) => A.deOtraMoneda(grupoActual(), grupoActual().gastos.find((x) => x.id === v)) ? aviso(txt('No se puede restaurar: el grupo tenía otra moneda')) : cambia(txt('Gasto restaurado'), () => A.restauraGasto(V.gid, v)),

  // Revisiones (SPEC 3.6): una edición se aprueba o se vuelve a como estaba; las peticiones antiguas se aceptan o se dejan.
  aprobar: (v) => {
    if (!puedeRevisar(v)) return aviso(txt('La tiene que revisar otra persona'));
    U.anota('revision', '', 'aprobar');
    cambia(txt('Edición aprobada'), () => A.apruebaEdicion(V.gid, v), { cerrar: false });
  },
  'como-estaba': (v) => {
    if (!puedeRevisar(v)) return aviso(txt('La tiene que revisar otra persona'));
    U.anota('revision', '', 'como-estaba');
    cambia(txt('Ha vuelto a como estaba'), () => A.deshaceEdicion(V.gid, v), { cerrar: false });
  },
  aceptar: (v) => {
    const x = grupoActual().gastos.find((y) => y.id === v);
    if (x?.revision?.autor === grupoActual().yo) return aviso(txt('La tiene que aceptar otra persona'));
    const iguales = x && A.propuesta(x).sinFijos; // los importes a mano ya no caben (SPEC 5, 2c)
    cambia(iguales ? txt('Cambio aplicado. Ahora se reparte a partes iguales') : txt('Cambio aplicado'), () => A.aceptaCambio(V.gid, v));
  },
  dejar: (v) => {
    const mia = grupoActual().gastos.find((y) => y.id === v)?.revision?.autor === grupoActual().yo;
    cambia(mia ? txt('Petición retirada') : txt('Revisión cerrada'), () => A.cierraRevision(V.gid, v));
  },

  // Común
  cerrar: () => !panelFijo() && cierraPanel(),
  deshacer: () => {
    if (!fotoDeshacer) return;
    if (typeof fotoDeshacer === 'function') {
      fotoDeshacer();
      return aviso(txt('Deshecho'));
    }
    U.anota('deshacer');
    // Si otra persona ha cambiado el grupo mientras el aviso estaba a la vista, no se deshace: se perdería lo suyo.
    const entero = A.restaura(fotoDeshacer);
    refresca(false);
    aviso(entero ? txt('Deshecho') : txt('No se puede deshacer: el grupo acaba de cambiar'));
  },
};
// La ruleta (24/12/2026): quién paga la próxima o quién invita. Lleva sus propias acciones (`ruleta` y `ru-…`).
Object.assign(acciones, creaRuleta({
  hoja, muestraHoja, cierraHoja, haptico, aviso, grupo: grupoActual,
  quieto: () => sinMovimiento.matches,
  abierta: () => app.classList.contains('hoja'),
  /** Nuevo gasto con quien ha salido ya puesto: si invita, es solo suyo. */
  apunta: (quien, invita) => {
    cierraHoja();
    acciones.nuevo();
    F.pagador = quien;
    if (invita) F.participantes = [quien];
    repintaHoja(hojaGasto(grupoActual(), F));
  },
}));

// Novedades y dudas (SPEC 3.48).
Object.assign(acciones, creaNovedades({
  pantalla: $('#v-novedades'),
  boton: () => $('#v-inicio [data-a="novedades"]'),
  entra: () => ir({ vista: 'novedades', gid: null, deNovedades: null }),
  mueveSelector,
  quieto: () => sinMovimiento.matches,
  abreEjemplo: (gid, tipo) => {
    abreGrupo(gid, 'gastos', true);
    // Cuando el Triki ya está en su sitio, el panel del que habla la duda.
    setTimeout(() => {
      if (V.vista !== 'grupo' || V.gid !== gid || app.classList.contains('hoja')) return;
      if (tipo === 'viaje') acciones.opciones();
      else if (tipo === 'plan') acciones.ruleta();
      else {
        acciones.nuevo();
        acciones.frepite('si');
      }
    }, sinMovimiento.matches ? 250 : 450);
  },
}));

// Repartir el ticket por líneas (SPEC 3.30).
const lineasTicket = ticketPorLineas({
  gasto: () => F, grupo: grupoActual, hoja, leeGasto, aviso,
  pintaGasto: () => (hoja.innerHTML = hojaGasto(grupoActual(), F)),
  quitaAviso,
  quieto: () => sinMovimiento.matches,
  alLeer: () => Mv.preparaLectura(),
});
Object.assign(acciones, lineasTicket.acciones);

/** ¿Ha llegado de golpe? Pegar, soltar o dictar mete varias letras; teclear, una. Solo lo primero puede traer puntos de miles. */
const dePegar = (ev) => ['insertFromPaste', 'insertFromDrop', 'insertReplacementText'].includes(ev.inputType) || (ev.inputType === 'insertText' && (ev.data?.length ?? 1) > 1);

/** Una edición en revisión la revisa cualquiera menos quien la hizo (SPEC 3.6). */
function puedeRevisar(id) {
  const g = grupoActual();
  const r = g?.gastos.find((y) => y.id === id)?.revision;
  return r?.tipo === 'edicion' && r.autor !== g.yo;
}

// Microanimaciones: envuelven las acciones de arriba (ui/movimiento.js).
Mv.enciende({ acciones, A, V, F: () => F, app, hoja, haptico, ocupado: () => ocupado, pendiente: (g) => A.nube().activa && !A.esEjemplo(g) && !!(g.sucio || g.v == null) });

// ---------- Eventos ----------

let gesto = null;
let reciénDeslizado = false;

document.addEventListener('click', (ev) => {
  if (reciénDeslizado || performance.now() - reciénArrastrado < 400) return;
  if (cierraSinAbrir) return void (cierraSinAbrir = false);
  const b = ev.target.closest?.('[data-a]');
  // El panel también se cierra tocando su asa y, en el ordenador, fuera de la columna de la app. Con Nuevo gasto casi no queda
  // fondo que tocar: el dedo que iba a él caía en el asa, se quitaba el teclado y el panel seguía ahí (22/12/2026).
  if (!b && app.classList.contains('hoja') && !panelFijo() && ev.target.isConnected && (ev.target.closest('.grab') || !app.contains(ev.target))) return haptico(), cierraPanel();
  if (!b || !acciones[b.dataset.a]) return;
  // Un panel que se abre al levantar el dedo (el de un país del mapa) recibía en su fondo el clic de ese mismo toque y se cerraba.
  if (b.id === 'sombra' && performance.now() - abierta < 350) return;
  // Un panel que ya se está cerrando no atiende más toques: el segundo de un toque doble no repite la acción.
  if (hoja.contains(b) && !app.classList.contains('hoja')) return;
  haptico();
  acciones[b.dataset.a](b.dataset.v, b);
});

document.addEventListener('input', (ev) => ev.target.id === 'mn-q' && buscaMapa(ev.target.value));

// La barra inferior encoge al bajar por la pantalla y vuelve al subir o al llegar arriba (DESIGN_SYSTEM, Nav).
// El scroll no burbujea: se escucha en captura. Un margen evita que baile con movimientos mínimos.
let ultimoScroll = 0;
document.addEventListener('scroll', (ev) => {
  const sc = ev.target;
  if (!sc.classList?.contains('con-nav')) return;
  const y = sc.scrollTop, d = y - ultimoScroll;
  if (Math.abs(d) < 6 && y > 24) return;
  ultimoScroll = y;
  const alFinal = y + sc.clientHeight >= sc.scrollHeight - 2; // el rebote del final no cuenta como subir
  if (y <= 24 || (d < 0 && !alFinal)) app.classList.remove('nav-compacta');
  else if (d > 0) app.classList.add('nav-compacta');
}, { capture: true, passive: true });

/** La foto de perfil elegida en Ajustes (SPEC 3.24): se recorta, se sube y se pone en todos los grupos. */
async function eligeFotoPerfil(archivo) {
  const perfil = AV;
  if (!perfil) return;
  perfil.subiendo = true;
  pintaAvatar();
  try {
    await P.ponFoto(archivo);
    perfil.foto = P.miFoto();
    aviso(txt('Foto puesta en todos tus Trikis'));
  } catch (e) {
    aviso(e?.alLeer ? txt('No se ha podido leer la foto') : txt('No se ha podido subir la foto. Prueba otra vez'));
  } finally {
    perfil.subiendo = false;
    if (AV === perfil && AV.donde === 'ajustes' && app.classList.contains('hoja')) pintaAvatar();
    else refresca(false);
  }
}

// Foto de perfil elegida en el selector del móvil (SPEC 3.24).
document.addEventListener('change', (ev) => {
  if (ev.target.id !== 'aj-foto-in') return;
  const archivo = ev.target.files?.[0];
  ev.target.value = '';
  if (archivo) eligeFotoPerfil(archivo);
});

// Desplegables de los gastos que se repiten (grupos Casa).
document.addEventListener('change', (ev) => {
  const el = ev.target;
  if (!(el instanceof HTMLSelectElement)) return;
  const v = el.parentElement?.querySelector('.dd-v');
  if (v) v.textContent = el.selectedOptions[0]?.textContent ?? '';
  if (el.id.startsWith('f-rep-') && F?.rep) {
    cambiaCada(F.rep, 'f-rep', el);
    pintaRepite();
    $(`#${el.id}`)?.focus({ preventScroll: true });
  } else if (el.id.startsWith('fj-') && R) {
    leeFijo();
    cambiaCada(R, 'fj', el);
    const sc = hoja.scrollTop;
    repintaHoja(hojaFijo(grupoActual(), R));
    hoja.scrollTop = sc;
  }
});

// CSV de Splitwise elegido para traer un grupo.
document.addEventListener('change', async (ev) => {
  if (ev.target.id !== 'imp-csv') return;
  const archivo = ev.target.files?.[0];
  ev.target.value = '';
  if (!archivo) return;
  if (archivo.size > 5_000_000) return pintaImportar({ paso: 'elige', tricount: hayTricount(), error: txt('Ese fichero es demasiado grande') });
  try {
    muestraBorrador(deSplitwise(textoDe(await archivo.arrayBuffer()), nombreDeFichero(archivo.name)));
  } catch (e) {
    pintaImportar({ paso: 'elige', tricount: hayTricount(), error: sinMoneda(e) ?? txt('Ese fichero no parece un CSV de Splitwise. Expórtalo desde el grupo, en Splitwise.') });
  }
});

// Foto del ticket elegida en el selector del móvil (SPEC 3.3).
document.addEventListener('change', (ev) => {
  if (ev.target.id !== 'f-ticket-in') return;
  const archivo = ev.target.files?.[0];
  ev.target.value = '';
  if (!archivo) return;
  cierraCamara(); // «Elegir foto», desde la cámara de la app
  eligeTicket(archivo);
});

document.addEventListener('input', (ev) => {
  if (ev.target.id === 'sug-texto') {
    sugerencia = ev.target.value;
    $('#hoja [data-a="sugiere-envia"]').disabled = sugerencia.trim().length < LARGO_SUGERENCIA[0];
  } else if (ev.target.id === 'ng-nombre' && G) {
    leeGrupoNuevo();
    $('#ng-cara').innerHTML = caraGrupo(G);
    quitaFalta(ev.target);
    if (sigueAlNombre()) $('#ng-extra').outerHTML = chipsDestinosMoneda(G, misPaises());
  } else if (ev.target.id === 'dt-q' && (G ?? ED ?? M)) {
    const L = G ?? ED ?? M;
    L.qPais = ev.target.value;
    $('#dt-paises').innerHTML = chipsDestinos(L, misPaises());
  } else if (ev.target.id === 'imp-nombre' && M) {
    if (sigueAlNombre(M, ev.target.value)) repintaPaisesImportar();
  } else if (ev.target.id === 'ng-yo' && G) {
    leeGrupoNuevo();
    $('#ng-cara-yo').innerHTML = caraTuya(G, AV);
    quitaFalta(ev.target);
  } else if (ev.target.id === 'ng-persona') {
    const vacio = !ev.target.value.trim();
    $('#ng-anade').hidden = vacio;
    $('#ng-cierra').hidden = !vacio;
  } else if (ev.target.id === 'gm-q' && (G ?? ED)) {
    const L = G ?? ED;
    L.qMonG = ev.target.value;
    const l = $('#gm-lista');
    if (l) l.innerHTML = chipsMonedaGrupo(L);
  } else if (ev.target.id === 'lg-pais' && elLugar()) {
    // Al escribir se busca otro país: el elegido y su ciudad dejan de valer hasta tocar uno de la lista.
    Object.assign(elLugar(), { pais: '', ciudad: '', qPais: ev.target.value });
    $('#lg-resto').innerHTML = restoLugar(elLugar(), misPaises());
    if (CM) $('#hoja [data-a="camino-anade-ok"]')?.remove();
    if (CI) $('#gc-pie').innerHTML = '';
  } else if (ev.target.id === 'lg-ciudad' && elLugar()) {
    elLugar().ciudad = ev.target.value;
    $('#lg-ciudades').innerHTML = chipsCiudades(elLugar());
    if (CM) pintaBotonAnade();
    if (CI) $('#gc-pie').innerHTML = botonCiudad(CI);
  } else if (ev.target.id === 'f-concepto') {
    F.concepto = ev.target.value;
    if (F.categoria === 'ia') Mv.categoria(() => ($('#f-cat').outerHTML = botonCategoria(grupoActual(), F)), Object.values(CATS).map((c) => c.d));
  } else if (ev.target.id === 'f-importe-in' && F) {
    escribeImporte(ev.target, dePegar(ev));
  } else if (ev.target.id === 'f-qmon' && F) {
    F.qMon = ev.target.value;
    const l = $('#f-monedas .mon-lista');
    if (l) l.innerHTML = filasMonedas(grupoActual(), F);
  } else if (ev.target.id === 'aj-qmon') {
    const l = $('#aj-monedas .mon-lista');
    if (l) l.innerHTML = listaTuMoneda(ev.target.value);
  } else if (ev.target.id === 'f-cambio-in' && F) {
    F.cambio = leeCambio(ev.target.value, cambioEntre(F.moneda, monedaActiva(), guardados()?.tabla));
    F.fechaCambio = 'mano';
    pintaTrasImporte();
  } else if (ev.target.dataset.fijo && F) {
    const { fijo } = ev.target.dataset, pegado = dePegar(ev);
    if (avisaImporteRaro(ev.target.value, pegado) && pegado) ev.target.value = F.fijos[fijo] ?? '';
    F.fijos[fijo] = ev.target.value;
    pintaCuadre();
    lineasTicket.pintaFila();
  }
});

// El campo del importe es invisible (se ve la cifra grande de encima): si el cursor queda donde se ha tocado, borrar
// quita otra cifra o ninguna, sin que se sepa por qué. Va siempre detrás de la última (SPEC 3.3).
function cursorAlFinal() {
  const c = document.activeElement;
  if (c?.id !== 'f-importe-in') return;
  const n = c.value.length;
  if (c.selectionStart === c.selectionEnd && c.selectionEnd !== n) c.setSelectionRange(n, n);
}
for (const e of ['selectionchange', 'focusin', 'click', 'keyup']) document.addEventListener(e, cursorAlFinal);

const AL_PULSAR_INTRO = { 'tk-u': 'tk-vale', 'tk-n': 'tk-vale', 'tk-c': 'tk-vale', 'f-cat-nueva': 'fcat-anade', 'f-importe-in': 'a-concepto', 'f-cambio-in': 'a-concepto', 'f-concepto': 'guardar', 'ng-persona': 'anadir-persona', 'ng-nombre': 'ng-siguiente', 'eg-nombre': 'guardar-grupo', 'un-enlace': 'entrar-enlace', 'q-nombre': 'soy-nuevo', 'lg-ciudad': 'ciudad-ok', 'ac-correo': 'entrar-correo', 'ac-clave': 'entrar-correo', 'aj-nombre': 'aj-nombre', 'aj-clave': 'cambiar-clave' };
/** Cierra lo que haya delante de la pantalla, empezando por lo de más arriba. Devuelve si había algo. */
function cierraLoDeDelante() {
  const leyendo = document.querySelector('.lt-gl, .lt-foto'); // la animación al leer un ticket: se salta, como al tocarla (SPEC 3.49)
  if (leyendo) leyendo.click();
  else if (camaraAbierta()) cierraCamara();
  else if (visorAbierto()) cierraVisor();
  else if (GU) cierraGuia();
  else if (document.querySelector('#menu-mas')) pintaMenuMas(false);
  else if (document.getElementById('menu-filtro')) pintaFiltro(false);
  else if (F?.menuFecha) acciones['ffecha-abre']();
  else if (F?.menuMon) {
    F.menuMon = false;
    pintaMenuMoneda();
  } else if (catalogo.abierto()) catalogo.vuelve();
  else if (app.classList.contains('hoja')) cierraPanel();
  else return V.vista === 'inicio' && !!document.querySelector('.view.on #mapa') && atrasEnMapa() === true;
  return true;
}

// «Volver» en la app de Android, con el botón o con el gesto (android/, MainActivity.kt): cierra lo de delante o va a la pantalla de
// antes. Devuelve si ha hecho algo; en Inicio no queda nada detrás y la app se quita de en medio.
if (esAppAndroid) {
  window.__trikiVolver = () => {
    if (cierraLoDeDelante()) return true;
    if (V.vista === 'inicio' || (!profundidad && !padre())) return false;
    bordeTocado = 0; // aquí no hay navegador que anime el cambio: que lo haga la app
    atras();
    return true;
  };
}

document.addEventListener('keydown', (ev) => {
  if (ev.key === 'Escape' && cierraLoDeDelante()) return;
  if (ev.key !== 'Enter' || ev.isComposing) return;
  if (ev.target.id === 'q') return ev.target.blur();
  const accion = AL_PULSAR_INTRO[ev.target.id];
  if (accion) {
    ev.preventDefault();
    acciones[accion]();
  }
});

// Deslizar una fila de gasto: a la izquierda elimina, a la derecha edita.
// Deslizar una tarjeta de grupo en Inicio: solo a la izquierda, archiva o desarchiva (SPEC 3.1).
document.addEventListener('pointerdown', (ev) => {
  if (variosDedos()) return anulaGesto(); // con dos dedos no se desliza nada (pellizcar, la mano que roza)
  // El menú del + de Inicio se cierra al tocar fuera de él (SPEC 3.1).
  if (document.querySelector('#menu-mas') && !ev.target.closest('#mas')) pintaMenuMas(false);
  if (document.getElementById('menu-filtro') && !ev.target.closest('.ini-menu')) pintaFiltro(false); // y el del filtro (SPEC 3.45)
  // El menú de monedas se cierra al tocar fuera de él (SPEC 3.26).
  if (F?.menuMon && !ev.target.closest('#f-menu-mon, [data-a="fmoneda"]')) {
    F.menuMon = false;
    pintaMenuMoneda();
  }
  // Y la rueda del día (SPEC 3.3), que se queda en el que esté en el centro.
  if (F?.menuFecha && !ev.target.closest('#f-menu-fecha, #f-fecha')) {
    F.menuFecha = false;
    pintaMenuFecha();
    pintaFecha();
    if (!ev.target.closest('.gasto-barra, label, input')) comeToque();
  }
  // Una tarjeta archivada que estaba apartada se cierra al tocar en cualquier sitio que no sean sus botones.
  const abierta = document.querySelector('.tarjeta.abierta');
  cierraSinAbrir = false;
  if (abierta && !ev.target.closest('.botones-tarjeta')) {
    cierraTarjeta(abierta);
    if (abierta.contains(ev.target)) return void (cierraSinAbrir = true); // tocarla la cierra, no abre el grupo
  }
  // Con el editor de una línea del ticket abierto, tocar fuera lo cierra (SPEC 3.30).
  if (lineasTicket.abierto() && hoja.contains(ev.target)) lineasTicket.tocaFuera(ev.target);
  const fila = ev.target.closest('.sw .row, .tarjeta.desliza > .grupo, .tk-sw > .tk-fi');
  if (fila && !(ev.pointerType === 'touch' && volver.suyo(ev.clientX))) gesto = { id: ev.pointerId, fila, grupo: fila.classList.contains('grupo'), linea: fila.classList.contains('tk-fi'), x: ev.clientX, y: ev.clientY, dx: 0, activo: false };
});
document.addEventListener('pointermove', (ev) => {
  if (!gesto || ev.pointerId !== gesto.id) return; // solo sigue al dedo que empezó
  if (variosDedos()) return anulaGesto();
  // Las tarjetas de grupo solo van a la izquierda; las líneas del ticket, solo a la derecha (SPEC 3.1 y 3.30).
  const dx = gesto.grupo ? Math.min(ev.clientX - gesto.x, 0) : gesto.linea ? Math.max(ev.clientX - gesto.x, 0) : ev.clientX - gesto.x;
  const dy = ev.clientY - gesto.y;
  if (!gesto.activo) {
    // Solo cuenta como deslizar si va claramente de lado; si va en diagonal o hacia arriba o abajo, es scroll.
    if (Math.abs(dx) > 12 && Math.abs(dx) > 1.5 * Math.abs(dy)) {
      gesto.activo = true;
      gesto.fila.parentElement.classList.add('mueve');
    }
    else {
      if (Math.abs(dy) > 10) gesto = null;
      return;
    }
  }
  // Sigue al dedo; pasado el tope cede cada vez menos, como una goma.
  const lejos = Math.abs(dx);
  const exceso = lejos - TOPE_GESTO;
  gesto.dx = Math.sign(dx) * (exceso > 0 ? TOPE_GESTO + (exceso * 0.55 * TOPE_GESTO) / (TOPE_GESTO + 0.55 * exceso) : lejos);
  gesto.fila.style.transition = 'none';
  gesto.fila.style.transform = `translateX(${gesto.dx}px)`;
  if (!gesto.linea) Mv.desliza(gesto.fila, gesto.dx, UMBRAL_GESTO);
  const listo = lejos > UMBRAL_GESTO;
  if (listo !== gesto.listo) {
    gesto.listo = listo;
    gesto.fila.parentElement.classList.toggle('listo', listo);
    if (listo) haptico();
  }
});
const esTarjetaGrupo = (fila) => fila.classList.contains('grupo');
let cierraSinAbrir = false;
/** Devuelve a su sitio una tarjeta archivada que se había quedado apartada enseñando sus botones. */
function cierraTarjeta(tarjeta) {
  const fila = tarjeta.querySelector('.grupo');
  tarjeta.classList.remove('abierta');
  fila.style.transition = 'transform var(--t-swipe) var(--ease-out)';
  fila.style.transform = '';
  fila.addEventListener('transitionend', () => tarjeta.classList.remove('mueve'), { once: true });
}
/** Devuelve la fila a su sitio sin archivar, editar ni eliminar: se ha apoyado otro dedo. */
function anulaGesto() {
  if (!gesto) return;
  const { fila, activo } = gesto;
  gesto = null;
  if (!activo) return;
  reciénDeslizado = true;
  setTimeout(() => (reciénDeslizado = false), 60);
  fila.style.transition = 'transform var(--t-swipe) var(--ease-out)';
  fila.style.transform = '';
  fila.parentElement.classList.remove('listo');
  fila.addEventListener('transitionend', () => fila.parentElement?.classList.remove('mueve'), { once: true });
}
function sueltaGesto(ev) {
  if (!gesto || ev.pointerId !== gesto.id) return;
  const { fila, dx, activo } = gesto;
  gesto = null;
  if (!activo) return;
  reciénDeslizado = true;
  setTimeout(() => (reciénDeslizado = false), 60);
  fila.style.transition = 'transform var(--t-swipe) var(--ease-out)';
  fila.style.transform = '';
  fila.parentElement.classList.remove('listo');
  if (esTarjetaGrupo(fila) || fila.classList.contains('tk-fi')) fila.addEventListener('transitionend', () => fila.parentElement?.classList.remove('mueve'), { once: true });
  if (Math.abs(dx) <= UMBRAL_GESTO) return;
  if (esTarjetaGrupo(fila)) {
    const hecho = fila.classList.contains('archivado') ? 'desarchivarHecho' : 'archivarHecho';
    if (!A.ajuste(hecho)) A.ponAjuste(hecho, true);
    if (!fila.classList.contains('archivado')) return acciones['archivar-inicio'](fila.dataset.v);
    // Archivada: se queda apartada lo justo para enseñar sus botones (SPEC 3.1).
    const tarjeta = fila.parentElement;
    tarjeta.classList.add('abierta', 'mueve');
    fila.style.transform = `translateX(-${asoma(tarjeta.querySelector('.hint'))})`;
    // Si sus botones quedan debajo del +, la lista sube lo justo para que se vean enteros (el + tapaba «Eliminar»).
    const mas = document.querySelector('#mas .fab')?.getBoundingClientRect(), c = tarjeta.getBoundingClientRect(), sc = tarjeta.closest('.scroll');
    if (mas && sc && c.bottom > mas.top - 8 && c.top < mas.bottom && c.right > mas.left) sc.scrollBy({ top: c.bottom - mas.top + 8, behavior: sinMovimiento.matches ? 'instant' : 'smooth' });
    return;
  }
  if (fila.classList.contains('tk-fi')) return acciones['tk-fuera'](fila.dataset.v); // línea del ticket: ya pagada aparte, o vuelve
  if (!A.ajuste('gestoVisto')) A.ponAjuste('gestoVisto', true);
  U.anota('desliza', '', dx < 0 ? 'eliminar' : 'editar');
  acciones[dx < 0 ? 'eliminar' : 'editar'](fila.dataset.v);
}
document.addEventListener('pointerup', sueltaGesto);
// Si el sistema interrumpe el toque, no se hace nada: la fila vuelve a su sitio.
document.addEventListener('pointercancel', (ev) => gesto && ev.pointerId === gesto.id && anulaGesto());

// ---------- Arranque ----------

// Parámetros de prueba: ?demo=1 carga el grupo de ejemplo, ?demo=invitado lo abre como quien llega
// por enlace, ?reiniciar=1 borra todo. ?g=<código> es el enlace de invitación.
const parametros = new URLSearchParams(location.search);
// Borrar todo solo funciona en local: un enlace publicado no puede vaciar los datos de nadie.
const enLocal = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
if (enLocal && parametros.has('reiniciar')) A.borraTodo();
const demo = parametros.has('demo') ? A.cargaDemo({ invitado: parametros.get('demo') === 'invitado' }) : null;
// Quien tenía un ejemplo antiguo (Lisboa, o la India de 10 días) pasa al actual: son datos inventados, no se pierde nada.
if (!demo) A.renuevaEjemplo();
A.estrenaAvatar();
const codigo = parametros.get('g');
if (codigo && parametros.has('mapa')) mapaTrasEntrar = codigo;
// Quien llega por una invitación al navegador del iPhone y ya tiene la app puede seguir en ella (SPEC 3.47).
if (codigo && esIOS && !instalada()) {
  $('#franja').innerHTML = pintaFranja(codigo, parametros.has('mapa'));
  document.documentElement.classList.add('con-franja');
}
// Estadísticas de uso anónimas (SPEC 3.17): sin quién ni grupo, y nada guardado en el dispositivo.
// No cuentan el grupo de ejemplo ni la app en local (salvo ?uso=1, para probarlo).
const cuentaEnLocal = enLocal && parametros.has('uso');
U.configura({
  envia: (lote) => N.cuentaUso(lote, VERSION),
  puede: () => N.activa && A.ajuste('uso') !== false && (!enLocal || cuentaEnLocal) && !enEjemplo(),
});
U.anota('abre', '', instalada() ? 'instalada' : 'navegador');
// En cada apertura, sin pantalla: en qué idioma está la app y, en la de iPhone, si se actualiza sola. Con pantalla «ajustes», que se ha cambiado allí.
U.anota('idioma', '', idioma());
if (hayActualizaciones()) U.anota('actualiza', '', A.ajuste('actualiza') !== false ? 'si' : 'no');
document.addEventListener('visibilitychange', () => (document.hidden ? U.pausa() : U.sigue()));
addEventListener('pagehide', () => U.pausa());
setInterval(U.vacia, 30_000);
// Cada error se cuenta con su tipo (una palabra de una lista fija, nunca el mensaje) y la pantalla en la que pasó.
const anotaError = (e) => {
  let donde = '';
  try {
    donde = pantallaUso();
  } catch {
    // si falla al saber la pantalla, se cuenta sin ella
  }
  U.anota('error', donde, tipoError(e));
};
addEventListener('error', (ev) => anotaError(ev.error ?? ev.message));
addEventListener('unhandledrejection', (ev) => anotaError(ev.reason));
// Al volver de Google o de un enlace de correo, la sesión llega en la dirección: no se limpia hasta que la nube la ha leído.
const vuelveDeCuenta = /access_token=|error_description=|[?&#]code=/.test(location.href);
if (!vuelveDeCuenta) history.replaceState({ ...V }, '', location.pathname);
// Primera vez en el dispositivo (SPEC 7): bienvenida con Google, correo o invitado. No a quien ya tiene grupos ni en las pruebas.
const primeraVez = !A.ajuste('accesoVisto') && !demo && !vuelveDeCuenta && !A.grupos().some((g) => !A.esEjemplo(g));
// Los ejemplos son para quien estrena la app: a quien ya la usaba no le aparecen solos (SPEC 3.41).
const estrena = primeraVez || (vuelveDeCuenta && !A.ajuste('accesoVisto'));
if (!demo && A.ajuste('ejemplos') === undefined) A.ponAjuste('ejemplos', estrena ? 'pendiente' : 'no');
if (estrena && A.ajuste('novedades') === undefined) A.ponAjuste('novedades', NOVEDADES); // para quien estrena, nada es «nuevo» (SPEC 3.48)
if (primeraVez) {
  C = { modo: 'entrar', correo: '', primera: true, despues: codigo };
  V.vista = 'acceso';
}
// Animación de entrada (SPEC 3.13): completa la primera vez en este dispositivo, corta las demás.
// Quien lleva su propia palabra en la cabecera la ve también aquí, y siempre completa: se escribe en cada apertura desde cero.
const rotuloIntro = rotuloValido(A.ajuste('rotulo')) ?? undefined; // un ajuste estropeado no puede dejar la entrada puesta
const entrada = intro(document.getElementById('intro'), { completa: !A.ajuste('introVista') || !!rotuloIntro, rotulo: rotuloIntro });
A.ponAjuste('introVista', true);
refresca(true);
if (primeraVez) history.replaceState({ ...V }, '');
else if (codigo) abreCodigo(codigo);
else if (demo) abreGrupo(demo);
else if (parametros.get('abre')) abreAviso(parametros.get('abre'));
// Avisos: el globo se quita al abrir la app; si el permiso se retiró desde el sistema, se apagan.
Av.limpiaGlobo();
document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && Av.limpiaGlobo());
// Al volver de los ajustes del iPhone (SPEC 3.12), el permiso puede haber cambiado: se mira otra vez, y si se fue allí a darlo, se activan los avisos.
document.addEventListener('visibilitychange', async () => {
  if (document.visibilityState !== 'visible' || !(await Av.haCambiado())) return;
  if (vaAAjustes && Av.permiso() === 'granted') await activaAvisos();
  vaAAjustes = false;
  if (V.vista === 'ajustes') refresca();
});
Av.alTocarAviso(abreAviso);
// La ubicación (SPEC 3.35): Ajustes tiene que saber cómo está el permiso, también al volver de los ajustes del iPhone.
const miraUbicacion = async () => {
  const antes = Ub.permiso();
  if ((await Ub.mira()) !== antes && V.vista === 'ajustes') refresca(false);
};
if (Ub.hay) {
  miraUbicacion();
  document.addEventListener('visibilitychange', () => document.visibilityState === 'visible' && miraUbicacion());
}
// App de iPhone que se actualiza sola (SPEC 3.33): le recuerda lo elegido en Ajustes (por defecto, sí).
if (hayActualizaciones()) ponActualizaciones(A.ajuste('actualiza') !== false);
// Toque en un widget de iPhone (SPEC 3.23): 'grupo' abre el grupo, 'saldos' su pestaña Saldos y 'gasto' Nuevo gasto en él.
// Por el mismo camino llega un enlace de invitación (SPEC 3.47).
alAbrirDesdeWidget((gid, accion) => {
  const invitacion = leeInvitacion(gid);
  if (invitacion) return abreInvitacion(invitacion);
  if (!A.grupo(gid)) return;
  cierraHoja();
  abreGrupo(gid, accion === 'saldos' ? 'saldos' : 'gastos');
  if (accion === 'gasto' && V.vista === 'grupo' && V.gid === gid) acciones.nuevo();
});
if (A.ajuste('avisos') && Av.permiso() !== 'granted') A.ponAjuste('avisos', false);
revisaArchivados();
// Primera vez en el navegador de un móvil: guía de instalación. Con un enlace de invitación sale antes de entrar (opción A).
if (parametros.has('guia') || (enMovil && !instalada() && !A.ajuste('guiaVista'))) entrada.then(() => abreGuia(codigo));
// Al acabar la animación de entrada, la ayuda del gesto de archivar (si la guía no la tapa).
entrada.then(() => { if (!GU) ensenaPistas(); });
entrada.then(ofreceAvisosAlAbrir);
// El muñeco que baila encima del nombre, solo en la cuenta que lo lleva: cada vez que la app se abre desde cero y al tocar el nombre.
const sacaMuneco = async () => {
  const listo = () => A.ajuste('muneco') && V.vista === 'inicio' && !tapada();
  if (!listo()) return;
  const m = await import('./features/intro/muneco.js?v=0.9.59').catch(() => null); // sin conexión y sin el fichero: no sale
  const wm = document.querySelector('#v-inicio .wm');
  if (m && wm && listo()) m.baila(wm.closest('.view'), wm);
};
entrada.then(sacaMuneco);
document.addEventListener('click', (ev) => { if (ev.target instanceof Element && ev.target.closest('#v-inicio .wm')) sacaMuneco(); });

// La nube: recupera la sesión, trae los grupos y avisa de los cambios de cuenta.
A.conecta((evento) => {
  // La palabra de la cabecera que lleva la cuenta se recuerda en el móvil, para que salga desde el primer momento y sin conexión.
  const rotulo = N.usuario()?.rotulo ?? null;
  if ((N.usuario() || evento === 'SIGNED_OUT') && rotulo !== (A.ajuste('rotulo') ?? null)) A.ponAjuste('rotulo', rotulo);
  const muneco = !!N.usuario()?.muneco;
  if ((N.usuario() || evento === 'SIGNED_OUT') && muneco !== !!A.ajuste('muneco')) A.ponAjuste('muneco', muneco);
  const cuenta = N.usuario() && !N.usuario().anonimo;
  // Otra sesión en este dispositivo: sus avisos pasan a la sesión nueva.
  // Y si la app cambió de idioma, los avisos también (una vez al abrir; si falla, se reintenta la próxima).
  if (A.ajuste('avisos') && (evento === 'SIGNED_IN' || (evento === 'INITIAL_SESSION' && N.usuario() && Av.idiomaPendiente()))) Av.actualiza(A.ajuste('formatoAvisos') ?? 'completa');
  if (evento === 'PASSWORD_RECOVERY') {
    AV = null;
    ir({ vista: 'ajustes', desde: 'inicio' });
    return aviso(txt('Escribe tu contraseña nueva y toca Cambiar'));
  }
  if (cuenta && !A.ajuste('accesoVisto')) A.ponAjuste('accesoVisto', true);
  if (cuenta && V.vista === 'acceso' && C.primera) {
    Mv.cuentaQuita();
    sigueTrasAcceso();
    return aviso(txt('Has entrado. Tus grupos se guardan en tu cuenta'));
  }
  if (evento === 'SIGNED_IN' && cuenta && V.vista === 'acceso') {
    Mv.cuentaQuita();
    atras();
    return aviso(txt('Has entrado. Tus grupos se guardan en tu cuenta'));
  }
  aWidgets();
  revisaArchivados();
  if (!app.classList.contains('hoja')) refresca(false);
}).finally(() => {
  if (vuelveDeCuenta) history.replaceState({ ...V }, '', location.pathname);
  if (A.ajuste('accesoVisto')) ponEjemplos(); // al volver de Google, o si la otra vez no había conexión
});

// La app ha arrancado: el vigía de carga (vigia.js) ya no tiene que avisar.
window.trikiArrancada = true;
document.querySelector('.fallo-carga')?.remove();

// Otra pestaña ha cambiado los datos: se repinta sin animación.
A.suscribe(() => {
  A.apuntaRepetidos();
  aWidgets();
  P.revisa(); // mi foto de perfil al día con la sesión y con lo puesto en otro móvil (SPEC 3.24)
  revisaArchivados();
  revisaEliminados();
  if (!app.classList.contains('hoja')) Mv.llegan(() => refresca(false));
});
