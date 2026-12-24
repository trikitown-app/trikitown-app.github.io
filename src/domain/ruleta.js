// Ruleta de pagos: quién paga la próxima (adelanta y se reparte) o quién invita (lo paga todo). Cálculo puro.
// Primero se sortea; la animación solo enseña lo que ya ha salido.

/** Las cinco ruletas que se pueden elegir en Ajustes. La primera es la que sale si no se ha elegido ninguna. */
export const ESTILOS = ['feria', 'cuenta', 'botella', 'foco', 'tragaperras'];
export const estiloValido = (e) => (ESTILOS.includes(e) ? e : ESTILOS[0]);

/** Papeletas de quien más debe; quien menos debe tiene una. */
const MAXIMO = 3;

/**
 * Papeletas de cada persona. Sin memoria, una cada una; con memoria, de una a tres según lo que deba.
 * @param {string[]} ids quienes juegan
 * @param {Record<string, number>} saldo en céntimos: negativo si debe
 * @param {boolean} memoria
 */
export function pesos(ids, saldo, memoria) {
  if (!memoria) return ids.map(() => 1);
  const v = ids.map((id) => saldo[id] ?? 0);
  const alto = Math.max(...v);
  const bajo = Math.min(...v);
  return v.map((x) => (alto === bajo ? 1 : 1 + ((MAXIMO - 1) * (alto - x)) / (alto - bajo)));
}

/** Los pesos en tantos por ciento enteros. Con el mismo peso, la misma cifra: seis iguales son 17 % cada uno, aunque sumen 102. */
export function porcentajes(w) {
  const total = w.reduce((a, x) => a + x, 0);
  return w.map((x) => (total > 0 ? Math.round((x / total) * 100) : 0));
}

/** Un número de 0 a 1 (sin llegar a 1) que nadie puede adivinar. */
export const azar = () => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;

/** El puesto de quien sale, según sus papeletas. */
export function sortea(w, al = azar) {
  let r = al() * w.reduce((a, x) => a + x, 0);
  for (let i = 0; i < w.length; i++) if ((r -= w[i]) < 0) return i;
  return w.length - 1;
}

/**
 * «Invitar» va por eliminación: en qué orden se libran los demás. Al ser un orden al azar que no mira quién ha salido,
 * la probabilidad que se enseña en cada ronda (las papeletas de quienes quedan) es la de verdad.
 */
export function ordenDeSalvados(n, gana, al = azar) {
  const l = Array.from({ length: n }, (_, i) => i).filter((i) => i !== gana);
  for (let i = l.length - 1; i > 0; i--) {
    const j = Math.floor(al() * (i + 1));
    [l[i], l[j]] = [l[j], l[i]];
  }
  return l;
}

/**
 * Quiénes se libran en cada giro. El último es siempre la final, a dos. Con mucha gente se libran varios por giro, repartidos:
 * diez personas van 10, 8, 6, 4 y final (Luis, 24/12/2026). Antes de la final hay tres giros como mucho, o cuatro desde siete personas.
 */
export function rondas(salvados) {
  const antes = salvados.length - 1;
  const giros = Math.min(antes, antes > 4 ? 4 : 3);
  const out = [];
  let van = 0;
  for (let i = 0; i < giros; i++) {
    const n = Math.ceil((antes - van) / (giros - i)); // los que sobran, en los primeros
    out.push(salvados.slice(van, van + n));
    van += n;
  }
  return [...out, salvados.slice(-1)];
}

/** Dos tiradas van juntas si son de la misma persona, del mismo modo y sin otra cosa por medio, con menos de una hora entre ellas. */
const juntas = (a, b) => a.tipo === 'ruleta' && b.tipo === 'ruleta' && a.autor === b.autor && !!a.invita === !!b.invita && Math.abs(Date.parse(a.hora) - Date.parse(b.hora)) < 3_600_000;

/**
 * El historial para Actividad, de lo más nuevo a lo más viejo: varias tiradas seguidas son una sola línea, la última, con cuántas van
 * (`veces`). Los avisos pedidos no salen. El historial guardado no se toca: solo crece.
 * @param {any[]} historial ya ordenado, lo más nuevo primero
 */
export function agrupaTiradas(historial) {
  const out = [];
  let previa = null;
  for (const h of historial) {
    if (h.tipo === 'ruleta-aviso') continue;
    if (previa && juntas(previa, h)) out[out.length - 1] = { ...out.at(-1), veces: (out.at(-1).veces ?? 1) + 1 };
    else out.push(h);
    previa = h;
  }
  return out;
}
