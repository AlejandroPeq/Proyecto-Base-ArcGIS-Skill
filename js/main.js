import { configurePortal, createViews, waitUntilDrawn } from "./arcgis.js";
import { initAssistant } from "./assistant.js";
import { initAttributeTables } from "./attribute-tables.js";
import { initEditingTools } from "./editing-tools.js";
import { initEditor } from "./editor.js";
import { createEffectsTool } from "./effects-panel.js";
import { renderAppInfo, renderSession } from "./header.js";
import { initInfo } from "./info.js";
import { initLayerLists } from "./layer-list.js";
import { createPropertiesTool } from "./layer-properties.js";
import { initLayerSelection } from "./layer-selection.js";
import { initMapControls } from "./map-controls.js";
import { initPanels } from "./panels.js";
import { loadSdk } from "./sdk.js";
import { initSession } from "./session.js";
import { initViewSwitch } from "./view-switch.js";

const REQUIRED_PARAMETERS = ["sdk.version", "app.title", "portal.url"];

async function loadConfig() {
  const response = await fetch("config.json", { cache: "no-cache" });
  if (!response.ok) {
    throw new Error(`No se ha podido leer config.json (HTTP ${response.status}).`);
  }

  let config;
  try {
    config = await response.json();
  } catch {
    throw new Error("config.json no contiene un JSON válido.");
  }

  const missing = REQUIRED_PARAMETERS.filter((path) => {
    const [section, name] = path.split(".");
    return !config[section]?.[name];
  });
  if (missing.length > 0) {
    throw new Error(`Faltan parámetros obligatorios en config.json: ${missing.join(", ")}.`);
  }

  if (!config.portal.webMapId && !config.portal.webSceneId) {
    throw new Error("Indica en config.json portal.webMapId, portal.webSceneId o ambos.");
  }

  if (!URL.canParse(config.portal.url)) {
    throw new Error("El parámetro portal.url de config.json no es una URL válida.");
  }

  return config;
}

function hideLoader() {
  document.getElementById("map-loader").classList.add("map-loader--hidden");
}

function showError(error) {
  console.error(error);
  hideLoader();
  document.getElementById("error-message").textContent = error.message;
  const notice = document.getElementById("error");
  notice.hidden = false;
  notice.open = true;
}

async function loadViews(portal, accessHint) {
  try {
    return await createViews(
      document.getElementById("map-container"),
      document.getElementById("map-template"),
      portal
    );
  } catch (error) {
    throw new Error(`${error.message} ${accessHint}`, { cause: error });
  }
}

try {
  const { sdk, app, info, portal, assistant } = await loadConfig();
  await loadSdk(sdk);

  renderAppInfo(app);
  initInfo(info);

  await configurePortal(portal);
  const session = await initSession(portal);
  renderSession(session);

  const views = await loadViews(portal, session.accessHint);
  await Promise.all([initAssistant(views.map, portal, assistant), initEditor(views)]);
  const tables = initAttributeTables(views);
  const panels = initPanels(views);
  const propertiesTool = createPropertiesTool();
  const layerLists = initLayerLists(views, {
    openTable: tables.open,
    openProperties: () => panels.open(propertiesTool.panelId),
    onSelect: (viewName, layer) => layerSelection.setLayer(viewName, layer)
  });
  const layerSelection = initLayerSelection(views, panels, layerLists, [propertiesTool, createEffectsTool()]);
  const editingTools = await initEditingTools(views);
  initMapControls();
  initViewSwitch(views, (viewName) => {
    panels.setActiveView(viewName);
    tables.setActiveView(viewName);
    layerSelection.setActiveView(viewName);
    editingTools.setActiveView(viewName);
  });
  await waitUntilDrawn(views.map ?? views.scene);
  hideLoader();
} catch (error) {
  showError(error);
}
