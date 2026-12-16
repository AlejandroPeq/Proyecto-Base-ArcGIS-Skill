import { getEditingSupport, watchComponent } from "./arcgis.js";

const TITLE_START_LENGTH = 15;
const TITLE_END_LENGTH = 12;

// Recorta por el centro: los nombres de capa suelen diferenciarse al principio y al final.
function shorten(title) {
  return title.length > TITLE_START_LENGTH + TITLE_END_LENGTH + 3
    ? `${title.slice(0, TITLE_START_LENGTH)}...${title.slice(-TITLE_END_LENGTH)}`
    : title;
}

function createTable(layer, view) {
  const { canEdit, hasAttachments } = getEditingSupport(layer);
  const table = document.createElement("arcgis-feature-table");
  table.referenceElement = view;
  table.layer = layer;
  table.editingEnabled = canEdit;
  table.attachmentsEnabled = hasAttachments;
  // La selección es común a la tabla, el mapa y el editor.
  table.syncViewSelection = true;
  watchComponent(
    table,
    () => [table.size, table.highlightIds.length],
    ([total, selected]) => {
      table.tableTitle = `${total.toLocaleString("es")} registros, ${selected} seleccionados`;
    }
  );
  return table;
}

// Panel inferior con una pestaña por capa. Cada vista conserva sus propias tablas.
export function initAttributeTables(views) {
  const shellPanel = document.getElementById("tables-panel");
  const panel = document.getElementById("tables");
  const tabs = document.getElementById("tables-tabs");
  const nav = document.getElementById("tables-nav");
  let entries = [];
  let activeView;

  const update = (selected) => {
    const visible = entries.filter(({ viewName }) => viewName === activeView);
    const current = selected ?? visible.find(({ title }) => title.selected) ?? visible.at(-1);
    for (const entry of entries) {
      entry.title.selected = entry === current;
      entry.tab.selected = entry === current;
    }
    panel.heading = `Pestañas abiertas: ${visible.length}`;
    panel.closed = !visible.length;
    shellPanel.hidden = !visible.length;
  };

  const close = (closing) => {
    closing.forEach(({ title, tab }) => {
      title.remove();
      tab.remove();
    });
    entries = entries.filter((entry) => !closing.includes(entry));
    update();
  };

  const open = (layer, viewName) => {
    let entry = entries.find((candidate) => candidate.layer === layer);
    if (!entry) {
      const title = document.createElement("calcite-tab-title");
      title.textContent = shorten(layer.title);
      title.title = layer.title;
      title.iconStart = "table";
      title.closable = true;
      const tab = document.createElement("calcite-tab");
      tab.append(createTable(layer, views[viewName]));
      // Sin nombre, Calcite falla al recalcular el orden cuando se retira una pestaña.
      title.tab = tab.tab = layer.uid;
      title.dataset.view = viewName;
      tab.dataset.view = viewName;

      entry = { layer, viewName, title, tab };
      entries.push(entry);
      nav.append(title);
      tabs.append(tab);
      title.addEventListener("calciteTabsClose", () => close([entry]));
    }
    panel.collapsed = false;
    update(entry);
  };

  // La tabla puede contener sus propios paneles.
  panel.addEventListener("calcitePanelClose", (event) => {
    if (event.target === panel) {
      close(entries.filter(({ viewName }) => viewName === activeView));
    }
  });

  return {
    open,
    setActiveView: (viewName) => {
      activeView = viewName;
      update();
    }
  };
}
