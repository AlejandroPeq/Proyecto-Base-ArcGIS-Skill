const LAYER_TYPES = {
  feature: "Capa de entidades",
  group: "Grupo de capas",
  "map-image": "Capa de imágenes de mapa",
  imagery: "Capa de imágenes",
  "imagery-tile": "Capa de teselas de imágenes",
  tile: "Capa de teselas",
  "vector-tile": "Capa de teselas vectoriales",
  scene: "Capa de escena",
  geojson: "GeoJSON",
  csv: "CSV",
  kml: "KML",
  wfs: "WFS",
  wms: "WMS",
  wmts: "WMTS"
};
const DATE_TYPES = ["date", "date-only"];

export async function getLayerInfo(layer) {
  // Si la capa o su ficha no cargan, se muestran los datos disponibles.
  await Promise.allSettled([layer.load?.(), layer.portalItem?.load()]);
  const { portalItem, type, url } = layer;
  return {
    type: LAYER_TYPES[type] ?? type ?? "Subcapa",
    owner: portalItem?.owner,
    modified: portalItem?.modified,
    summary: portalItem?.snippet,
    url: portalItem?.itemPageUrl ?? url
  };
}

// Las capas de referencia se dibujan sobre las de base.
export function getBasemapLayers({ view: { map } }) {
  const { referenceLayers, baseLayers } = map.basemap ?? {};
  return [...(referenceLayers ?? []), ...(baseLayers ?? [])];
}

export async function watchBasemap({ view }, callback) {
  const { watch } = await $arcgis.import("@arcgis/core/core/reactiveUtils.js");
  watch(() => view.map.basemap, callback);
}

// timeInfo solo existe en las capas que admiten tiempo.
export function getDateFields(layer) {
  return "timeInfo" in layer ? (layer.fields ?? []).filter(({ type }) => DATE_TYPES.includes(type)) : [];
}

// Activa el tiempo de la capa con los campos indicados y calcula su intervalo. Sin campo de inicio, lo desactiva.
export async function applyTimeFields(layer, startField, endField) {
  if (!startField) {
    layer.timeInfo = null;
    return;
  }

  const { features } = await layer.queryFeatures({
    where: layer.definitionExpression || "1=1",
    outStatistics: [
      { statisticType: "min", onStatisticField: startField, outStatisticFieldName: "time_start" },
      { statisticType: "max", onStatisticField: endField || startField, outStatisticFieldName: "time_end" }
    ]
  });
  // Algunos servicios devuelven los nombres en mayúsculas.
  const statistics = Object.fromEntries(
    Object.entries(features[0].attributes).map(([name, value]) => [name.toLowerCase(), value])
  );
  if (!statistics.time_start || !statistics.time_end) {
    throw new Error("Los campos elegidos no contienen fechas.");
  }

  layer.timeInfo = {
    startField,
    endField: endField || null,
    fullTimeExtent: { start: new Date(statistics.time_start), end: new Date(statistics.time_end) }
  };
}
