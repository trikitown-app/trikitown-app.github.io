// Dedos apoyados en la pantalla ahora mismo. Deslizar (archivar, editar, eliminar, pasar la guía, bajar un panel)
// es un gesto de un solo dedo: si se apoya otro (pellizcar, la mano que roza), el gesto se anula sin hacer nada.
// Se escucha en captura sobre la ventana para saberlo antes que cualquier otro manejador.

const apoyados = new Set();
let varios = false; // en este toque ha llegado a haber más de un dedo
let finVarios = -Infinity; // cuándo se levantó el último dedo de un toque con varios

if (typeof addEventListener !== 'undefined') {
  const acaba = () => {
    if (varios) finVarios = performance.now();
    varios = false;
  };
  const quita = (/** @type {PointerEvent} */ ev) => {
    apoyados.delete(ev.pointerId);
    if (!apoyados.size) acaba();
  };
  addEventListener('pointerdown', (ev) => {
    if (ev.pointerType !== 'touch') return;
    apoyados.add(ev.pointerId);
    if (apoyados.size > 1) varios = true;
  }, { capture: true });
  addEventListener('pointerup', quita, { capture: true });
  addEventListener('pointercancel', quita, { capture: true });
  // Por si iOS se queda con algún toque y no avisa de que se levantó: sin dedos en pantalla, la cuenta vuelve a cero.
  const sinDedos = (/** @type {TouchEvent} */ ev) => {
    if (ev.touches.length) return;
    apoyados.clear();
    acaba();
  };
  addEventListener('touchend', sinDedos, { capture: true, passive: true });
  addEventListener('touchcancel', sinDedos, { capture: true, passive: true });
  // Al levantar dos dedos, iOS manda un toque como si fuera uno: un pellizco no abre ni pulsa nada.
  addEventListener('click', (ev) => {
    if (performance.now() - finVarios > 600) return;
    ev.preventDefault();
    ev.stopImmediatePropagation();
  }, { capture: true });
}

/** Cierto si hay más de un dedo en la pantalla. */
export const variosDedos = () => apoyados.size > 1;
