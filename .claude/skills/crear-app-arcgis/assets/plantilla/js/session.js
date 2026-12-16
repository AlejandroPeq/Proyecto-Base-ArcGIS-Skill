// ArcGIS devuelve en la URL el motivo por el que no se ha completado el inicio de sesión.
function takeOAuthError() {
  const url = new URL(location.href);
  const error = url.searchParams.get("error");
  if (!error || !url.searchParams.has("state")) {
    return null;
  }

  ["error", "error_description", "state"].forEach((name) => url.searchParams.delete(name));
  history.replaceState(null, "", url);
  return error;
}

// Impide que el SDK pida credenciales por su cuenta al encontrar contenido privado.
async function disableSignInPrompt() {
  const esriConfig = await $arcgis.import("@arcgis/core/config.js");
  esriConfig.request.useIdentity = false;
}

async function loadSignedInUser(identityManager, portalUrl) {
  try {
    await identityManager.checkSignInStatus(`${portalUrl}/sharing`);
  } catch {
    return null;
  }

  const Portal = await $arcgis.import("@arcgis/core/portal/Portal.js");
  const portal = new Portal({ url: portalUrl, authMode: "immediate" });
  await portal.load();

  const { fullName, username, thumbnailUrl } = portal.user;
  return { fullName, username, thumbnailUrl };
}

function getAccessHint(oauthError) {
  if (oauthError === "access_denied") {
    return "Has cancelado el inicio de sesión.";
  }
  if (oauthError) {
    return `ArcGIS ha rechazado el inicio de sesión (${oauthError}).`;
  }
  return "Comprueba que existe y que tu usuario tiene acceso.";
}

export async function initSession({ url, oauthAppId }) {
  if (!oauthAppId) {
    await disableSignInPrompt();
    return {
      user: null,
      accessHint: "Comprueba que existe. Si es privado, configura portal.oauthAppId en config.json."
    };
  }

  const oauthError = takeOAuthError();
  const [OAuthInfo, identityManager] = await $arcgis.import([
    "@arcgis/core/identity/OAuthInfo.js",
    "@arcgis/core/identity/IdentityManager.js"
  ]);
  identityManager.registerOAuthInfos([new OAuthInfo({ appId: oauthAppId, portalUrl: url })]);

  const user = await loadSignedInUser(identityManager, url);
  if (oauthError && !user) {
    // Evita volver a redirigir en bucle tras cancelar.
    await disableSignInPrompt();
  }

  return {
    user,
    accessHint: getAccessHint(oauthError),
    signIn: () => identityManager.getCredential(`${url}/sharing`),
    signOut: () => {
      identityManager.destroyCredentials();
      location.reload();
    }
  };
}
