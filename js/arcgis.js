const LOAD_TIMEOUT_MS = 20000;
const EMBEDDINGS_RESOURCE = "embeddings-v01.json";

// El límite evita que un servicio lento bloquee la aplicación indefinidamente.
function withTimeout(promise) {
  return Promise.race([promise, new Promise((resolve) => setTimeout(resolve, LOAD_TIMEOUT_MS))]);
}

export async function configurePortal(portal) {
  const esriConfig = await $arcgis.import("@arcgis/core/config.js");
  esriConfig.portalUrl = portal.url;
}

function loadView(view, itemId, description, portalUrl) {
  view.setAttribute("item-id", itemId);

  return new Promise((resolve, reject) => {
    view.addEventListener("arcgisViewReadyChange", () => view.ready && resolve());
    view.addEventListener("arcgisLoadError", () => reject(new Error(`No se ha podido cargar ${description} ${itemId} desde ${portalUrl}.`)));
  });
}

// Inserta solo las vistas que tienen identificador en la configuración.
export async function createViews(container, template, { url, webMapId, webSceneId }) {
  const content = document.importNode(template.content, true);
  const map = webMapId ? content.querySelector("arcgis-map") : null;
  const scene = webSceneId ? content.querySelector("arcgis-scene") : null;

  const loading = [
    map && loadView(map, webMapId, "el Web Map", url),
    scene && loadView(scene, webSceneId, "la Web Scene", url)
  ];
  const elements = [map, scene].filter(Boolean);
  container.append(...elements);

  try {
    await Promise.all(loading);
  } catch (error) {
    elements.forEach((element) => element.remove());
    throw error;
  }
  return { map, scene };
}

// Los embeddings se generan en la configuración del Web Map y se guardan como recurso del elemento.
export async function hasEmbeddings(map) {
  try {
    const { resources } = await map.view.map.portalItem.fetchResources();
    return resources.some(({ resource }) => resource.path === EMBEDDINGS_RESOURCE);
  } catch (error) {
    console.warn("No se ha podido comprobar si el Web Map tiene embeddings.", error);
    return false;
  }
}

// arcgisViewReadyChange se emite antes de dibujar las capas; updating indica cuándo terminan.
export async function waitUntilDrawn(element) {
  const reactiveUtils = await $arcgis.import("@arcgis/core/core/reactiveUtils.js");

  await withTimeout(reactiveUtils.whenOnce(() => !element.view.updating));
}

// Solo cuenta las capas que el servicio, el Web Map y el usuario permiten editar.
export async function hasEditableLayers({ view: { map } }) {
  await withTimeout(Promise.allSettled(map.allLayers.map((layer) => layer.load()).toArray()));
  return map.editableLayers.length > 0;
}

export async function hasAttributeTable(layer) {
  try {
    await layer.load();
  } catch {
    return false;
  }
  return Boolean(layer.fields?.length && layer.capabilities?.operations?.supportsQuery !== false);
}

// Los valores «effective» tienen en cuenta los permisos del usuario. Solo existen en algunos tipos de capa.
export function getEditingSupport({ effectiveEditingEnabled, effectiveCapabilities, capabilities }) {
  return {
    canEdit: Boolean(effectiveEditingEnabled && effectiveCapabilities?.operations.supportsEditing),
    hasAttachments: Boolean(capabilities?.data?.supportsAttachment)
  };
}

// Observa una propiedad de un componente. Antes de que esté listo, el SDK no detecta sus cambios.
export function watchComponent(component, getValue, callback) {
  const start = async () => {
    const { watch } = await $arcgis.import("@arcgis/core/core/reactiveUtils.js");
    watch(getValue, callback, { initial: true });
  };
  component.addEventListener("arcgisReady", start, { once: true });
}

export async function zoomToLayer({ view }, layer) {
  await layer.load();
  try {
    await view.goTo(layer.fullExtent);
  } catch (error) {
    // El usuario puede mover el mapa antes de que termine la animación.
    if (error.name !== "AbortError" && error.name !== "view:goto-interrupted") {
      throw error;
    }
  }
}
