import { createEffectFlyout } from "./effect-flyout.js";
import { create, createEffectItem } from "./effect-items.js";
import { createFeatureEffects } from "./feature-effects.js";
import {
  applyLayerEffect,
  getDefaultValues,
  hasScaledParameters,
  readEffects,
  supportsEffects,
  supportsFeatureEffects
} from "./layer-effects.js";

const byId = (id) => document.getElementById(id);

// El selector de color solo admite el formato #rrggbb.
function toHexColor(color) {
  const context = document.createElement("canvas").getContext("2d");
  context.fillStyle = color;
  const [, ...channels] = context.fillStyle.match(/rgba?\((\d+), (\d+), (\d+)/) ?? [];
  return channels.length
    ? `#${channels.map((channel) => Number(channel).toString(16).padStart(2, "0")).join("")}`
    : context.fillStyle;
}

function createColorParameter({ label }, value, onChange) {
  const container = create("calcite-label", { scale: "s", textContent: label });
  const input = create("calcite-input", { type: "color", scale: "s", value: toHexColor(value) });
  input.addEventListener("calciteInputInput", () => onChange(input.value));
  container.append(input);
  return container;
}

function createNumberParameter({ label, min, max, step }, value, onChange) {
  const container = create("calcite-label", { scale: "s", textContent: label });
  const controls = create("div", { className: "effect-parameter" });
  const slider = create("calcite-slider", { min, max, step, value, ticks: max - min, labelTicks: true });
  slider.label = label;
  const input = create("calcite-input-number", { scale: "s", label, min, max, step, value: String(value) });

  slider.addEventListener("calciteSliderInput", () => {
    input.value = String(slider.value);
    onChange(slider.value);
  });
  input.addEventListener("calciteInputNumberChange", () => {
    const number = Math.min(Math.max(Number(input.value), min), max);
    input.value = String(number);
    slider.value = number;
    onChange(number);
  });
  controls.append(slider, input);
  container.append(controls);
  return container;
}

// Apartado Capa entera: activa, ajusta y ordena los efectos de la capa.
function createLayerEffects(flyout) {
  const list = byId("layer-effects-list");
  let layer;
  let view;
  let entries;

  const renderParameters = (entry) => {
    const { definition, values } = entry;
    // Los tamaños se fijan para la escala actual y, si procede, se ajustan al cambiarla.
    const change = () => {
      entry.scale = view.view.scale;
      applyLayerEffect(layer, entries);
    };
    const controls = definition.parameters.map((parameter, index) => {
      const createControl = parameter.type === "color" ? createColorParameter : createNumberParameter;
      return createControl(parameter, values[index], (value) => {
        values[index] = value;
        change();
      });
    });

    if (hasScaledParameters(definition)) {
      const label = create("calcite-label", {
        scale: "s",
        layout: "inline-space-between",
        textContent: "Ajustar automáticamente según la escala."
      });
      const toggle = create("calcite-switch", { scale: "s", checked: entry.scaled });
      toggle.addEventListener("calciteSwitchChange", () => {
        entry.scaled = toggle.checked;
        change();
      });
      label.append(toggle);
      controls.push(label);
    }
    flyout.setContent(...controls);
  };

  const openParameters = (entry, item) => {
    flyout.open({
      item,
      heading: entry.definition.label,
      onReset: () => {
        entry.values = getDefaultValues(entry.definition);
        entry.scale = view.view.scale;
        applyLayerEffect(layer, entries);
        renderParameters(entry);
      }
    });
    renderParameters(entry);
  };

  const createItem = (entry) => {
    const item = createEffectItem(entry.definition);
    item.classList.toggle("effect-item--enabled", entry.enabled);

    const toggle = create("calcite-switch", { slot: "actions-end", className: "effect-item__switch", checked: entry.enabled });
    toggle.label = entry.definition.label;
    toggle.addEventListener("calciteSwitchChange", () => {
      entry.enabled = toggle.checked;
      entry.scale = view.view.scale;
      item.classList.toggle("effect-item--enabled", entry.enabled);
      applyLayerEffect(layer, entries);
      if (entry.enabled) {
        openParameters(entry, item);
      } else if (flyout.isOpenFor(item)) {
        flyout.close();
      }
    });
    item.addEventListener("calciteListItemSelect", () => {
      if (entry.enabled) {
        openParameters(entry, item);
      }
    });
    item.append(toggle);
    return item;
  };

  list.addEventListener("calciteListOrderChange", () => {
    const order = Array.from(list.children, ({ value }) => value);
    entries.sort((a, b) => order.indexOf(a.definition.id) - order.indexOf(b.definition.id));
    applyLayerEffect(layer, entries);
  });

  return (currentLayer, currentView, currentEntries) => {
    layer = currentLayer;
    view = currentView;
    entries = currentEntries;
    list.replaceChildren(...entries.map(createItem));
  };
}

// Panel Efectos, con los mismos apartados que Map Viewer.
export function createEffectsTool() {
  // Conserva el orden y los ajustes de los efectos desactivados mientras dura la sesión.
  const states = new WeakMap();
  const scope = byId("effects-scope");
  const flyout = createEffectFlyout();
  const renderLayerEffects = createLayerEffects(flyout);
  const renderFeatureEffects = createFeatureEffects(flyout);
  let layer = null;

  const showScope = () => {
    flyout.close();
    byId("layer-effects").hidden = scope.value !== "layer";
    byId("feature-effects").hidden = scope.value !== "features";
  };
  scope.addEventListener("calciteSegmentedControlChange", showScope);

  return {
    panelId: "effects-panel",
    supports: supportsEffects,
    render: async (selected, view) => {
      layer = selected;
      flyout.close();
      if (!selected) {
        return;
      }
      // Si la capa no carga, se ofrecen solo los efectos de la capa entera.
      await Promise.allSettled([selected.load?.()]);
      if (layer !== selected) {
        return;
      }

      const state = states.get(layer) ?? readEffects(layer, view.view.scale);
      states.set(layer, state);
      renderLayerEffects(layer, view, state.layer);

      const supportsFeatures = supportsFeatureEffects(layer);
      scope.hidden = !supportsFeatures;
      if (supportsFeatures) {
        renderFeatureEffects(layer, state.features);
      } else {
        byId("effects-scope-layer").checked = true;
        byId("layer-effects").hidden = false;
        byId("feature-effects").hidden = true;
      }
    }
  };
}
