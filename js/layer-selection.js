import { getBasemapLayers, watchBasemap } from "./layer-data.js";

const create = (tagName, properties) => Object.assign(document.createElement(tagName), properties);

// Cabecera con la capa actual y la lista para cambiarla, común a los paneles de capa.
function createSelector(container, onChoose) {
  container.append(document.importNode(document.getElementById("layer-selector-template").content, true));
  const button = container.querySelector("calcite-button");
  const popover = container.querySelector("calcite-popover");
  const list = container.querySelector("calcite-list");

  popover.referenceElement = button;
  popover.addEventListener("calcitePopoverBeforeOpen", () => {
    button.iconEnd = "chevron-up";
  });
  popover.addEventListener("calcitePopoverBeforeClose", () => {
    button.iconEnd = "chevron-down";
  });
  list.addEventListener("calciteListChange", () => {
    popover.open = false;
    onChoose(list.selectedItems[0]?.value);
  });

  return (groups, current) => {
    button.textContent = current.title;
    list.replaceChildren(
      ...groups
        .filter(({ layers }) => layers.length)
        .map(({ heading, layers }) => {
          const group = create("calcite-list-item-group", { heading });
          group.append(
            ...layers.map((layer) =>
              create("calcite-list-item", { value: layer.uid, label: layer.title, selected: layer === current })
            )
          );
          return group;
        })
    );
  };
}

/*
 * Liga los paneles de capa a la capa seleccionada en la lista.
 * Cada herramienta tiene panelId, supports(layer, view) y render(layer, view). La primera se abre por defecto.
 */
export function initLayerSelection(views, panels, { getLayers, selectLayer }, tools) {
  const selection = {};
  let activeView;

  const isBasemapLayer = (viewName, layer) => getBasemapLayers(views[viewName]).includes(layer);

  const choose = (uid) => {
    const layer = [...getLayers(activeView), ...getBasemapLayers(views[activeView])].find((item) => item.uid === uid);
    if (!layer || layer === selection[activeView]) {
      return;
    }
    if (isBasemapLayer(activeView, layer)) {
      setLayer(activeView, layer);
    }
    selectLayer(activeView, layer);
  };

  const selectors = Array.from(document.querySelectorAll(".layer-selector"), (container) => createSelector(container, choose));

  const update = () => {
    const layer = selection[activeView] ?? null;
    const view = views[activeView];
    for (const { panelId, supports, render } of tools) {
      const available = Boolean(layer && supports(layer, view));
      panels.setBlocked(panelId, !available);
      render(available ? layer : null, view);
    }
    if (layer) {
      const groups = [
        { heading: "Capas", layers: getLayers(activeView) },
        { heading: "Mapas base", layers: getBasemapLayers(view) }
      ];
      selectors.forEach((renderSelector) => renderSelector(groups, layer));
    }
  };

  // Al cambiar de capa se mantiene el panel de capa abierto, si la nueva lo admite.
  const setLayer = (viewName, layer) => {
    selection[viewName] = layer;
    if (viewName !== activeView) {
      return;
    }
    update();
    if (layer && !tools.some(({ panelId }) => panels.isOpen(panelId))) {
      panels.open(tools[0].panelId);
    }
  };

  for (const { panelId } of tools) {
    panels.onClose(panelId, () => {
      setLayer(activeView, null);
      selectLayer(activeView, null);
    });
  }

  // Al cambiar de mapa base, su capa seleccionada deja de existir.
  for (const [viewName, view] of Object.entries(views).filter(([, element]) => element)) {
    watchBasemap(view, (basemap, previous) => {
      const layers = previous ? [...previous.referenceLayers, ...previous.baseLayers] : [];
      if (layers.includes(selection[viewName]) && !isBasemapLayer(viewName, selection[viewName])) {
        setLayer(viewName, null);
      }
    });
  }

  return {
    setLayer: (viewName, layer) => {
      // Las capas del mapa base no están en la lista: quitar allí la selección no les afecta.
      if (layer || !isBasemapLayer(viewName, selection[viewName])) {
        setLayer(viewName, layer);
      }
    },
    setActiveView: (viewName) => {
      activeView = viewName;
      update();
    }
  };
}
