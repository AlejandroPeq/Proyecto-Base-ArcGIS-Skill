const PERCENT = { unit: "%", min: 0, max: 100, step: 1 };
const PIXELS = { unit: "px", min: 0, max: 20, step: 0.5 };

/*
 * Efectos de Map Viewer. Cada parámetro indica la función del SDK a la que pertenece
 * y se escribe en el orden en que aparece.
 */
const EFFECTS = [
  {
    id: "bloom",
    label: "Floración",
    description: "Agrega un brillo de color parecido al del neón.",
    parameters: [
      { name: "bloom", label: "Intensidad", unit: "", min: 0, max: 5, step: 0.1, value: 1.5 },
      { name: "bloom", label: "Radio", ...PIXELS, max: 5, value: 1 },
      { name: "bloom", label: "Umbral", ...PERCENT, value: 10 }
    ]
  },
  {
    id: "drop-shadow",
    label: "Sombreado",
    description: "Hace que los objetos parezcan flotar.",
    parameters: [
      { name: "drop-shadow", label: "Desplazamiento horizontal", ...PIXELS, min: -20, value: 2 },
      { name: "drop-shadow", label: "Desplazamiento vertical", ...PIXELS, min: -20, value: 2 },
      { name: "drop-shadow", label: "Desenfoque", ...PIXELS, value: 3 },
      { name: "drop-shadow", label: "Color", type: "color", value: "#000000" }
    ]
  },
  {
    id: "blur",
    label: "Desenfocar",
    description: "Desenfoca o suaviza los bordes de las entidades del mapa.",
    parameters: [{ name: "blur", label: "Intensidad", ...PIXELS, value: 2 }]
  },
  {
    id: "brightness-contrast",
    label: "Brillo y contraste",
    description: "Ajusta el nivel de claridad u oscuridad de las entidades del mapa.",
    parameters: [
      { name: "brightness", label: "Brillo", ...PERCENT, max: 200, value: 120 },
      { name: "contrast", label: "Contraste", ...PERCENT, max: 200, value: 120 }
    ]
  },
  {
    id: "grayscale",
    label: "Escala de grises",
    description: "Atenúa o elimina el color.",
    parameters: [{ name: "grayscale", label: "Intensidad", ...PERCENT, value: 100 }]
  },
  {
    id: "hue-rotate",
    label: "Rotación de tono",
    description: "Transforma los colores en relación con los demás.",
    parameters: [{ name: "hue-rotate", label: "Ángulo", unit: "deg", min: 0, max: 360, step: 1, value: 90 }]
  },
  {
    id: "saturate",
    label: "Saturar",
    description: "Aumenta o reduce la intensidad de los colores.",
    parameters: [{ name: "saturate", label: "Intensidad", ...PERCENT, max: 500, value: 200 }]
  },
  {
    id: "invert",
    label: "Invertir",
    description: "Transforma todos los colores en su opuesto, como en una imagen negativa.",
    parameters: [{ name: "invert", label: "Intensidad", ...PERCENT, value: 100 }]
  },
  {
    id: "sepia",
    label: "Sepia",
    description: "Convierte los colores en tonos de marrón para imitar las fotografías antiguas.",
    parameters: [{ name: "sepia", label: "Intensidad", ...PERCENT, value: 100 }]
  }
];

const SCALE_FACTORS = [4, 2, 1, 0.5, 0.25];

export const hasScaledParameters = ({ parameters }) => parameters.some(({ unit }) => unit === "px");
export const getDefaultValues = ({ parameters }) => parameters.map(({ value }) => value);

function parseValue({ type, unit, value }, argument) {
  if (argument === undefined) {
    return value;
  }
  if (type === "color") {
    return argument;
  }
  // Los porcentajes también se pueden escribir como proporción: 0.5 equivale a 50 %.
  return unit === "%" && !argument.endsWith("%") ? Number.parseFloat(argument) * 100 : Number.parseFloat(argument);
}

// Lee "blur(2px) sepia(50%)". Primero van los efectos activos, en su orden, y después el resto.
function parseEffect(text, { scaled, scale }) {
  const functions = new Map();
  for (const [, name, content] of (text ?? "").matchAll(/([a-z-]+)\(((?:[^()]|\([^()]*\))*)\)/gi)) {
    functions.set(name.toLowerCase(), content.match(/[a-z]+\([^()]*\)|[^\s,]+/gi) ?? []);
  }
  const order = [...functions.keys()];

  const entries = EFFECTS.map((definition) => {
    const { parameters } = definition;
    const enabled = parameters.some(({ name }) => functions.has(name));
    const values = parameters.map((parameter) => {
      // Si solo está una de las dos funciones de un efecto, la otra no cambia nada.
      if (enabled && !functions.has(parameter.name)) {
        return 100;
      }
      const index = parameters.filter(({ name }) => name === parameter.name).indexOf(parameter);
      return parseValue(parameter, functions.get(parameter.name)?.[index]);
    });
    const position = Math.min(...parameters.map(({ name }) => (functions.has(name) ? order.indexOf(name) : order.length)));
    return { definition, enabled, values, scaled: enabled ? scaled : true, scale, position };
  });
  return entries.sort((a, b) => a.position - b.position);
}

// Un efecto por escala es una lista de paradas. Se muestra la más cercana a la escala actual.
function readLayerEffect(effect, currentScale) {
  if (!Array.isArray(effect)) {
    return parseEffect(effect, { scaled: false, scale: currentScale });
  }
  const distance = ({ scale }) => Math.abs(Math.log(scale / currentScale));
  const [closest] = [...effect].sort((a, b) => distance(a) - distance(b));
  return parseEffect(closest?.value, { scaled: true, scale: closest?.scale ?? currentScale });
}

function formatEffect(entries, stopScale) {
  return entries
    .flatMap(({ definition: { parameters }, values, scaled, scale }) => {
      const factor = scaled && stopScale ? Math.min(Math.max(scale / stopScale, 0.25), 4) : 1;
      const argumentsByName = new Map();
      parameters.forEach(({ name, unit = "" }, index) => {
        const value = unit === "px" ? Number((values[index] * factor).toFixed(2)) : values[index];
        argumentsByName.set(name, [...(argumentsByName.get(name) ?? []), `${value}${unit}`]);
      });
      return [...argumentsByName].map(([name, list]) => `${name}(${list.join(", ")})`);
    })
    .join(" ");
}

// Al ajustar según la escala, los tamaños en píxeles crecen al acercarse y se reducen al alejarse.
export function applyLayerEffect(layer, entries) {
  const enabled = entries.filter((entry) => entry.enabled);
  const reference = enabled.find(({ definition, scaled }) => scaled && hasScaledParameters(definition));
  if (!enabled.length) {
    layer.effect = null;
  } else if (reference) {
    layer.effect = SCALE_FACTORS.map((factor) => {
      const scale = reference.scale * factor;
      return { scale, value: formatEffect(enabled, scale) };
    });
  } else {
    layer.effect = formatEffect(enabled);
  }
}

const SHADOW = "drop-shadow(2px, 2px, 3px)";
const BLOOM = "bloom(1.5, 1px, 10%)";
const GRAY = "grayscale(100%)";
const BLUR = "blur(3px)";
const TRANSPARENCY = "opacity(30%)";

// Estilos de Map Viewer: destacan unas entidades (included) y restan importancia al resto (excluded).
export const PRESET_GROUPS = [
  {
    heading: "Recomendado para mapas base claros",
    presets: [
      {
        id: "shadow-gray",
        label: "Sombreado + Gris",
        description: "Aplica el sombreado para destacar algunas entidades y una escala de grises para restar importancia a otras.",
        included: SHADOW,
        excluded: GRAY
      },
      {
        id: "strong-shadow",
        label: "Sombreado fuerte",
        description: "Aplica un fuerte sombreado para destacar algunas entidades.",
        included: "drop-shadow(4px, 4px, 5px) drop-shadow(1px, 1px, 2px)",
        excluded: null
      },
      {
        id: "shadow-transparency",
        label: "Sombreado + Transparencia",
        description: "Aplica el sombreado para destacar algunas entidades y semitransparencia para restar importancia a otras.",
        included: SHADOW,
        excluded: TRANSPARENCY
      },
      {
        id: "shadow-blur",
        label: "Sombreado + Desenfoque",
        description: "Aplica el sombreado para destacar algunas entidades y el desenfoque para restar importancia a otras.",
        included: SHADOW,
        excluded: BLUR
      },
      {
        id: "muted-blur",
        label: "Desenfoque atenuado",
        description: "Aplica desenfoque para restar importancia a algunas entidades.",
        included: null,
        excluded: BLUR
      },
      {
        id: "muted-gray",
        label: "Escala de grises atenuada",
        description: "Aplica la escala de grises para restar importancia a algunas entidades.",
        included: null,
        excluded: GRAY
      }
    ]
  },
  {
    heading: "Recomendado para mapas base oscuros",
    presets: [
      {
        id: "bloom-gray",
        label: "Eclosión + Gris",
        description: "Aplica la eclosión para destacar algunas entidades y una escala de grises para restar importancia a otras.",
        included: BLOOM,
        excluded: GRAY
      },
      {
        id: "bloom-blur",
        label: "Eclosión + Desenfoque",
        description: "Aplica la eclosión para destacar algunas entidades y el desenfoque para restar importancia a otras.",
        included: BLOOM,
        excluded: BLUR
      },
      {
        id: "bloom-transparency",
        label: "Eclosión + Transparencia",
        description: "Aplica la eclosión para destacar algunas entidades y semitransparencia para restar importancia a otras.",
        included: BLOOM,
        excluded: TRANSPARENCY
      },
      {
        id: "muted-blur-dark",
        label: "Desenfoque atenuado",
        description: "Aplica desenfoque para restar importancia a algunas entidades.",
        included: null,
        excluded: BLUR
      },
      {
        id: "muted-gray-dark",
        label: "Escala de grises atenuada",
        description: "Aplica la escala de grises para restar importancia a algunas entidades.",
        included: null,
        excluded: GRAY
      }
    ]
  }
];

export const supportsEffects = (layer, { view }) => view.type === "2d" && "effect" in layer;

export const supportsFeatureEffects = (layer) =>
  "featureEffect" in layer && Boolean(layer.fields?.length) && layer.featureReduction?.type !== "cluster";

// mapEffect es el efecto de entidad definido en el mapa. Se conserva hasta que el usuario lo cambia.
export function readEffects(layer, scale) {
  return {
    layer: readLayerEffect(layer.effect, scale),
    features: {
      enabled: Boolean(layer.featureEffect),
      mapEffect: layer.featureEffect ?? null,
      preset: null,
      expressions: [],
      matchAll: true
    }
  };
}

export function applyFeatureEffect(layer, { enabled, mapEffect, preset, expressions, matchAll }) {
  const where = createWhere(expressions, matchAll);
  const filter = where ? { where } : mapEffect?.filter;
  const { included, excluded } = preset ?? { included: mapEffect?.includedEffect, excluded: mapEffect?.excludedEffect };
  layer.featureEffect = enabled && filter ? { filter, includedEffect: included, excludedEffect: excluded } : null;
}

const EMPTY_OPERATORS = [
  { value: "is-null", label: "está en blanco" },
  { value: "is-not-null", label: "no está en blanco" }
];
const OPERATORS = {
  text: [
    { value: "=", label: "es" },
    { value: "<>", label: "no es" },
    { value: "contains", label: "contiene" },
    { value: "starts", label: "empieza por" },
    ...EMPTY_OPERATORS
  ],
  number: [
    { value: "=", label: "es" },
    { value: "<>", label: "no es" },
    { value: ">", label: "es mayor que" },
    { value: ">=", label: "es al menos" },
    { value: "<", label: "es menor que" },
    { value: "<=", label: "es como máximo" },
    ...EMPTY_OPERATORS
  ],
  date: [{ value: ">=", label: "es desde el" }, { value: "<", label: "es antes del" }, ...EMPTY_OPERATORS]
};
const FIELD_KINDS = {
  string: "text",
  "small-integer": "number",
  integer: "number",
  "big-integer": "number",
  single: "number",
  double: "number",
  oid: "number",
  date: "date",
  "date-only": "date"
};

export const getFieldKind = ({ type }) => FIELD_KINDS[type];
export const getFilterFields = ({ fields }) => fields.filter(getFieldKind);
export const getOperators = (field) => OPERATORS[getFieldKind(field)];
export const needsValue = (operator) => !EMPTY_OPERATORS.some(({ value }) => value === operator);

// Devuelve null si a la expresión le falta el valor.
function createCondition({ field, operator, value }) {
  if (!needsValue(operator)) {
    return `${field.name} ${operator === "is-null" ? "IS NULL" : "IS NOT NULL"}`;
  }
  if (!value) {
    return null;
  }

  const kind = getFieldKind(field);
  if (kind === "number") {
    return Number.isFinite(Number(value)) ? `${field.name} ${operator} ${Number(value)}` : null;
  }
  if (kind === "date") {
    return `${field.name} ${operator} DATE '${value}'`;
  }
  const text = value.replaceAll("'", "''");
  if (operator === "contains" || operator === "starts") {
    return `LOWER(${field.name}) LIKE '${operator === "contains" ? "%" : ""}${text.toLowerCase()}%'`;
  }
  return `${field.name} ${operator} '${text}'`;
}

function createWhere(expressions, matchAll) {
  return expressions
    .map(createCondition)
    .filter(Boolean)
    .map((condition) => `(${condition})`)
    .join(matchAll ? " AND " : " OR ");
}
