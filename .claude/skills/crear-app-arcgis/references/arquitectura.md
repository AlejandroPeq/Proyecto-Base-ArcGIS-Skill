# Ampliación de la arquitectura

Se parte de la estructura mínima de la plantilla y se amplía solo cuando hace falta:

- **Módulo nuevo:** cuando aparece una responsabilidad distinta de las de los módulos existentes.
- **Carpeta nueva:** cuando un área reúne dos o más módulos relacionados.
- **Área geográfica:** si necesita varios módulos, `js/arcgis.js` se mueve a `js/arcgis/arcgis.js`. Nunca coexisten ambos.
- **CSS:** `style.css` se divide cuando su tamaño lo justifique.

No se crean archivos ni carpetas vacíos.

## Estructura completamente ampliada

Es orientativa:

```text
/
├── index.html
├── config.json
├── css/
│   ├── style.css
│   ├── components.css
│   └── responsive.css
├── js/
│   ├── main.js
│   ├── core/          config.js, sdk.js, state.js, session.js
│   ├── arcgis/        arcgis.js, layer-data.js, layer-effects.js, editing.js, queries.js
│   ├── ui/            header.js, panels.js, layer-list.js, layer-selection.js, layer-properties.js, effects-panel.js, feature-effects.js, effect-flyout.js, effect-items.js, attribute-tables.js, editor.js, editing-tools.js, assistant.js, info.js, tooltip.js, map-controls.js, view-switch.js
│   ├── services/      api.js, data.js
│   └── modules/       dashboard/, charts/, filters/, tables/, analysis/
└── resources/         fonts/, img/, video/
```

## Responsabilidades por área

| Área | Responsabilidad |
|---|---|
| `core/` | Configuración, sesión y estado general de la aplicación |
| `arcgis/` | Inicialización, acceso a capas, consultas espaciales, extensión, selección y visibilidad |
| `ui/` | Cabecera, paneles, navegación, diálogos y actualización de elementos visuales |
| `services/` | Lectura y escritura en Feature Services y APIs externas, transformación de respuestas y errores de comunicación |
| `modules/` | Funcionalidades concretas con sus reglas de negocio: indicadores, gráficos, tablas, filtros, formularios y análisis |

## Comunicación con el mapa

Los módulos funcionales reciben las vistas (`views.map` y `views.scene`, `null` si no están configuradas) o usan las operaciones que exporta `arcgis.js`. No crean mapas, no configuran el portal y no acceden al mapa mediante variables globales.

```js
const views = await loadViews(portal, session.accessHint);
initFilters(views);
```

`main.js` coordina en este orden: configuración, SDK, identidad de la cabecera e información, portal, sesión, vistas, asistente de IA y editor, tablas, paneles, lista, propiedades y efectos de capas, herramientas de edición, controles, cambio de vista y módulos funcionales.

## Categorías de variables CSS

- **Identidad:** colores corporativos, de fondo, superficie, texto, estado y borde.
- **Tipografía:** familias, tamaños, pesos y alturas de línea.
- **Layout:** cabeceras, paneles, anchos máximos y espaciados.
- **Diseño:** radios, sombras, bordes, transiciones y `z-index`.

Las que cambian con la resolución se redefinen en `:root` dentro de las media queries:

```css
:root {
  --panel-width: 100%;
}

@media (min-width: 64rem) {
  :root {
    --panel-width: 22rem;
  }
}
```
