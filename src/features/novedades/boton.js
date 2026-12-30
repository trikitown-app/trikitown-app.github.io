// El botón «?» de Inicio (SPEC 3.48). Va aparte de la pantalla para que Inicio no dependa de ella.
import * as A from '../../lib/almacen.js?v=0.9.56';
import { icono, I } from '../../ui/html.js?v=0.9.56';
import { NUMERO } from './contenido.js?v=0.9.56';
import { txt } from '../../lib/idioma.js?v=0.9.56';

/** ¿Hay novedades que esta persona no ha visto? Quien estrena la app no ve el punto: para ella todo es nuevo. */
export const hayNovedades = () => (A.ajuste('novedades') ?? 0) < NUMERO;
/** Las da por vistas. */
export const vistas = () => { if (hayNovedades()) A.ponAjuste('novedades', NUMERO); };

export const botonNovedades = () => (hayNovedades()
  ? `<button class="round nv-boton hay" data-a="novedades" aria-label="${txt('Novedades y dudas. Hay algo nuevo')}">${icono(I.pregunta)}</button>`
  : `<button class="round nv-boton" data-a="novedades" aria-label="${txt('Novedades y dudas')}">${icono(I.pregunta)}</button>`);
