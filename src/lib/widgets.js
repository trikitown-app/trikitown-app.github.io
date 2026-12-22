// Puente con los widgets de iPhone (SPEC 3.23, docs/STACK.md sección 9). Solo hace algo dentro de la app:
// la web pasa el resumen (domain/widgets.js) por `webkit.messageHandlers.widgets` y la app (ios/TrikiTown/Widgets.swift)
// lo guarda en el espacio compartido con los widgets y les pide que se repinten. Al tocar un widget, la app
// llama a `window.__trikiWidget(grupoId, accion)`.
import { esApp } from './plataforma.js?v=0.9.38';

/** @typedef {{ postMessage: (m: object) => unknown }} Puente */
/** @typedef {'grupo'|'gasto'|'saldos'} AccionWidget */

/** Acciones que puede pedir un widget: abrir el grupo, Nuevo gasto en él o su pestaña Saldos. */
export const ACCIONES = /** @type {const} */ (['grupo', 'gasto', 'saldos']);

/** Aunque no cambie nada, se vuelve a enviar pasado este tiempo, para que «Actualizado hace…» no se quede viejo. */
const REFRESCO_MS = 10 * 60 * 1000;

const puenteApp = () => (esApp ? /** @type {Puente|undefined} */ (globalThis.webkit?.messageHandlers?.widgets) ?? null : null);

let enviado = { clave: '', hora: 0 };

/**
 * Manda el resumen a la app de iPhone. No hace nada fuera de la app ni si no ha cambiado desde el último envío
 * (sin contar la hora `actualizado`, salvo que hayan pasado 10 minutos). Devuelve si lo ha enviado.
 * @param {import('../domain/widgets.js').ResumenWidgets} resumen
 * @param {{ puente?: Puente|null, ahora?: number }} [opciones] para las pruebas
 */
export function publica(resumen, { puente = puenteApp(), ahora = Date.now() } = {}) {
  if (!puente || !resumen) return false;
  const { actualizado, ...resto } = resumen;
  const clave = JSON.stringify(resto);
  if (clave === enviado.clave && ahora - enviado.hora < REFRESCO_MS) return false;
  try {
    puente.postMessage({ tipo: 'resumen', datos: JSON.stringify(resumen) });
  } catch {
    return false; // una app sin el puente: los widgets se quedan como estaban
  }
  enviado = { clave, hora: ahora };
  return true;
}

/**
 * Registra qué hacer cuando se abre la app tocando un widget. La app llama a `window.__trikiWidget(grupoId, accion)`;
 * si el toque llegó antes de que la página cargara, la app lo guarda y lo entrega cuando esta función le avisa de que ya está lista.
 * @param {(grupoId: string, accion: AccionWidget) => void} fn
 * @param {{ puente?: Puente|null, ventana?: any }} [opciones] para las pruebas
 */
export function alAbrirDesdeWidget(fn, { puente = puenteApp(), ventana = globalThis } = {}) {
  ventana.__trikiWidget = (grupoId, accion) => {
    if (grupoId == null || grupoId === '') return;
    fn(String(grupoId), ACCIONES.includes(accion) ? accion : 'grupo');
  };
  try {
    puente?.postMessage({ tipo: 'listo' });
  } catch {
    /* app sin el puente de widgets */
  }
}

/** Solo para las pruebas: olvida el último envío. */
export const _olvida = () => (enviado = { clave: '', hora: 0 });
