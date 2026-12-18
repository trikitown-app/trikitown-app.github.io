import { txt } from '../lib/idioma.js?v=0.9.16';
// Mensaje para invitar a un grupo por WhatsApp. Cálculo puro: sin red ni interfaz.
// Como los recordatorios (SPEC 3.5), tiene varias frases con gracia que se pueden ir cambiando.
// Todas en el tono «presión amistosa», el que eligió Luis el 16/12/2026.
// Siempre dice quién invita y a qué grupo, y el enlace va solo en la última línea para que
// WhatsApp lo convierta en una vista previa grande.

/**
 * Cada frase lleva un tono fijo (`p-a`…`p-f`; solo letras y guiones, que es lo que el servidor guarda en ese campo), que es lo que se anota en las estadísticas de uso
 * para saber cuál convence más. No cambiar el tono de una frase que ya existe: se mezclarían los datos.
 * Huecos: {quien} quien invita, {grupo} el nombre, {icono} el emoji del grupo con un espacio delante
 * (o nada), {gastos} cuántos gastos hay. `conGastos`: solo sale si el grupo ya tiene gastos.
 */
export const FRASES = [
  { tono: 'p-a', texto: txt('Aviso de {quien}: en «{grupo}» se apunta todo. Quien no entre, paga las cañas 🍻') },
  { tono: 'p-b', texto: txt('{quien} ha abierto un Triki para «{grupo}»{icono}. Regla número uno: quien no se apunte, invita a la siguiente ronda 🍻') },
  { tono: 'p-c', texto: txt('📢 Comunicado oficial de {quien}: los gastos de «{grupo}» van al Triki. Quien no entre, friega los platos 🍽️') },
  { tono: 'p-d', texto: txt('Ya van {gastos} en «{grupo}» y faltas tú. {quien} dice que quien no entre, paga las cañas 🍻'), conGastos: true },
  { tono: 'p-e', texto: txt('{quien} avisa: en «{grupo}»{icono} cuentas claras. Quien no se apunte, paga el próximo café ☕ Se entra sin registro.') },
  { tono: 'p-f', texto: txt('Último aviso antes de que te toque pagar a ti 😏 {quien} ha montado «{grupo}» en TrikiTown. Entra y elige tu nombre.') },
];

/** Las frases que valen para un grupo con `gastos` gastos. */
export const disponibles = (gastos) => FRASES.filter((f) => !f.conGastos || gastos > 0);

/**
 * El mensaje ya escrito.
 * @param {{ quien: string, grupo: string, icono?: string|null, gastos?: number, enlace: string }} d
 * @param {number} i qué frase de las disponibles (se da la vuelta si se pasa)
 * @returns {{ texto: string, tono: string }}
 */
export function invitacion({ quien, grupo, icono = null, gastos = 0, enlace }, i) {
  const lista = disponibles(gastos);
  const n = lista.length;
  const f = lista[((Math.trunc(i) % n) + n) % n];
  const huecos = {
    quien: String(quien ?? '').trim() || txt('Alguien'),
    grupo,
    icono: icono ? ` ${icono}` : '',
    gastos: gastos === 1 ? txt('1 gasto') : `${gastos} gastos`,
  };
  const frase = f.texto.replace(/\{(quien|grupo|icono|gastos)\}/g, (_, k) => huecos[k]);
  return { texto: `${frase}\n\n${enlace}`, tono: f.tono };
}

/**
 * Otra frase distinta de la anterior, al azar, entre `n` disponibles.
 * @param {number | null} anterior
 * @param {number} n
 * @param {() => number} [azar]
 */
export function otraInvitacion(anterior, n, azar = Math.random) {
  if (n <= 1) return 0;
  if (anterior == null) return Math.floor(azar() * n) % n;
  return (anterior + 1 + (Math.floor(azar() * (n - 1)) % (n - 1))) % n;
}
