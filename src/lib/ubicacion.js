// Dónde está el móvil al guardar un gasto de un viaje (SPEC 3.35). Solo en ese momento y con la app abierta: nunca en segundo plano.
// Lo que sale de aquí es una posición aproximada que se queda en este dispositivo: solo sirve para buscar la ciudad de la lista que
// está más cerca (domain/ciudad.js). Ni se guarda ni se manda a ningún sitio.
import { esApp } from './plataforma.js?v=0.9.53';
import { posicionValida } from '../domain/ciudad.js?v=0.9.53';

/** Lo más que se espera a que el móvil diga dónde está. Si tarda más, el gasto se queda sin ciudad. */
const ESPERA = 15000;
/** Una posición de hace menos de esto vale: ahorra batería y sale al momento. */
const RECIENTE = 10 * 60000;

/**
 * La ubicación, por el puente de la app de iPhone (ios/TrikiTown/Ubicacion.swift) o por el navegador.
 * @param {{ puente?: { postMessage: (m: object) => Promise<any> }|null, app?: boolean, nav?: any }} [de] para poder probarlo
 */
export function creaUbicacion({ puente = globalThis.webkit?.messageHandlers?.ubicacion ?? null, app = esApp, nav = globalThis.navigator } = {}) {
  /** ¿Se puede saber dónde está el móvil? La app 1.0 no tiene el puente, y dentro de ella el navegador no sirve. */
  const hay = app ? !!puente : !!nav?.geolocation;
  const pide = (que) => puente.postMessage({ que }).catch(() => null);
  /** @type {'default'|'granted'|'denied'} */
  let permiso = 'default';
  /** Lo que se contestó en la ventana del navegador: no todos lo dicen después. */
  let dicho = null;

  /** Pregunta al sistema cómo está el permiso, sin enseñar ninguna ventana. */
  async function mira() {
    if (!hay) return (permiso = 'denied');
    if (app) {
      const r = await pide('estado');
      if (['default', 'granted', 'denied'].includes(r)) permiso = r;
      return permiso;
    }
    const e = await nav.permissions?.query?.({ name: 'geolocation' }).then((p) => p.state, () => null);
    permiso = e === 'granted' || e === 'denied' ? e : dicho ?? 'default';
    return permiso;
  }

  /** @returns {Promise<{ lat: number, lon: number }|null>} */
  const delNavegador = () => new Promise((fin) => {
    nav.geolocation.getCurrentPosition(
      (p) => { dicho = permiso = 'granted'; fin({ lat: p.coords.latitude, lon: p.coords.longitude }); },
      (e) => { if (e?.code === 1) dicho = permiso = 'denied'; fin(null); }, // 1: no ha dado permiso. Lo demás es que no se ha podido saber
      { enableHighAccuracy: false, timeout: ESPERA, maximumAge: RECIENTE },
    );
  });

  /** Dónde está el móvil, o null si no se sabe. En el navegador, la primera vez saca su ventana; en la app, no: ver `pregunta`. */
  async function posicion() {
    if (!hay) return null;
    const p = app
      ? await Promise.race([pide('posicion'), new Promise((r) => setTimeout(() => r(null), ESPERA + 1000))])
      : await delNavegador();
    return posicionValida(p) ? { lat: p.lat, lon: p.lon } : null;
  }

  /** Saca la ventana del sistema y espera la respuesta. En el navegador esa ventana sale al pedir la posición. */
  async function pregunta() {
    if (!hay) return 'denied';
    if (!app) {
      await delNavegador();
      return permiso;
    }
    const r = await pide('permiso');
    return ['default', 'granted', 'denied'].includes(r) ? (permiso = r) : permiso;
  }

  return { hay, mira, posicion, pregunta, permiso: () => permiso, puedeAjustes: app && hay, abreAjustes: () => pide('ajustes').then((r) => r === true) };
}

const U = creaUbicacion();
export const { hay, mira, posicion, pregunta, permiso, puedeAjustes, abreAjustes } = U;

/**
 * Qué toca hacer al guardar un gasto de un viaje.
 * @param {{ permiso: 'default'|'granted'|'denied', activa?: boolean, dijo?: string|null, dia?: string|null, hoy: string }} e
 *   `activa`: el ajuste (false: apagado). `dijo`: 'si' o 'no', lo último que se contestó aquí. `dia`: cuándo se preguntó por última vez.
 * @returns {'mira'|'explica'|'pregunta'|'nada'} `explica`: la pantalla propia y después la del sistema; `pregunta`: solo la del sistema,
 *   para quien eligió «Permitir una vez», como mucho una al día
 */
export function queToca({ permiso: p, activa, dijo = null, dia = null, hoy }) {
  if (activa === false || p === 'denied') return 'nada';
  if (p === 'granted') return 'mira';
  if (!dia) return 'explica';
  return dijo === 'si' && dia !== hoy ? 'pregunta' : 'nada';
}
