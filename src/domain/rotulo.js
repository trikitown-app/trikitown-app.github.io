// El nombre de la cabecera de Inicio: «Triki» + «Town» para todos. Una cuenta puede llevar otra palabra delante de
// «Town»: la pone el servidor en los datos de la cuenta (`app_metadata.rotulo`), que la propia persona no puede cambiar.
// Así el código no sabe de quién es y se cambia o se quita sin publicar otra versión.

// Seis letras como mucho: con ocho, el botón de Ajustes se salía de la pantalla en un móvil de 360 px.
const PALABRA = /^\p{L}{2,6}$/u;

/** La palabra que llega con la cuenta, o null si no hay o no cabe en la cabecera. */
export const rotuloValido = (x) => (typeof x === 'string' && PALABRA.test(x) ? x : null);
