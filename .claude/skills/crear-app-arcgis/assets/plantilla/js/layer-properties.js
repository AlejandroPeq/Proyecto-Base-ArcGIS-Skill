import { applyTimeFields, getBasemapLayers, getDateFields, getLayerInfo, watchBasemap } from "./layer-data.js";

const PANEL_ID = "properties-panel";
const DEFAULT_REFRESH_MINUTES = 1;
const MINIMUM_REFRESH_MINUTES = 0.1;
// En 3D, el SDK solo mezcla capas de teselas y grupos.
const SCENE_BLEND_TYPES = ["tile", "vector-tile", "web-tile", "open-street-map", "imagery-tile", "wcs", "wmts", "group"];

const byId = (id) => document.getElementById(id);
const create = (tagName, properties) => Object.assign(document.createElement(tagName), properties);
const toDateText = (date) => (date ? date.toLocaleDateString("sv") : "");

function replaceOptions(select, options, selected) {
  select.replaceChildren(
    ...options.map(({ value, label }) => create("calcite-option", { value, label, selected: value === selected }))
  );
}

function renderSelector(groups, current) {
  byId("properties-layer").textContent = current.title;
  byId("properties-layer-list").replaceChildren(
    ...groups
      .filter(({ layers }) => layers.length)
      .map(({ heading, layers }) => {
        const group = create("calcite-list-item-group", { heading });
        group.append(
          ...layers.map((layer) =>
            create("calcite-list-item", { value: layer.uid, label: layer.title, selected: layer === current })
          )
        );
        return group;
      })
  );
}

function renderInformation(layer, info) {
  const details = [
    ["Tipo", info.type],
    ["Propietario", info.owner],
    ["Actualización", info.modified?.toLocaleDateString()],
    ["Resumen", info.summary]
  ];
  byId("properties-details").replaceChildren(
    ...details
      .filter(([, value]) => value)
      .flatMap(([term, value]) => [create("dt", { textContent: term }), create("dd", { textContent: value })])
  );
  byId("properties-link").hidden = !info.url;
  byId("properties-link").href = info.url ?? "";
}

function renderSymbology(layer, view) {
  byId("properties-symbology").hidden = !("legendEnabled" in layer);
  byId("properties-legend-enabled").checked = layer.legendEnabled;
  byId("properties-legend").hidden = !layer.legendEnabled;
  byId("properties-legend").replaceChildren(create("arcgis-legend", { referenceElement: view, layerInfos: [{ layer }] }));
}

function renderAppearance(layer, view) {
  const supportsBlending = "blendMode" in layer && (view.view.type === "2d" || SCENE_BLEND_TYPES.includes(layer.type));
  byId("properties-blend").hidden = !supportsBlending;
  if (supportsBlending) {
    byId("properties-blend-mode").value = layer.blendMode;
  }
  byId("properties-transparency").value = Math.round((1 - layer.opacity) * 100);
}

function renderVisibility(layer, view) {
  const supportsScale = "minScale" in layer;
  byId("properties-scale").hidden = !supportsScale;
  byId("properties-scale-slider").replaceChildren(
    ...(supportsScale
      ? [create("arcgis-slider-scale-range", { referenceElement: view, layer, showScaleRangeIndicator: true })]
      : [])
  );

  const supportsDates = "visibilityTimeExtent" in layer;
  byId("properties-dates-option").hidden = !supportsDates;
  byId("properties-visibility").hidden = !supportsScale && !supportsDates;
  renderVisibilityDates(layer);
}

function renderVisibilityDates({ visibilityTimeExtent: extent }) {
  byId("properties-dates-enabled").checked = Boolean(extent);
  byId("properties-dates").hidden = !extent;
  byId("properties-dates").value = extent ? [toDateText(extent.start), toDateText(extent.end)] : "";
}

function renderTime(layer, view) {
  const fields = getDateFields(layer);
  byId("properties-time").hidden = !fields.length;
  if (!fields.length) {
    return;
  }

  const startField = layer.timeInfo?.startField ?? "";
  const options = [{ value: "", label: "Ninguno" }, ...fields.map(({ name, alias }) => ({ value: name, label: alias || name }))];
  replaceOptions(byId("properties-start-field"), options, startField);
  replaceOptions(byId("properties-end-field"), options, layer.timeInfo?.endField ?? "");
  byId("properties-end-field").disabled = !startField;
  byId("properties-view-time").checked = layer.useViewTime;
  renderTimeSlider(layer, view);
}

// El control deslizante filtra todas las capas de la vista que tienen tiempo.
function renderTimeSlider(layer, view) {
  const fullTimeExtent = layer.timeInfo?.fullTimeExtent;
  const { timeExtent } = view.view;
  byId("properties-time-filter-option").hidden = !fullTimeExtent;
  byId("properties-time-filter").checked = Boolean(timeExtent);
  byId("properties-time-slider").replaceChildren(
    ...(fullTimeExtent && timeExtent
      ? [create("arcgis-time-slider", { layout: "compact", mode: "time-window", fullTimeExtent, timeExtent, referenceElement: view })]
      : [])
  );
}

function renderTimeError(message) {
  const notice = byId("properties-time-error");
  notice.hidden = !message;
  notice.open = Boolean(message);
  byId("properties-time-error-message").textContent = message;
}

function renderRefresh({ refreshInterval }) {
  byId("properties-refresh").hidden = refreshInterval === undefined;
  byId("properties-refresh-enabled").checked = refreshInterval > 0;
  byId("properties-refresh-minutes-option").hidden = !(refreshInterval > 0);
  byId("properties-refresh-minutes").value = String(refreshInterval || DEFAULT_REFRESH_MINUTES);
}

// Panel ligado a la capa seleccionada en la lista. Sin selección, su acción queda desactivada.
export function initLayerProperties(views, panels, { getLayers, selectLayer }) {
  const selection = {};
  let activeView;
  let layer = null;

  const isBasemapLayer = (viewName, candidate) => getBasemapLayers(views[viewName]).includes(candidate);

  const render = async () => {
    const current = selection[activeView] ?? null;
    const view = views[activeView];
    layer = current;
    panels.setBlocked(PANEL_ID, !current);
    if (!current) {
      return;
    }

    renderSelector(
      [
        { heading: "Capas", layers: getLayers(activeView) },
        { heading: "Mapas base", layers: getBasemapLayers(view) }
      ],
      current
    );

    const info = await getLayerInfo(current);
    if (layer !== current) {
      return;
    }
    renderInformation(current, info);
    renderSymbology(current, view);
    renderAppearance(current, view);
    renderVisibility(current, view);
    renderTimeError("");
    renderTime(current, view);
    renderRefresh(current);
  };

  const changeTimeFields = async () => {
    const current = layer;
    let message = "";
    try {
      await applyTimeFields(current, byId("properties-start-field").value, byId("properties-end-field").value);
    } catch (error) {
      console.error(error);
      ({ message } = error);
    }
    if (layer === current) {
      renderTimeError(message);
      renderTime(current, views[activeView]);
    }
  };

  const listen = (id, event, handler) => byId(id).addEventListener(event, ({ currentTarget }) => handler(currentTarget));

  const setLayer = (viewName, selected) => {
    selection[viewName] = selected;
    if (viewName === activeView) {
      render();
      if (selected) {
        panels.open(PANEL_ID);
      }
    }
  };

  panels.onClose(PANEL_ID, () => {
    setLayer(activeView, null);
    selectLayer(activeView, null);
  });

  const popover = byId("properties-layer-popover");
  for (const [event, icon] of [["calcitePopoverBeforeOpen", "chevron-up"], ["calcitePopoverBeforeClose", "chevron-down"]]) {
    popover.addEventListener(event, () => {
      byId("properties-layer").iconEnd = icon;
    });
  }
  listen("properties-layer-list", "calciteListChange", ({ selectedItems: [item] }) => {
    const chosen = [...getLayers(activeView), ...getBasemapLayers(views[activeView])].find(({ uid }) => uid === item?.value);
    popover.open = false;
    if (!chosen || chosen === layer) {
      return;
    }
    if (isBasemapLayer(activeView, chosen)) {
      setLayer(activeView, chosen);
    }
    selectLayer(activeView, chosen);
  });
  listen("properties-legend-enabled", "calciteSwitchChange", ({ checked }) => {
    layer.legendEnabled = checked;
    byId("properties-legend").hidden = !checked;
  });
  listen("properties-blend-mode", "calciteSelectChange", ({ value }) => {
    layer.blendMode = value;
  });
  listen("properties-transparency", "calciteSliderInput", ({ value }) => {
    layer.opacity = 1 - value / 100;
  });
  listen("properties-dates-enabled", "calciteSwitchChange", ({ checked }) => {
    layer.visibilityTimeExtent = checked ? { start: new Date(), end: new Date() } : null;
    renderVisibilityDates(layer);
  });
  listen("properties-dates", "calciteInputDatePickerChange", ({ value: [start, end] }) => {
    layer.visibilityTimeExtent = {
      start: start ? new Date(`${start}T00:00:00`) : null,
      end: end ? new Date(`${end}T23:59:59`) : null
    };
  });
  listen("properties-start-field", "calciteSelectChange", changeTimeFields);
  listen("properties-end-field", "calciteSelectChange", changeTimeFields);
  listen("properties-view-time", "calciteSwitchChange", ({ checked }) => {
    layer.useViewTime = checked;
  });
  listen("properties-time-filter", "calciteSwitchChange", ({ checked }) => {
    const view = views[activeView];
    view.view.timeExtent = checked ? layer.timeInfo.fullTimeExtent.clone() : null;
    renderTimeSlider(layer, view);
  });
  listen("properties-refresh-enabled", "calciteSwitchChange", ({ checked }) => {
    layer.refreshInterval = checked ? DEFAULT_REFRESH_MINUTES : 0;
    renderRefresh(layer);
  });
  listen("properties-refresh-minutes", "calciteInputNumberChange", ({ value }) => {
    layer.refreshInterval = Math.max(Number(value), MINIMUM_REFRESH_MINUTES);
  });

  // Al cambiar de mapa base, su capa seleccionada deja de existir.
  for (const [viewName, view] of Object.entries(views).filter(([, element]) => element)) {
    watchBasemap(view, (basemap, previous) => {
      const layers = previous ? [...previous.referenceLayers, ...previous.baseLayers] : [];
      if (layers.includes(selection[viewName]) && !isBasemapLayer(viewName, selection[viewName])) {
        setLayer(viewName, null);
      }
    });
  }

  return {
    setLayer: (viewName, selected) => {
      // Las capas del mapa base no están en la lista: quitar allí la selección no les afecta.
      if (selected || !isBasemapLayer(viewName, selection[viewName])) {
        setLayer(viewName, selected);
      }
    },
    setActiveView: (viewName) => {
      activeView = viewName;
      render();
    }
  };
}
