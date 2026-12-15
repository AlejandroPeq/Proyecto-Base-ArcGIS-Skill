import { createMap } from "./arcgis.js";

const REQUIRED_PORTAL_PARAMETERS = ["url", "webMapId"];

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

  const missing = REQUIRED_PORTAL_PARAMETERS.filter((name) => !config.portal?.[name]);
  if (missing.length > 0) {
    const names = missing.map((name) => `portal.${name}`).join(", ");
    throw new Error(`Faltan parámetros obligatorios en config.json: ${names}.`);
  }

  if (!URL.canParse(config.portal.url)) {
    throw new Error("El parámetro portal.url de config.json no es una URL válida.");
  }

  return config;
}

function showError(error) {
  console.error(error);
  const message = document.getElementById("error-message");
  message.hidden = false;
  message.textContent = error.message;
}

try {
  const { portal } = await loadConfig();
  const map = await createMap(document.getElementById("map-container"), portal);
  document.title = map.map.portalItem.title;
} catch (error) {
  showError(error);
}
