async function registerOAuth(portal) {
  const [OAuthInfo, identityManager] = await $arcgis.import([
    "@arcgis/core/identity/OAuthInfo.js",
    "@arcgis/core/identity/IdentityManager.js"
  ]);

  identityManager.registerOAuthInfos([
    new OAuthInfo({ appId: portal.oauthAppId, portalUrl: portal.url })
  ]);
}

export async function createMap(container, portal) {
  if (!globalThis.$arcgis) {
    throw new Error("No se ha podido cargar ArcGIS Maps SDK for JavaScript. Comprueba la conexión.");
  }

  // El portal debe quedar configurado antes de crear el componente.
  const esriConfig = await $arcgis.import("@arcgis/core/config.js");
  esriConfig.portalUrl = portal.url;

  if (portal.oauthAppId) {
    await registerOAuth(portal);
  }

  const map = document.createElement("arcgis-map");
  map.setAttribute("item-id", portal.webMapId);

  const ready = new Promise((resolve, reject) => {
    map.addEventListener("arcgisViewReadyChange", () => map.ready && resolve(map));
    map.addEventListener("arcgisLoadError", () => {
      map.remove();
      reject(new Error(
        `No se ha podido cargar el Web Map ${portal.webMapId} desde ${portal.url}. ` +
        "Comprueba que existe y que tienes acceso."
      ));
    });
  });

  container.append(map);
  return ready;
}
