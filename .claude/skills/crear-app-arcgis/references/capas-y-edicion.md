# Capas, propiedades, tablas de atributos y edición

Documentación: [arcgis-layer-list](https://developers.arcgis.com/javascript/latest/references/map-components/components/arcgis-layer-list/), [arcgis-feature-table](https://developers.arcgis.com/javascript/latest/references/map-components/components/arcgis-feature-table/) y [arcgis-editor](https://developers.arcgis.com/javascript/latest/references/map-components/components/arcgis-editor/).

## Lista de capas

Las opciones se activan con atributos en `index.html`, en las dos vistas: `selection-mode="single"` (selección), `drag-enabled` (orden), `show-filter` y `min-filter-items` (búsqueda) y `show-errors` (capas que no cargan).

`js/layer-list.js` añade el menú de cada capa:

| Opción | Qué hace |
|---|---|
| Acercar a capa | Va a la extensión de la capa |
| Mostrar propiedades | Selecciona la capa y abre su panel de propiedades |
| Mostrar tabla | Abre su tabla. Solo si la capa tiene campos y admite consultas |

Para añadir otra, crear su acción (`id`, `icon` y `title`), incluirla en `actionsSections` y atenderla en `arcgisTriggerAction`.

Los cambios de orden, visibilidad y propiedades duran lo que la sesión. No se guardan en el Web Map.

## Propiedades de la capa

`js/layer-list.js` avisa de la capa seleccionada y `js/layer-properties.js` rellena el panel `#properties-panel`, declarado en `index.html`. Sin capa seleccionada, `panels.setBlocked` cierra el panel y desactiva la acción.

| Apartado | Propiedad de la capa |
|---|---|
| Información | Datos de la ficha del portal |
| Simbología | `legendEnabled` y `arcgis-legend` |
| Apariencia | `blendMode` y `opacity` |
| Visibilidad | `minScale` y `maxScale`, con `arcgis-slider-scale-range`, y `visibilityTimeExtent` |
| Hora | `useViewTime`, `timeInfo` y `arcgis-time-slider`. Solo con campos de fecha |
| Intervalo de actualización | `refreshInterval`, en minutos |

- El selector de capa es un `calcite-button` que abre un `calcite-popover` con un `calcite-list` de selección única. No sustituirlo por un `calcite-select`: no reproduce el de Map Viewer.
- Las capas del mapa base no están en la lista de capas. Elegir una quita la selección de la lista, y cambiar de mapa base cierra el panel.
- Cada apartado se oculta si la capa no tiene la propiedad. Para añadir otro, declarar un `calcite-block` y crear su función `render…`.
- En 3D, la combinación de colores solo existe en capas de teselas y grupos.
- El control de tiempo filtra todas las capas de la vista que tengan tiempo, no solo la seleccionada.
- El SDK no tiene un componente para editar el estilo. La simbología se cambia en Map Viewer.

## Tablas de atributos

`js/attribute-tables.js` abre cada tabla en una pestaña de `#tables-panel`. Una capa tiene una sola pestaña, y cada vista conserva las suyas al cambiar entre 2D y 3D.

- Los permisos se leen de la capa en `getEditingSupport`, en `js/arcgis.js`. Las propiedades `effective…` ya combinan servicio, Web Map y usuario.
- Doble clic en una celda la edita. El cambio **se guarda al confirmar**, sin botón de guardar. Para exigirlo, usar `auto-save-disabled`.
- La columna de adjuntos aparece si el servicio los admite.
- El redimensionado es el de `calcite-shell-panel` con `resizable`. No programarlo.
- Cada pestaña necesita un nombre en `tab`. Sin él, Calcite 5.2 muestra un error en la consola al cerrarla.
- El título muestra los registros y los seleccionados. Se actualiza con `watchComponent`, que espera a que el componente esté listo: antes, el SDK no detecta los cambios.
- La selección es común a la tabla, el mapa y el editor (`syncViewSelection` y `sync-view-selection`).
- El tamaño y el margen se ajustan con las variables `--tables-*`. La separación inferior es un desplazamiento (`--tables-offset`), no un margen: un margen encoge el mapa y deja una franja vacía. Desde tablet, el margen deja libres los controles del mapa; en móvil, la tabla se muestra sobre los paneles.

## Editor

`arcgis-editor` crea, modifica y elimina entidades: geometría, atributos y adjuntos. `js/editor.js` lo retira de las vistas sin capas editables, y `js/panels.js` quita la acción si no queda ninguna.

- Los formularios, las plantillas y las capas editables se configuran en el portal, no en el código.
- Si falta la acción Editar, comprobar que la edición esté activada en el servicio y en el Web Map, y que el usuario tenga permiso. Las capas alojadas pueden exigir iniciar sesión.
- El editor se desactiva si el mapa no es visible. Por eso en móvil ocupa solo la parte inferior (`--editor-height`) y oculta la tabla mientras está abierto.

### Herramientas avanzadas

`arcgis-editor` ya incluye mover, girar, escalar, editar vértices, dibujar curvas, dividir y fusionar. La barra `#editing-tools` da acceso directo a las dos últimas y añade las que le faltan respecto a ArcGIS Web Editor:

| Herramienta | Selección necesaria | Cómo funciona |
|---|---|---|
| Copiar y pegar | Una o más entidades de una capa | Elige la capa de destino, con la misma geometría, y si se pegan los atributos |
| Dividir | Una línea o un polígono | Flujo del editor |
| Fusionar | Dos o más líneas o polígonos de una capa | Flujo del editor |
| Remodelar, añadir y restar | Una línea o un polígono | Se dibuja, se revisa el resultado y se guarda |

- `js/editing-tools.js` decide qué está activo según la selección y los permisos. `js/editing.js` consulta y guarda.
- **Pegar guarda al momento**, en la misma posición, y deja seleccionadas las entidades nuevas para moverlas. Los adjuntos no se copian.
- Remodelar, añadir y restar guardan solo con el botón Guardar. Usan los operadores de geometría del SDK.
- El dibujo de curvas solo existe en 2D, y el servicio debe admitirlas.
- Para añadir otra, declarar su `calcite-action` con `data-tool` y su condición en `getAvailableTools`.

## Probar sin tocar datos reales

Guardar escribe en el servicio y no se puede deshacer. Usar una capa de pruebas. Con un servicio ajeno o de producción, comprobar solo que se abre el formulario y cancelar.
