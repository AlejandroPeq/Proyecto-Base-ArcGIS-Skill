import { hasAttributeTable, watchComponent, zoomToLayer } from "./arcgis.js";

const ZOOM_ACTION = { id: "zoom", icon: "zoom-to-object", title: "Acercar a capa" };
const PROPERTIES_ACTION = { id: "properties", icon: "information", title: "Mostrar propiedades" };
const TABLE_ACTION = { id: "table", icon: "table", title: "Mostrar tabla" };

async function setUpItem({ item }) {
  item.actionsSections = [[ZOOM_ACTION, PROPERTIES_ACTION]];
  if (await hasAttributeTable(item.layer)) {
    item.actionsSections = [[ZOOM_ACTION, PROPERTIES_ACTION, TABLE_ACTION]];
  }
}

function flatten(items) {
  return items.toArray().flatMap((item) => [item, ...flatten(item.children)]);
}

/*
 * Añade a cada capa su menú y avisa de la capa seleccionada.
 * openTable recibe la capa y el nombre de la vista; onSelect, el nombre de la vista y la capa, o null si no hay ninguna.
 * openProperties abre el panel de la capa seleccionada.
 */
export function initLayerLists(views, { openTable, openProperties, onSelect }) {
  const lists = {};

  const select = (viewName, item) => {
    const { selectedItems } = lists[viewName];
    if (item && selectedItems.at(0) === item) {
      return;
    }
    selectedItems.removeAll();
    if (item) {
      selectedItems.add(item);
    }
  };

  for (const list of document.querySelectorAll("arcgis-layer-list")) {
    const viewName = list.dataset.view;
    if (!views[viewName]) {
      continue;
    }

    lists[viewName] = list;
    list.listItemCreatedFunction = setUpItem;
    list.addEventListener("arcgisTriggerAction", ({ detail: { action, item } }) => {
      if (action.id === ZOOM_ACTION.id) {
        zoomToLayer(views[viewName], item.layer);
      } else if (action.id === PROPERTIES_ACTION.id) {
        select(viewName, item);
        openProperties();
      } else if (action.id === TABLE_ACTION.id) {
        openTable(item.layer, viewName);
      }
    });

    watchComponent(
      list,
      () => list.selectedItems.at(0)?.layer ?? null,
      (layer) => onSelect(viewName, layer)
    );
  }

  const getItems = (viewName) => flatten(lists[viewName].operationalItems);
  return {
    getLayers: (viewName) => getItems(viewName).map(({ layer }) => layer),
    // Una capa que no figura en la lista, como las del mapa base, quita la selección.
    selectLayer: (viewName, layer) => select(viewName, getItems(viewName).find((item) => item.layer === layer))
  };
}
