# Interfaz con Calcite

Calcite se carga con el SDK, desde `js/sdk.js`: no hay que añadir otro script ni otra hoja de estilos. Si el SDK no carga, `style.css` oculta la interfaz y da al aviso de error un formato mínimo.

## Estructura base

```text
calcite-shell
├── calcite-navigation (slot="header")
│   ├── calcite-navigation-logo (slot="logo")     logo, título y subtítulo
│   └── div.header-user (slot="user")
│       ├── calcite-button                        Iniciar sesión
│       └── calcite-navigation-user               avatar, nombre y usuario
├── calcite-shell-panel#content-panel (slot="panel-start")
│   ├── calcite-action-bar.calcite-mode-dark      acciones de contenido
│   └── calcite-panel × n                         un panel por acción
├── main#map-container                            mapa
│   └── div#map-loader > calcite-loader           carga
├── calcite-shell-panel#tools-panel (slot="panel-end")
│   ├── calcite-action-bar                        acciones de herramientas
│   └── calcite-panel × n                         un panel por acción
└── calcite-shell-panel#tables-panel (slot="panel-bottom")
    └── calcite-panel#tables > calcite-tabs       tablas de atributos
template#map-template > arcgis-map, arcgis-scene  vistas con arcgis-popup y div.map-controls
calcite-dropdown                                  menú con Cerrar sesión
calcite-dialog#info-dialog (slot="dialogs")       ventana de información
calcite-notice                                    errores
```

La estructura se declara en `index.html`. `js/header.js` solo rellena los datos y muestra u oculta los elementos.

## Colores

Se cambian solo en las variables `--color-*` de `:root`, en `style.css`. Afectan a los componentes de Calcite, a los de ArcGIS y a los elementos propios.

| Variable | Dónde se ve |
|---|---|
| `--color-brand` | Botones principales, enlaces, pestaña activa, selección y foco |
| `--color-on-brand` | Texto sobre los botones principales |
| `--color-surface` | Paneles, barra derecha, ventanas, menús y controles del mapa |
| `--color-background` | Fondo de la aplicación y del loader |
| `--color-text`, `--color-border`, `--color-danger` | Texto, bordes y errores |
| `--color-header-surface`, `-text`, `-brand` | Cabecera. Por defecto, los colores generales |
| `--color-dark-*` | Barra izquierda y textos de ayuda |
| `--color-map-background` | Detrás del mapa, si el mapa base es semitransparente. No cambiarlo con el tema |

Por ejemplo, para usar un verde corporativo con la cabecera oscura:

```css
--color-brand: #1b7f4b;
--color-header-surface: #14532d;
--color-header-text: #ffffff;
--color-header-brand: #a7f3d0;
```

- Los tonos al pasar el ratón, al pulsar, del texto secundario y de los bordes suaves se calculan con `color-mix()`. No hay que definirlos.
- Los colores principales se asignan como valores literales, no con `var(--calcite-*)`: los tokens dependen de estas variables, no al revés.
- El enlace con los tokens está en `body`, no en `:root`. El SDK carga después su hoja de estilos con los valores por defecto en `:root` y los sobrescribiría.
- Para dar colores propios a otra zona, añadirla al grupo «Zonas con colores propios» y también al selector que asigna los tokens. Con solo lo primero, los tonos no se recalculan.
- Para un tema oscuro, cambiar las variables generales y poner `color-scheme: dark`.
- Para personalizar otro color, como el de éxito o aviso, crear su variable y enlazarla con el [token de Calcite](https://developers.arcgis.com/calcite-design-system/foundations/tokens/reference/) en el mismo bloque.
- Mantener un contraste mínimo de 4,5:1 entre texto y fondo, sobre todo entre `--color-on-brand` y `--color-brand`.
- El logo es una imagen y no cambia con estas variables.

## Cabecera

Título, subtítulo y logo proceden de la sección `app` de `config.json`. `title` es obligatorio; `subtitle` y `logo` son opcionales. El logo se guarda en `resources/img/`.

| Situación | Parte derecha de la cabecera |
|---|---|
| Sesión iniciada | Avatar, nombre y usuario, con un menú para cerrar sesión |
| OAuth configurado, sin sesión | Botón Iniciar sesión |
| Sin `oauthAppId` | Vacía |

`js/session.js` obtiene el usuario del portal y expone `user`, `signIn` y `signOut`. Si el usuario no tiene foto, Calcite muestra sus iniciales.

Al cerrar sesión se revocan las credenciales y se recarga la página. Si el mapa es privado, el usuario vuelve a la página de acceso de ArcGIS.

En móvil solo se muestra el avatar y el nombre aparece en el menú. Los títulos largos se recortan. Todo se controla con las variables `--header-*` de `style.css`.

## Barras de acciones y paneles

La referencia es Map Viewer: contenido del mapa a la izquierda, con barra oscura, y herramientas a la derecha, con barra clara.

| Lado | Acción | Componente en 2D | Componente en 3D |
|---|---|---|---|
| Izquierda | Capas | `arcgis-layer-list` | El mismo |
| Izquierda | Mapas base | `arcgis-basemap-gallery` | El mismo |
| Izquierda | Leyenda | `arcgis-legend` | El mismo |
| Izquierda | Marcadores | `arcgis-bookmarks` | El mismo |
| Izquierda | Imprimir | `arcgis-print` | No disponible |
| Derecha | Propiedades, [con una capa seleccionada](capas-y-edicion.md) | Panel propio, sin `data-view` | El mismo |
| Derecha | Efectos, [con una capa seleccionada](capas-y-edicion.md) | Panel propio, sin `data-view` | No disponible |
| Derecha | Medir distancia | `arcgis-distance-measurement-2d` | `arcgis-direct-line-measurement-3d` |
| Derecha | Medir superficie | `arcgis-area-measurement-2d` | `arcgis-area-measurement-3d` |
| Derecha | Editar, [si hay capas editables](capas-y-edicion.md) | `arcgis-editor` | El mismo |
| Derecha | Asistente de IA, [según el mapa](asistente-ia.md) | `arcgis-assistant` | No disponible |

### Añadir una acción

Solo hay que editar `index.html`. `js/panels.js` enlaza cada acción con su panel, conecta los componentes a su vista y crea el texto de ayuda.

1. Añadir la acción a un `calcite-action-group` del lado que corresponda:

   ```html
   <calcite-action data-panel="elevation-panel" icon="altitude" text="Perfil" disabled></calcite-action>
   ```

2. Añadir su panel en el mismo `calcite-shell-panel`, con un componente por vista compatible, indicada en `data-view`:

   ```html
   <calcite-panel id="elevation-panel" heading="Perfil de elevación" closable closed>
     <arcgis-elevation-profile data-view="map"></arcgis-elevation-profile>
     <arcgis-elevation-profile data-view="scene"></arcgis-elevation-profile>
   </calcite-panel>
   ```

Los iconos se eligen en la [galería de Calcite](https://developers.arcgis.com/calcite-design-system/icons/). Cada grupo se separa del siguiente con una línea.

### Comportamiento

- `data-view` es obligatorio: `map` para 2D y `scene` para 3D. La excepción es un panel con contenido propio para las dos vistas, que se marca con `data-any-view`. Solo se ve el componente de la vista activa. Si una acción no tiene componente para ella, se desactiva y su panel se cierra; si la vista no está configurada, la acción se retira.
- `initPanels` devuelve `open(id)`, para abrir un panel desde otro módulo, `onClose(id, callback)`, para saber que el usuario lo ha cerrado, y `setBlocked(id, true)`, para cerrarlo y desactivar su acción mientras no se cumpla una condición.
- Las acciones están en `disabled` hasta que el mapa está disponible y siguen así si hay un error.
- El componente recibe `referenceElement` la primera vez que se abre su panel, para no cargar los que no se usan.
- Si un componente necesita `referenceElement` desde que se crea, o es pesado, declararlo dentro de `<template data-view="…">` en su panel. `js/panels.js` lo crea al abrirlo.
- `arcgis-basemap-gallery` va siempre dentro de `<template>`. Pide su lista una sola vez, al crearse: si aún no conoce la escena, faltan todos los mapas base 3D.
- El mapa base fotorrealista de Google aparece en la galería de la escena si el usuario ha iniciado sesión y su organización lo tiene activado, también para aplicaciones personalizadas y con la URL de la aplicación entre los [sitios permitidos](https://doc.esri.com/en/arcgis-online/latest/administer/configure-map.html). No añadirlo con código.
- Cerrar un panel no borra el trabajo: una medición en curso continúa. En móvil permite abrir la herramienta, cerrar el panel y trabajar en el mapa.
- Los paneles reducen el mapa. Desde portátil puede haber uno abierto por lado. En tablet y móvil, el último lado abierto oculta el otro (`data-last-side`), y en móvil el panel ocupa toda la pantalla, salvo el del editor, que necesita el mapa visible. Se resuelve solo con CSS.
- Filtrar `calcitePanelClose` por `event.target`: los componentes de ArcGIS pueden contener paneles propios.
- Un `calcite-panel` cerrado conserva su hueco. `style.css` lo retira con `[closed]`.

## Ventana de información

La acción `#info-action` ocupa el slot `actions-end` de la barra izquierda, sobre el botón de expandir, y abre el `calcite-dialog` `#info-dialog`. `js/info.js` crea el contenido a partir de `config.json`:

```json
"info": {
  "title": "Información",
  "sections": [
    { "title": "Datos", "text": "Consulta la [ficha del mapa](https://www.arcgis.com/home/item.html?id=…)." }
  ]
}
```

- `title` es opcional. Se usa en la ventana y en la acción.
- Cada apartado necesita `title` y `text`. Si falta alguno, se muestra un error de configuración.
- Los enlaces se escriben como `[texto](url)`, con `http`, `https` o `mailto`, y se abren en otra pestaña. Si la URL contiene paréntesis, escribirlos como `%28` y `%29`.
- El resto se inserta como texto. No se interpreta HTML.
- Sin apartados, la acción no aparece. No rellenar con texto inventado: pedir el contenido al usuario.
- No depende del mapa, así que también funciona si este no carga.
- En móvil, Calcite muestra la ventana a pantalla completa.

## Carga del mapa

`#map-loader` está visible desde el HTML, así que también cubre la lectura de la configuración, la vuelta del inicio de sesión y la conexión con el portal. La cabecera permanece visible.

1. `createViews` resuelve cuando las vistas están listas. En ese momento las capas aún no se han dibujado.
2. `waitUntilDrawn` recibe la vista visible y espera a que `view.updating` sea `false`. Tiene un límite de 20 segundos (`LOAD_TIMEOUT_MS`) para que un servicio lento no deje el mapa oculto.
3. `hideLoader` añade la clase `map-loader--hidden` y CSS hace el fundido. `showError` también la llama.

- No retirar el loader con `arcgisViewReadyChange`: en las pruebas se emitió varios segundos antes de terminar el dibujado.
- La duración se ajusta con `--transition-loader`. Se anula con `prefers-reduced-motion`.
- Ocultar con `opacity` y `visibility`. `display: none` y el atributo `hidden` impiden la transición.
- Los módulos que necesiten el mapa visible se inicializan después de `hideLoader`.

## Componentes del mapa

Se declaran dentro de `arcgis-map` y de `arcgis-scene` en el `<template>` de `index.html`. Se conectan solos al mapa, sin código ni `reference-element`:

```html
<template id="map-template">
  <arcgis-map>
    <arcgis-popup slot="popup"></arcgis-popup>
    <div slot="bottom-right" class="map-controls">
      <calcite-button class="map-controls__toggle" kind="neutral"></calcite-button>
      <div class="map-controls__group">
        <arcgis-expand expand-icon="search" expand-tooltip="Buscar" collapse-tooltip="Cerrar búsqueda" mode="floating" placement="left">
          <arcgis-search></arcgis-search>
        </arcgis-expand>
        <arcgis-fullscreen element="map-container"></arcgis-fullscreen>
        <arcgis-home></arcgis-home>
      </div>
      <arcgis-zoom></arcgis-zoom>
      <calcite-button data-switch-to="scene" kind="neutral" icon-start="globe" label="Cambiar a la vista 3D" title="Cambiar a la vista 3D" hidden></calcite-button>
    </div>
  </arcgis-map>
  <!-- arcgis-scene repite la estructura, con el botón hacia data-switch-to="map". -->
</template>
```

- El orden es obligatorio. `.map-controls__group` es la parte contraíble; el zoom y el cambio de vista quedan siempre visibles.
- `js/map-controls.js` guarda el estado en `data-map-controls` de `calcite-shell`, común a las dos vistas, y CSS oculta el grupo. `arcgis-expand` no sirve para contraer la columna, porque abre su contenido en una ventana flotante.
- `arcgis-fullscreen` debe apuntar a `map-container`. Si solo ampliara una vista, el cambio 2D/3D no se vería en pantalla completa. Safari en iPhone no admite esta función.
- `arcgis-expand` usa `mode="floating"` para que el buscador no se abra como panel inferior en móvil.
- `arcgis-home` vuelve a la posición inicial guardada en el Web Map o la Web Scene.
- El botón `data-switch-to` cambia de vista. Su icono representa la vista de destino: `globe` para la escena y `map` para el mapa. `js/view-switch.js` solo lo muestra si están configuradas las dos.
- `arcgis-popup` sustituye al popup heredado del SDK, que desaparecerá en la 6.0. Además, en pantallas estrechas se dibuja por encima de los controles.
- El `<template>` es solo para controles de navegación del mapa. Las herramientas van en las barras de acciones.
- Para añadir otro control, incluirlo en `.map-controls__group` de las dos vistas.
- En las esquinas inferiores, el SDK coloca los componentes en fila. `div.map-controls` los pone en columna.
- Los controles no llevan sombra. La separación se ajusta con `--map-controls-gap`.

## Ampliar la interfaz

Usar los slots de `calcite-shell` en lugar de crear un layout propio:

| Necesidad | Componentes |
|---|---|
| Herramienta o contenido nuevo | Acción y `calcite-panel`, según «Añadir una acción» |
| Tabla de atributos | [Panel inferior existente](capas-y-edicion.md) |
| Ventanas modales | `calcite-dialog` en el slot `dialogs` |
| Avisos temporales | `calcite-alert` en el slot `alerts` |
| Navegación entre secciones | `calcite-menu` en el slot `content-start` de `calcite-navigation` |

Antes de usar un componente, consultar su página en la [documentación de Calcite](https://developers.arcgis.com/calcite-design-system/components/) y descartar las propiedades y slots obsoletos.

## Precauciones

- **Menús:** asignar el elemento a `referenceElement` desde JavaScript. El slot `trigger` de `calcite-dropdown` está obsoleto, y la referencia por texto no abrió el menú en las pruebas con la versión 5.2.
- **Estilos:** personalizar con los tokens `--calcite-*` o con las variables documentadas de cada componente. No modificar el Shadow DOM.
- **Colores:** usar las variables `--color-*`, según «Colores». También funcionan si el SDK no carga.
