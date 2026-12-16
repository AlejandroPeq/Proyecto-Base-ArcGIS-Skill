const THUMBNAILS = "resources/img/effects";

export const create = (tagName, properties) => Object.assign(document.createElement(tagName), properties);

export function createOptions(options, selected) {
  return options.map(({ value, label }) => create("calcite-option", { value, label, selected: value === selected }));
}

// Fila con miniatura, nombre y descripción, común a los efectos y a los estilos.
export function createEffectItem({ id, label, description }) {
  const item = create("calcite-list-item", { value: id, label, className: "effect-item" });
  const content = create("div", { slot: "content", className: "effect-item__content" });
  const text = create("div");
  text.append(
    create("div", { className: "effect-item__label", textContent: label }),
    create("div", { className: "effect-item__description", textContent: description })
  );
  content.append(create("img", { className: "effect-item__image", src: `${THUMBNAILS}/${id}.svg`, alt: "" }), text);
  item.append(content);
  return item;
}
