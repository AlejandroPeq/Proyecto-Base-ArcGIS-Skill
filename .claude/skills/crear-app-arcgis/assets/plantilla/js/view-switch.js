const TRANSFER_MODULES = [
  "@arcgis/core/geometry/operators/projectOperator.js",
  "@arcgis/core/geometry/SpatialReference.js"
];

// En Web Mercator, la escala 2D se refiere al ecuador. La escala 3D es la real en la latitud del centro.
function getScaleFactor(view, latitude) {
  return view.type === "2d" && view.spatialReference.isWebMercator ? Math.cos((latitude * Math.PI) / 180) : 1;
}

async function transferViewpoint(source, target) {
  const [{ projectLoad, projectExecute }, SpatialReference] = await $arcgis.import(TRANSFER_MODULES);
  await projectLoad();

  const viewpoint = source.viewpoint.clone();
  const center = viewpoint.targetGeometry;
  const { latitude } = projectExecute(center, SpatialReference.WGS84);

  viewpoint.targetGeometry = projectExecute(center, target.spatialReference);
  viewpoint.scale *= getScaleFactor(source, latitude) / getScaleFactor(target, latitude);
  target.viewpoint = viewpoint;
}

// Muestra una vista y, si están configuradas las dos, activa los botones para cambiar entre ellas.
export function initViewSwitch(views, onChange) {
  const shell = document.querySelector("calcite-shell");
  const show = (name) => {
    shell.dataset.activeView = name;
    onChange(name);
  };

  show(views.map ? "map" : "scene");
  if (!views.map || !views.scene) {
    return;
  }

  // Sin ajuste a niveles de zoom, el mapa conserva la escala exacta de la escena.
  views.map.view.constraints.snapToZoom = false;

  for (const button of document.querySelectorAll("[data-switch-to]")) {
    const targetName = button.dataset.switchTo;
    button.hidden = false;

    button.addEventListener("click", async () => {
      const sourceName = shell.dataset.activeView;
      await transferViewpoint(views[sourceName].view, views[targetName].view);
      show(targetName);
      views[targetName].querySelector("[data-switch-to]").setFocus();
    });
  }
}
