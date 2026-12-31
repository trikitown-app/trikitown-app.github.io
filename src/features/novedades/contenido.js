// Lo que cuenta la pantalla «Novedades y dudas» (SPEC 3.48). Para añadir una novedad: ponla la primera, deja como mucho cinco
// y sube NUMERO, que es lo que enciende el punto del botón. Los botones que se citan entre «» tienen que llamarse igual en la
// app, en español y en inglés: lo comprueba tests/novedades.test.mjs.
import { hayLector } from '../../lib/plataforma.js?v=0.9.57';
import { txt } from '../../lib/idioma.js?v=0.9.57';

/** Sube uno con cada tanda de novedades. */
export const NUMERO = 1;

/** `lector`: solo en la app de iPhone, que es la que lee el ticket. Lo demás no lo menciona. */
const vale = (x) => !x.lector || hayLector();

/** @returns {{ t: string, x: string, esc: string, lector?: boolean }[]} las novedades, en el orden en que salen */
export const novedades = () => [
  { t: txt('Una foto al ticket'), x: txt('Hazle la foto y di de quién es cada línea. Cada uno paga lo suyo.'), esc: 'ticket', lector: true },
  { t: txt('Tu mapa de viajes'), x: txt('Cada viaje que guardas ilumina su país, con sus ciudades y lo que gastaste tú.'), esc: 'mapa' },
  { t: txt('La ruleta'), x: txt('Gira y sale quién paga la próxima. Tiene cinco estilos.'), esc: 'ruleta' },
  { t: txt('Gastos que se repiten'), x: txt('El alquiler o Netflix: lo pones una vez y se apunta solo.'), esc: 'repite' },
].filter(vale);

/**
 * Las dudas de un tipo de Triki, o las de cualquiera (`todos`). `p`: los pasos; `n`: una nota; `ver`: el ejemplo en el que se enseña.
 * @param {'viaje'|'plan'|'casa'|'todos'} tipo
 * @returns {{ q: string, esc: string, p: string[], n?: string, ver?: string, lector?: boolean }[]}
 */
export const dudas = (tipo) => ({
  viaje: () => [
    { q: txt('¿Cómo guardo un viaje en mi mapa?'), esc: 'mapa', ver: 'viaje', p: [txt('Abre el viaje y toca los tres puntos.'), txt('Toca «Llevar a mi mapa».'), txt('Revisa las ciudades y toca «Guardar en mi mapa».')], n: txt('Mejor cuando termine el viaje: así salen todas las ciudades.') },
    { q: txt('¿Y si pago en otra moneda?'), esc: 'moneda', p: [txt('En «Nuevo gasto», toca la moneda, debajo del importe.'), txt('Elige en cuál has pagado y escribe la cifra.')], n: txt('Se pasa sola a la moneda del grupo, con el cambio del día.') },
    { q: txt('¿Cómo cierro el viaje y mando el resumen?'), esc: 'informe', p: [txt('Entra en «Saldos» y baja hasta el final.'), txt('Toca «Cerrar Triki y exportar informe».'), txt('Compártelo por WhatsApp o guarda la imagen.')], n: txt('No se borra nada: el Triki sigue abierto.') },
  ],
  plan: () => [
    { q: txt('¿Quién paga la próxima?'), esc: 'ruleta', ver: 'plan', p: [txt('Toca la rueda, a la derecha de «Gastos».'), txt('Elige «Pagar» o «Invitar».'), txt('Dale a «Tirar».')], n: txt('Pagar es adelantarlo y repartirlo luego. Invitar es pagarlo todo.') },
    { q: txt('¿Cómo reparto un ticket si cada uno pidió lo suyo?'), esc: 'ticket', lector: true, p: [txt('En «Nuevo gasto», toca «Ticket» y hazle una foto.'), txt('Toca «Repartir por líneas».'), txt('Toca cada línea y di de quién es.')] },
    { q: txt('¿Cómo le recuerdo a alguien que me debe?'), esc: 'recordar', p: [txt('Entra en «Saldos».'), txt('Toca a la persona en «Para quedar en paz».'), txt('Toca «Recordar» y elige la imagen y la frase.')] },
  ],
  casa: () => [
    { q: txt('¿Cómo pongo un gasto que se repite?'), esc: 'repite', ver: 'casa', p: [txt('Toca + y escribe el importe y el concepto.'), txt('En «Se repite», pon «Sí».'), txt('Elige cada cuánto y qué día.')], n: txt('El día que toque se apunta solo.') },
    { q: txt('¿Y si la factura cambia cada mes?'), esc: 'factura', p: [txt('En «Se repite», pon «Sí».'), txt('En «Importe», elige «Cambia cada vez».')], n: txt('Ese día la app te pregunta cuánto ha sido.') },
    { q: txt('¿Cómo cambio o quito un gasto fijo?'), esc: 'fijo', p: [txt('En «Gastos», toca el gasto fijo: salen arriba del todo.'), txt('Cámbialo o toca «Dejar de repetir».')], n: txt('Lo que ya estaba apuntado no cambia.') },
  ],
  todos: () => [
    { q: txt('¿Cómo invito a mis amigos?'), esc: 'invitar', p: [txt('Dentro del Triki, toca el botón de compartir, arriba.'), txt('Mándalo por WhatsApp o enseña el código QR.')], n: txt('Entran con el enlace, sin registrarse.') },
    { q: txt('¿Cómo quito de la lista un Triki acabado?'), esc: 'archivar', p: [txt('En Inicio, desliza su tarjeta a la izquierda.')], n: txt('Se queda en «Archivados». Solo cambia para ti.') },
    { q: txt('¿Y si cambio de móvil?'), esc: 'cuenta', p: [txt('Entra en «Ajustes» y toca «Cuenta».'), txt('Toca «Entrar o crear cuenta».'), txt('En el móvil nuevo, entra con la misma.')] },
  ],
}[tipo]?.() ?? []).filter(vale);
