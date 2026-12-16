// Ventana con los ajustes de un efecto, junto al panel Efectos. CSS la oculta si el panel se cierra.
export function createEffectFlyout() {
  const popover = document.getElementById("effect-flyout");
  const panel = document.getElementById("effect-flyout-panel");
  const reset = document.getElementById("effect-flyout-reset");
  const content = document.getElementById("effect-flyout-content");
  let current = null;

  // Si no cabe a la izquierda del efecto, como en un móvil, se abre debajo o encima.
  popover.flipPlacements = ["bottom", "top"];

  const close = () => {
    current?.item.classList.remove("effect-item--open");
    current = null;
    popover.open = false;
  };

  // calcite-panel también emite el cierre de los componentes que contiene.
  panel.addEventListener("calcitePanelClose", ({ target }) => {
    if (target === panel) {
      close();
    }
  });
  reset.addEventListener("click", () => current?.onReset());

  return {
    close,
    isOpenFor: (item) => current?.item === item,
    setContent: (...elements) => content.replaceChildren(...elements),
    // onReset es opcional: sin él, no hay botón Restablecer.
    open: ({ item, heading, onReset }) => {
      close();
      current = { item, onReset };
      item.classList.add("effect-item--open");
      panel.heading = heading;
      panel.closed = false;
      reset.hidden = !onReset;
      popover.referenceElement = item;
      popover.open = true;
    }
  };
}
