import {
  PRESET_GROUPS,
  applyFeatureEffect,
  getFieldKind,
  getFilterFields,
  getOperators,
  needsValue
} from "./layer-effects.js";
import { create, createEffectItem, createOptions } from "./effect-items.js";

const VALUE_INPUTS = { text: "calcite-input-text", number: "calcite-input-number", date: "calcite-input-date-picker" };
const VALUE_EVENTS = [
  "calciteSelectChange",
  "calciteInputTextInput",
  "calciteInputNumberInput",
  "calciteInputDatePickerChange"
];
const PRESETS = PRESET_GROUPS.flatMap(({ presets }) => presets);

const byId = (id) => document.getElementById(id);

function createValueInput({ field, value }) {
  const codedValues = field.domain?.type === "coded-value" ? field.domain.codedValues : null;
  if (!codedValues) {
    return create(VALUE_INPUTS[getFieldKind(field)], { scale: "s", label: "Valor", value, overlayPositioning: "fixed" });
  }
  const select = create("calcite-select", { scale: "s", label: "Valor" });
  const options = codedValues.map(({ code, name }) => ({ value: String(code), label: name }));
  select.append(...createOptions([{ value: "", label: "Elige un valor" }, ...options], value));
  return select;
}

function createExpression(expression, fields, { onChange, onRemove }) {
  const container = create("div", { className: "effect-expression" });
  const operator = create("calcite-select", { scale: "s", label: "Operador" });
  const valueContainer = create("div");

  const renderValue = () => {
    valueContainer.replaceChildren(...(needsValue(expression.operator) ? [createValueInput(expression)] : []));
  };
  const renderOperators = () => {
    operator.replaceChildren(...createOptions(getOperators(expression.field), expression.operator));
    renderValue();
  };

  const field = create("calcite-select", { scale: "s", label: "Campo" });
  field.append(
    ...createOptions(
      fields.map(({ name, alias }) => ({ value: name, label: alias || name })),
      expression.field.name
    )
  );
  field.addEventListener("calciteSelectChange", () => {
    expression.field = fields.find(({ name }) => name === field.value);
    expression.operator = getOperators(expression.field)[0].value;
    expression.value = "";
    renderOperators();
    onChange();
  });
  operator.addEventListener("calciteSelectChange", () => {
    expression.operator = operator.value;
    renderValue();
    onChange();
  });
  for (const event of VALUE_EVENTS) {
    valueContainer.addEventListener(event, ({ target }) => {
      expression.value = target.value;
      onChange();
    });
  }

  const header = create("div", { className: "effect-expression__header" });
  const remove = create("calcite-action", { icon: "trash", text: "Eliminar expresión", scale: "s" });
  remove.addEventListener("click", onRemove);
  header.append(create("span", { textContent: "Expresión" }), remove);

  renderOperators();
  container.append(header, field, operator, valueContainer);
  return container;
}

// Apartado Específico de entidad: un estilo y las expresiones que eligen qué entidades se destacan.
export function createFeatureEffects(flyout) {
  const toggle = byId("feature-effects-enabled");
  const list = byId("feature-effects-list");
  const items = new Map();
  let layer;
  let state;

  const apply = () => applyFeatureEffect(layer, state);

  const update = () => {
    toggle.checked = state.enabled;
    for (const [preset, item] of items) {
      item.selected = state.enabled && preset === state.preset;
      item.classList.toggle("effect-item--enabled", item.selected);
    }
  };

  const renderExpressions = () => {
    const { expressions, mapEffect } = state;
    const fields = getFilterFields(layer);

    const add = create("calcite-fab", { icon: "plus", text: "Agregar nuevo", textEnabled: true, kind: "neutral" });
    add.addEventListener("click", () => {
      expressions.push({ field: fields[0], operator: getOperators(fields[0])[0].value, value: "" });
      renderExpressions();
    });

    if (!expressions.length) {
      const hint = mapEffect?.filter
        ? "El mapa ya define las entidades destacadas. Si agregas una expresión, la sustituye."
        : "Agrega una o varias expresiones de consulta para destacar algunas entidades. Se restará importancia a las entidades que no coincidan con la consulta.";
      const empty = create("div", { className: "effect-query effect-query--empty" });
      empty.append(create("p", { textContent: hint }), add);
      flyout.setContent(empty);
      return;
    }

    const match = create("calcite-select", { scale: "s", label: "Coincidencia" });
    match.hidden = expressions.length < 2;
    match.append(
      ...createOptions(
        [
          { value: "all", label: "Coincidir con todas las expresiones" },
          { value: "any", label: "Coincidir con al menos una expresión" }
        ],
        state.matchAll ? "all" : "any"
      )
    );
    match.addEventListener("calciteSelectChange", () => {
      state.matchAll = match.value === "all";
      apply();
    });

    const query = create("div", { className: "effect-query" });
    query.append(
      match,
      ...expressions.map((expression) =>
        createExpression(expression, fields, {
          onChange: apply,
          onRemove: () => {
            expressions.splice(expressions.indexOf(expression), 1);
            apply();
            renderExpressions();
          }
        })
      ),
      add
    );
    flyout.setContent(query);
  };

  const choose = (preset) => {
    state.enabled = true;
    state.preset = preset;
    update();
    apply();
    flyout.open({ item: items.get(preset), heading: preset.label });
    renderExpressions();
  };

  for (const { heading, presets } of PRESET_GROUPS) {
    const group = create("calcite-list-item-group", { heading });
    for (const preset of presets) {
      const item = createEffectItem(preset);
      item.addEventListener("calciteListItemSelect", () => choose(preset));
      items.set(preset, item);
      group.append(item);
    }
    list.append(group);
  }

  toggle.addEventListener("calciteSwitchChange", () => {
    // Al activarlo sin un efecto definido en el mapa, se parte del primer estilo.
    if (toggle.checked && !state.preset && !state.mapEffect) {
      choose(PRESETS[0]);
      return;
    }
    state.enabled = toggle.checked;
    update();
    apply();
    if (!state.enabled) {
      flyout.close();
    }
  });

  return (currentLayer, currentState) => {
    layer = currentLayer;
    state = currentState;
    update();
  };
}
