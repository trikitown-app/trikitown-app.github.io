// Catálogo de avatares por categorías. Son emojis del sistema: no pesan, no tienen licencia
// y cada móvil los dibuja con su propio estilo.
import { esc } from '../ui/html.js?v=0.9.21';
import { txt } from './idioma.js?v=0.9.21';

/** id → nombre de la categoría y sus avatares. */
export const AVATARES = {
  animales: { n: txt('Animales'), l: ['🦊', '🐼', '🐨', '🦁', '🐯', '🐸', '🐵', '🐧', '🦉', '🐙', '🦄', '🐶', '🐱', '🐰', '🐻', '🦋', '🐢', '🐬'] },
  comida: { n: txt('Comida'), l: ['🍕', '🍔', '🌮', '🍣', '🥑', '🍩', '🍉', '🍓', '🥐', '🧀', '🍜', '🥘', '🍦', '☕', '🍪', '🌶️', '🍋', '🥨'] },
  deporte: { n: txt('Deporte'), l: ['⚽', '🏀', '🎾', '🏐', '🏓', '🚴', '🏄', '⛷️', '🏊', '🧗', '🥊', '⛳', '🛹', '🏃', '🤸', '🏋️', '🎳', '🏆'] },
  viajes: { n: txt('Viajes'), l: ['✈️', '🚗', '🚲', '⛵', '🏕️', '🏝️', '🗺️', '🧳', '🚀', '🚂', '🏔️', '🌋', '🗽', '🎡', '⛺', '🛵', '🚁', '🧭'] },
  naturaleza: { n: txt('Naturaleza'), l: ['🌵', '🌴', '🌻', '🌈', '🌙', '⭐', '🔥', '🌊', '❄️', '🍀', '🍄', '🌸', '☀️', '⚡', '🌲', '🪐', '🌍', '🍁'] },
  ocio: { n: txt('Música y ocio'), l: ['🎸', '🎧', '🎹', '🥁', '🎤', '🎮', '🎲', '🎨', '📷', '🎬', '📚', '🧩', '🎯', '🪩', '🎺', '🎻', '♟️', '🎭'] },
  caras: { n: txt('Caras'), l: ['😎', '🤠', '🥳', '🤓', '😇', '🤩', '😴', '🤖', '👻', '👽', '🤡', '🥸', '😺', '🙃', '🫠', '😏', '🤗', '🧐'] },
  fantasia: { n: txt('Fantasía'), l: ['🐉', '🧙', '🧛', '🧜', '🧚', '🦸', '🥷', '👑', '💎', '🔮', '🗝️', '⚔️', '🛸', '🪄', '🧞', '🦖', '🏰', '🎩'] },
};

/** Iconos para un grupo (SPEC 3.22): muchos, por categorías, como los avatares. */
export const ICONOS_GRUPO = {
  viajes: { n: txt('Viajes'), l: ['✈️', '🧳', '🏝️', '🏖️', '🏔️', '🏕️', '⛺', '🗺️', '🧭', '🏨', '🗽', '🗼', '🏰', '🎡', '🌋', '🚢', '⛵', '🛶', '🚂', '🚐', '🚗', '🛵', '📸', '🌍'] },
  casa: { n: txt('Casa'), l: ['🏠', '🏡', '🏢', '🛋️', '🛏️', '🔑', '🧺', '🧹', '🧼', '🧽', '🪴', '💡', '🔧', '🛒', '🧾', '📦', '🚿', '📺', '🌐', '🔌', '🗑️', '🍽️', '🪑', '💶'] },
  comida: { n: txt('Comida y bebida'), l: ['🍕', '🍔', '🌮', '🍣', '🍝', '🥘', '🍜', '🥗', '🍳', '🥐', '🥩', '🍤', '🧀', '🍰', '🍦', '☕', '🍷', '🍺', '🍻', '🥂', '🍸', '🍹', '🍾', '🧉'] },
  fiesta: { n: txt('Fiesta y ocio'), l: ['🎉', '🥳', '🎈', '🎊', '🪩', '💃', '🕺', '🎤', '🎶', '🎸', '🎧', '🎟️', '🎭', '🎬', '🍿', '🎮', '🎲', '🃏', '🎳', '🎯', '🎆', '🎇', '🪅', '🎪'] },
  celebraciones: { n: txt('Celebraciones'), l: ['🎂', '🎁', '💍', '💒', '👰', '🤵', '❤️', '💐', '🌹', '🎀', '🎓', '👶', '🍼', '🎄', '🎅', '🎃', '🐣', '🕯️', '🏆', '🥇', '🎖️', '🍾', '🥂', '✨'] },
  deporte: { n: txt('Deporte'), l: ['⚽', '🏀', '🎾', '🏐', '🏓', '🏸', '⛳', '🎿', '🏂', '🏄', '🏊', '🚴', '🏃', '🧗', '🥾', '🏋️', '🥊', '⛸️', '🛹', '🤿', '🎣', '🏇', '🛼', '🏆'] },
  naturaleza: { n: txt('Naturaleza'), l: ['🌲', '🌴', '🌵', '🌻', '🌸', '🍁', '🌊', '🏞️', '🌅', '🌄', '⛰️', '🏜️', '🌙', '⭐', '☀️', '🌈', '❄️', '🔥', '🍀', '🍄', '🦋', '🐚', '🪵', '🌍'] },
  transporte: { n: txt('Transporte'), l: ['🚗', '🚕', '🚙', '🚌', '🚐', '🚚', '🚂', '🚇', '🚊', '✈️', '🚁', '🚢', '⛴️', '🚲', '🛴', '🛵', '🏍️', '⛽', '🅿️', '🚦', '🛣️', '🎫', '🧳', '🚀'] },
  trabajo: { n: txt('Trabajo y estudios'), l: ['💼', '💻', '🖥️', '📊', '📈', '🗂️', '📝', '📚', '🎓', '✏️', '🏢', '☎️', '📅', '🧪', '🔬', '🛠️', '⚙️', '💡', '🎯', '🤝', '📦', '🖨️', '💰', '🏫'] },
  animales: { n: txt('Animales'), l: ['🐶', '🐱', '🐰', '🐻', '🐼', '🦊', '🦁', '🐯', '🐸', '🐵', '🐧', '🦉', '🐙', '🦄', '🐢', '🐬', '🐴', '🐮', '🐷', '🐔', '🦜', '🐠', '🐝', '🦖'] },
};

/** Categoría en la que está un icono de grupo, o la primera. */
export const categoriaIcono = (icono) => Object.keys(ICONOS_GRUPO).find((id) => ICONOS_GRUPO[id].l.includes(icono)) ?? 'viajes';

/**
 * Selector de icono de grupo: carril de categorías y rejilla, como el de avatares.
 * Elegir el que ya está puesto no hace nada; el enlace de abajo vuelve a la inicial.
 * @param {string|null} icono el elegido
 * @param {string} accion acción que recibe el emoji tocado (vacío: quitarlo); `${accion}-cat` recibe la categoría
 * @param {string} [cat] la categoría a la vista
 */
export function selectorIcono(icono, accion, cat = categoriaIcono(icono)) {
  const c = ICONOS_GRUPO[cat] ? cat : 'viajes';
  return `<div class="col"><div class="carril">${Object.entries(ICONOS_GRUPO).map(([id, x]) => `<button class="chip ${id === c ? 'on' : ''}" data-a="${accion}-cat" data-v="${id}" aria-pressed="${id === c}">${x.n}</button>`).join('')}</div>
    <div class="avs" role="listbox" aria-label="${txt('Iconos de {nombre}', { nombre: esc(ICONOS_GRUPO[c].n) })}">${ICONOS_GRUPO[c].l.map((e) => `<button class="${e === icono ? 'on' : ''}" data-a="${accion}" data-v="${e}" role="option" aria-selected="${e === icono}">${e}</button>`).join('')}</div>
    ${icono ? `<button class="enlace" data-a="${accion}" data-v="">${txt('Quitar el icono y usar la inicial')}</button>` : ''}</div>`;
}

/** Categoría en la que está un avatar, o la primera. */
export const categoriaDe = (avatar) => Object.keys(AVATARES).find((id) => AVATARES[id].l.includes(avatar)) ?? 'animales';

/**
 * Selector: carril de categorías y rejilla de avatares.
 * @param {{ avatar: string|null, cat: string }} AV lo elegido y la categoría a la vista
 */
export function selectorAvatar(AV) {
  const cat = AVATARES[AV.cat] ? AV.cat : 'animales';
  return `<div class="col"><div class="carril">${Object.entries(AVATARES).map(([id, c]) => `<button class="chip ${id === cat ? 'on' : ''}" data-a="av-cat" data-v="${id}" aria-pressed="${id === cat}">${c.n}</button>`).join('')}</div>
    <div class="avs" role="listbox" aria-label="${txt('Avatares de {nombre}', { nombre: esc(AVATARES[cat].n) })}">${AVATARES[cat].l.map((e) => `<button class="${e === AV.avatar ? 'on' : ''}" data-a="av-elige" data-v="${e}" role="option" aria-selected="${e === AV.avatar}">${e}</button>`).join('')}</div>
    ${AV.avatar ? `<button class="enlace" data-a="av-elige" data-v="">${txt('Quitar avatar y usar mi inicial')}</button>` : ''}</div>`;
}
