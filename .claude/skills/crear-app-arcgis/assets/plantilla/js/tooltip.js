// El texto de ayuda adopta el modo claro u oscuro de la barra y se abre hacia el mapa.
export function addTooltip(action) {
  const tooltip = document.createElement("calcite-tooltip");
  tooltip.textContent = action.text;
  tooltip.placement = action.closest("calcite-shell-panel").slot === "panel-start" ? "right" : "left";
  tooltip.classList.toggle("calcite-mode-dark", Boolean(action.closest(".calcite-mode-dark")));
  tooltip.closeOnClick = true;
  tooltip.referenceElement = action;
  document.body.append(tooltip);
}
