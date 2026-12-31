// Mensaje para recordar una deuda por WhatsApp (SPEC 3.5). Cálculo puro: sin red ni interfaz.
// Sube de tono si la deuda sigue ahí: amable la primera vez, pícaro la segunda y épico a partir de la tercera.
// Cada vez sale una frase distinta, con gracia, y siempre con quién cobra, el importe y el grupo.
import { formato } from './dinero.js?v=0.9.58';
import { txt } from '../lib/idioma.js?v=0.9.58';

/** Los tres niveles, en orden. Su nombre es lo que se anota en las estadísticas de uso. */
export const NIVELES = ['n-a', 'n-b', 'n-c'];

/** Huecos: {deudor} quien debe, {cobra} quien envía el recordatorio, {importe} y {grupo}. Una lista por nivel. */
export const FRASES = [
  [
    txt('{deudor}, {cobra} te recuerda que la vida está muy cara 💸 y que le debes {importe} de «{grupo}». Sin prisa. Bueno, un poco de prisa.'),
    txt('{deudor}, {cobra} te recuerda que la comida está muy cara 🍝 y que tu parte de «{grupo}» son {importe}.'),
    txt('{deudor}, {cobra} dice que la amistad no tiene precio, pero «{grupo}» sí: {importe}.'),
    txt('Hola, {deudor}: {cobra} no quiere dar la lata, pero «{grupo}» sigue ahí: {importe}. Un abrazo y un bizum 🤝'),
  ],
  [
    txt('{cobra} ha consultado a los astros 🔮 y dicen que hoy es buen día para pagarle {importe} de «{grupo}», {deudor}.'),
    txt('{deudor}, los {importe} de «{grupo}» echan de menos volver a casa 🏠. Firmado: {cobra}.'),
    txt('{deudor}, {cobra} ha vuelto a mirar la cuenta 👀 y los {importe} de «{grupo}» siguen sin aparecer.'),
  ],
  [
    txt('📢 Aviso oficial de TrikiTown: {cobra} sigue esperando sus {importe} de «{grupo}». La cena no se pagó sola, {deudor}.'),
    txt('Última hora 🗞️: {importe} de «{grupo}» siguen sin llegar a la cuenta de {cobra}. Se busca a {deudor}.'),
    txt('🗞️ Se busca a {deudor}. Le vieron por última vez en «{grupo}» con {importe} que no eran suyos. Recompensa: la amistad de {cobra}.'),
  ],
];

const DIA = 86_400_000;
/** Pasado este tiempo sin recordar la misma deuda, se vuelve a empezar por el tono amable. */
export const OLVIDO = 30 * DIA;

/**
 * @typedef {{ veces: number, primero: number, ultimo: number }} Historial cuántas veces se ha recordado una deuda y cuándo (ms)
 */

/**
 * El nivel del próximo recordatorio (0, 1 o 2) y los días desde el primero.
 * @param {Historial | null | undefined} h
 * @param {number} ahora
 */
export function nivelDe(h, ahora) {
  if (!h || !(h.veces > 0) || ahora - h.ultimo > OLVIDO) return { nivel: 0, dias: 0 };
  return { nivel: Math.min(h.veces, NIVELES.length - 1), dias: Math.max(0, Math.floor((ahora - h.primero) / DIA)) };
}

/** El historial que vale para una deuda: si ya se pagó después del último recordatorio, es una deuda nueva y se empieza de cero. */
export const historialDe = (h, pagada) => (h && pagada > h.ultimo ? null : h ?? null);

/** El historial después de enviar un recordatorio ahora. */
export function anotaEnvio(h, ahora) {
  if (!h || !(h.veces > 0) || ahora - h.ultimo > OLVIDO) return { veces: 1, primero: ahora, ultimo: ahora };
  return { veces: h.veces + 1, primero: h.primero, ultimo: ahora };
}

/**
 * El mensaje ya escrito.
 * @param {{ deudor: string, cobra: string, importe: number, grupo: string, enlace: string, dias?: number }} d importe en céntimos
 * @param {number} i qué frase del nivel (se da la vuelta si se pasa)
 * @param {number} [nivel] 0 amable, 1 pícaro, 2 épico
 */
export function recordatorio({ deudor, cobra, importe, grupo, enlace, dias = 0 }, i, nivel = 0) {
  const lista = FRASES[Math.min(Math.max(Math.trunc(nivel) || 0, 0), FRASES.length - 1)];
  const n = lista.length;
  const frase = lista[((Math.trunc(i) % n) + n) % n];
  const huecos = { deudor, cobra, importe: formato(importe), grupo };
  let texto = frase.replace(/\{(deudor|cobra|importe|grupo)\}/g, (_, k) => huecos[k]);
  if (nivel > 0 && dias >= 2) texto += txt(' Van {dias} días desde el primer aviso ⏳', { dias });
  return txt('{texto} Lo tienes en TrikiTown: {enlace}', { texto, enlace });
}

/**
 * Una frase al azar distinta de la anterior, para que dos recordatorios seguidos no se repitan.
 * @param {number | null} anterior
 * @param {number} n cuántas frases hay en el nivel
 * @param {() => number} [azar]
 */
export function otraFrase(anterior, n, azar = Math.random) {
  if (n <= 1) return 0;
  if (anterior == null || anterior >= n) return Math.floor(azar() * n) % n;
  return (anterior + 1 + (Math.floor(azar() * (n - 1)) % (n - 1))) % n;
}
