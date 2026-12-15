# Ampliación de la arquitectura

Se parte de la estructura mínima de la plantilla y se amplía solo cuando hace falta:

- **Módulo nuevo:** cuando aparece una responsabilidad distinta de las de `main.js` y `arcgis.js`.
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
│   ├── core/          config.js, state.js
│   ├── arcgis/        arcgis.js, layers.js, queries.js
│   ├── ui/            navigation.js, panels.js
│   ├── services/      api.js, data.js
│   └── modules/       dashboard/, charts/, filters/, tables/, analysis/
└── resources/         fonts/, img/, video/
```

## Responsabilidades por área

| Área | Responsabilidad |
|---|---|
| `core/` | Configuración y estado general de la aplicación |
| `arcgis/` | Inicialización, acceso a capas, consultas espaciales, extensión, selección y visibilidad |
| `ui/` | Paneles, navegación, diálogos y actualización de elementos visuales |
| `services/` | Lectura y escritura en Feature Services y APIs externas, transformación de respuestas y errores de comunicación |
| `modules/` | Funcionalidades concretas con sus reglas de negocio: indicadores, gráficos, tablas, filtros, formularios y análisis |

## Comunicación con el mapa

Los módulos funcionales reciben el componente del mapa o usan las operaciones que exporta `arcgis.js`. No crean mapas, no configuran el portal y no acceden al mapa mediante variables globales.

```js
const map = await createMap(container, portal);
initFilters(map);
```

`main.js` coordina en este orden: configuración, servicios, interfaz, ArcGIS, espera del mapa y módulos funcionales.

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
