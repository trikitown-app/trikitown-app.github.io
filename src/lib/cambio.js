// Cambios de referencia del Banco Central Europeo (SPEC 3.26), de frankfurter.dev: gratis, sin clave.
// Solo se pide la tabla de cambios; nunca se manda nada del grupo. Se guarda en el móvil y vale todo el día.

const URL_BCE = 'https://api.frankfurter.dev/v1/latest';
const CLAVE = 'trikitown.cambios';

/** @typedef {{ fecha: string, tabla: Record<string, number>, dia: string }} Cambios fecha: la del BCE; dia: cuándo se trajo */

const hoy = () => new Date().toISOString().slice(0, 10);

/** La última tabla guardada (1 € = x unidades), aunque sea de otro día, o null. */
export function guardados() {
  try {
    const c = JSON.parse(localStorage.getItem(CLAVE) ?? 'null');
    return c?.tabla ? c : null;
  } catch {
    return null;
  }
}

let enCurso = null;
/** La tabla de hoy: la guardada si es de hoy; si no, la trae. Sin conexión, la última guardada (o null). */
export function cambios() {
  const g = guardados();
  if (g?.dia === hoy()) return Promise.resolve(g);
  if (!enCurso) {
    enCurso = fetch(URL_BCE, { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j) => {
        /** @type {Cambios} */
        const c = { fecha: j.date, tabla: j.rates, dia: hoy() };
        try {
          localStorage.setItem(CLAVE, JSON.stringify(c));
        } catch {
          /* sin sitio: se usa sin guardar */
        }
        return c;
      })
      .catch(() => guardados())
      .finally(() => (enCurso = null));
  }
  return enCurso;
}
