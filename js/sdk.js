const SDK_URL = "https://js.arcgis.com";
const MINIMUM_VERSION = "5.2";

function isSupported(version) {
  const [major, minor] = version.split(".").map(Number);
  const [minimumMajor, minimumMinor] = MINIMUM_VERSION.split(".").map(Number);
  return major > minimumMajor || (major === minimumMajor && minor >= minimumMinor);
}

// Carga el SDK, los componentes de mapa y Calcite en la versión indicada en config.json.
export async function loadSdk({ version }) {
  if (typeof version !== "string" || !/^\d+\.\d+$/.test(version)) {
    throw new Error(`El parámetro sdk.version de config.json debe tener el formato "${MINIMUM_VERSION}", entre comillas.`);
  }
  if (!isSupported(version)) {
    throw new Error(`La aplicación necesita ArcGIS Maps SDK for JavaScript ${MINIMUM_VERSION} o posterior y sdk.version indica ${version}.`);
  }

  const script = document.createElement("script");
  script.type = "module";
  script.src = `${SDK_URL}/${version}/`;

  await new Promise((resolve, reject) => {
    script.addEventListener("load", resolve);
    script.addEventListener("error", () => {
      reject(new Error(`No se ha podido cargar ArcGIS Maps SDK for JavaScript ${version}. Comprueba la conexión y que la versión exista.`));
    });
    document.head.append(script);
  });
}
