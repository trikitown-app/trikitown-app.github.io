// Sortear sin repetir (SPEC 3.49): como sacar bolas de una bolsa. Salen todas antes de volver a empezar y
// nunca la misma dos veces seguidas, tampoco al llenar la bolsa otra vez. Puro: la bolsa la guarda quien llama.

/** @typedef {{ quedan: string[], ultima: string|null }} Bolsa */

/**
 * @param {string[]} todas lo que puede salir
 * @param {Partial<Bolsa>|null|undefined} bolsa la de la vez anterior; si no vale, se empieza una
 * @param {() => number} [azar] de 0 a 1
 * @returns {{ sale: string, bolsa: Bolsa }}
 */
export function saca(todas, bolsa, azar = Math.random) {
  const ultima = bolsa?.ultima ?? null;
  let quedan = Array.isArray(bolsa?.quedan) ? bolsa.quedan.filter((x) => todas.includes(x)) : [];
  if (!quedan.length) {
    quedan = [...todas];
    for (let i = quedan.length - 1; i > 0; i--) {
      const j = Math.floor(azar() * (i + 1));
      [quedan[i], quedan[j]] = [quedan[j], quedan[i]];
    }
    if (quedan.length > 1 && quedan.at(-1) === ultima) quedan.unshift(quedan.pop());
  }
  const sale = quedan.at(-1);
  return { sale, bolsa: { quedan: quedan.slice(0, -1), ultima: sale } };
}
