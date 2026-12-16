# Directrices de desarrollo ArcGIS

Estas reglas son obligatorias en cualquier desarrollo, modificación o refactorización del proyecto. Si una solución más sencilla entra en conflicto con ellas, prevalecen las reglas.

Para crear aplicaciones o añadir funcionalidades se usará la skill `crear-app-arcgis`, que contiene la plantilla, los patrones de código y la lista de verificación.

**Principio rector:** el Web Map o Web Scene es la fuente de verdad de la configuración cartográfica. La aplicación es la experiencia de interacción construida sobre él, no un visor que reproduce con código lo que ya ofrece la plataforma.

## 1. Tecnologías

- Usar solo HTML5, CSS3 y JavaScript ES6+ nativos, con ES Modules.
- No usar frameworks ni librerías de interfaz: React, Vue, Angular, Svelte, Next.js, Bootstrap, Tailwind CSS, jQuery o equivalentes.
- Usar ArcGIS Maps SDK for JavaScript y sus componentes para la parte geográfica, y Calcite Design System para la interfaz.
- Cualquier otra librería especializada debe estar justificada por una necesidad que no cubran las anteriores.

## 2. Versión del SDK

Versión de referencia: **5.2**.

```json
"sdk": { "version": "5.2" }
```

- Indicar la versión únicamente en `sdk.version` de `config.json`, como texto y con el formato `mayor.menor`. No escribirla en `index.html` ni en otros módulos.
- Cargar el SDK solo desde `js/sdk.js`, con el CDN oficial `https://js.arcgis.com/`. Esa carga ya incluye los componentes de mapa, Calcite y sus estilos.
- No sustituir en silencio una versión que falte, no sea válida o no exista. Mostrar el error.
- No usar versiones preliminares (`next`) en producción.
- Iniciar los proyectos nuevos con la última versión estable y actualizar aquí la versión de referencia.
- Actualizar la versión como un cambio independiente, tras revisar las notas de versión y verificar la aplicación. La 6.0 eliminará los widgets y otras APIs obsoletas.
- Consultar la [documentación oficial](https://developers.arcgis.com/javascript/latest/) antes de implementar una funcionalidad y comprobar que los ejemplos corresponden a la versión fijada.
- No usar APIs obsoletas cuando exista una alternativa vigente.

## 3. Componentes, no widgets

- Usar `arcgis-map` para 2D y `arcgis-scene` para 3D.
- Usar el componente oficial de Esri siempre que exista uno para la funcionalidad: búsqueda, leyenda, capas, edición, medición, impresión, etc.
- No usar widgets si existe un componente equivalente ni mezclar ambos modelos sin necesidad.
- Incluir siempre sobre el mapa, abajo a la derecha y en columna, los controles en este orden:
  1. Botón para contraer o mostrar el grupo siguiente.
  2. Grupo contraíble: búsqueda (`arcgis-search` dentro de `arcgis-expand`), pantalla completa (`arcgis-fullscreen`) y posición de origen (`arcgis-home`).
  3. `arcgis-zoom`, siempre visible.
  4. Botón de cambio entre 2D y 3D, solo con Web Map y Web Scene configurados.
- Mostrar estos controles sin sombra, con el fondo `--color-surface` y separados por `--map-controls-gap` (4 px).
- Ocultar el borde de foco azul del mapa y de la escena.
- Integrar los componentes mediante sus propiedades, atributos, eventos, métodos y slots.

## 4. Interfaz con Calcite

- Construir la interfaz con componentes de Calcite por defecto. Crear elementos propios solo si ninguno cubre la necesidad.
- Estructurar la aplicación con `calcite-shell` y sus slots, no con un layout propio.
- Incluir siempre una cabecera `calcite-navigation` con:
  - **A la izquierda:** logo, título y subtítulo debajo del título, leídos de `config.json`.
  - **A la derecha:** avatar e información del usuario que ha iniciado sesión, con la opción de cerrar sesión. Si hay OAuth y no hay sesión, la opción de iniciarla.
- Organizar el visor como Map Viewer, con un `calcite-shell-panel` a cada lado del mapa:
  - **Izquierda, contenido:** `calcite-action-bar` oscura con capas, mapas base, leyenda, marcadores e impresión.
  - **Derecha, herramientas:** `calcite-action-bar` clara con propiedades y efectos de capa, medición, edición y asistente de IA.
- Mostrar la lista de capas con ordenación, búsqueda, visibilidad y un menú por capa con **Acercar a capa**, **Mostrar propiedades** y **Mostrar tabla**. La tabla solo se ofrece en las capas que la admiten.
- Situar **Propiedades** como primera acción de la barra derecha, ligada a la capa seleccionada en la lista. Seleccionar una capa o usar **Mostrar propiedades** la activa y abre su panel; sin capa seleccionada, el panel se cierra y la acción queda desactivada. Cerrar el panel, con su botón o con la acción, quita la selección de la lista; pasar a otra herramienta la conserva. El panel incluye, como Map Viewer, un selector oscuro a todo el ancho de la cabecera, con las capas agrupadas en **Capas** y **Mapas base**, y los apartados de Map Viewer: información, simbología, apariencia, visibilidad, hora e intervalo de actualización. Solo se muestra lo que admite cada capa.
- Situar **Efectos** bajo Propiedades, con el mismo selector y la misma capa seleccionada, y reproducir el panel de Map Viewer. Solo está activa en 2D y con capas que admitan efectos:
  - **Capa entera:** lista de efectos con miniatura e interruptor, que se ordena arrastrando. Los ajustes de cada efecto se abren en una ventana junto al panel, con componentes de Calcite y las medidas de la de Map Viewer.
  - **Específico de entidad:** estilos recomendados para mapas base claros y oscuros. Las entidades destacadas se eligen con expresiones, en esa misma ventana.
- Mostrar las tablas de atributos (`arcgis-feature-table`) en un panel inferior redimensionable, que flota sobre el mapa con margen respecto a la interfaz, sin encogerlo ni tapar sus controles o la atribución, con una pestaña por capa y opciones para plegarlo y cerrarlo. Es la única excepción a los paneles laterales.
- Editar con `arcgis-editor`, en la barra derecha, y desde la tabla: geometría, atributos y adjuntos. Completar el editor con las herramientas avanzadas de ArcGIS Web Editor: copiar, pegar, dividir, fusionar, remodelar y añadir o restar a la forma. La selección es común al mapa, la tabla y el editor. Ofrecer solo lo que permitan el servicio, el Web Map y el usuario, sin forzar permisos con código. Si no hay ninguna capa editable, retirar la acción.
- No probar la edición con datos reales. Usar un servicio de pruebas.
- Mostrar el asistente de IA (`arcgis-assistant`) solo si el Web Map tiene embeddings y hay `portal.oauthAppId`. En los demás casos, retirar la acción. Avisar siempre en la interfaz de que las respuestas pueden contener errores.
- Fijar al final de la barra izquierda, sobre el botón de expandir, la acción **Información**. Abre un `calcite-dialog` modal con los apartados de `info` de `config.json`. Si no hay apartados, no se muestra.
- Dar a cada acción restante su propio `calcite-panel`, con título y botón de cierre. Solo puede haber un panel abierto por lado, y se acopla sin tapar el mapa.
- Añadir toda funcionalidad nueva como una acción con su panel en el lado que le corresponda, no como un elemento flotante sobre el mapa. Las únicas excepciones son los controles del mapa del apartado 3 y la ventana de ajustes de Efectos.
- Mostrar `calcite-loader` sobre el mapa desde que se abre la aplicación hasta que el mapa esté totalmente dibujado, y retirarlo con una transición suave de CSS. Retirarlo también si hay un error, para que el aviso sea visible.
- Definir los colores de la interfaz, incluidos los de los componentes de Calcite y ArcGIS, solo con las variables `--color-*` de `:root` en `style.css`. Cambiar un color debe requerir editar únicamente su variable.
- No escribir colores en otras reglas CSS, en el HTML ni en JavaScript, ni asignar tokens `--calcite-color-*` fuera del bloque que los enlaza con esas variables.
- No alterar con esos colores la simbología ni el mapa base.
- Personalizar con los tokens y variables documentados de Calcite. No modificar su Shadow DOM ni sus estilos internos.

## 5. Mapas desde el portal

- Inicializar siempre el mapa o la escena con el `item-id` de un Web Map o Web Scene existente, leído de `config.json`.
- Mostrar las vistas según los identificadores de `config.json`. Al menos uno es obligatorio:
  - **Solo `webMapId`:** vista 2D.
  - **Solo `webSceneId`:** vista 3D.
  - **Ambos:** una vista visible cada vez, con inicio en 2D y un botón para cambiar. El cambio conserva la posición, la escala y la rotación.
- Declarar el mapa, la escena y sus componentes dentro de un `<template>` en `index.html`. El módulo de ArcGIS lo inserta con su `item-id` después de validar la configuración y asignar la URL del portal. No declararlo fuera del `<template>` sin `item-id`.
- Conservar la configuración del elemento: capas, orden, simbología, etiquetas, ventanas emergentes, extensión, escalas, visibilidad, cámara, iluminación y terreno.
- Consumir preferentemente servicios publicados en ArcGIS Online o ArcGIS Enterprise.

Está prohibido:

- Crear mapas vacíos o reconstruir con código un Web Map existente.
- Añadir por separado capas que ya están en el Web Map o Web Scene.
- Sustituir la configuración del portal por otra equivalente en JavaScript.
- Inventar identificadores. Si falta uno, se pide al usuario o se deja pendiente de forma explícita.
- Sustituir en silencio un mapa no disponible por un mapa vacío.

## 6. Configuración y seguridad

- Guardar en `config.json` la versión del SDK, el título, el subtítulo, el logo, la información de la aplicación, la URL del portal, los identificadores, las URL de servicios y las opciones funcionales. No escribir esos valores en el código.
- Cargar y validar `config.json` antes de inicializar nada más.
- Informar claramente al usuario de los errores de configuración, carga y acceso. No usar valores inventados como recuperación silenciosa.
- Acceder al contenido privado exclusivamente con OAuth 2.0, mediante las clases de identidad del SDK y el identificador público de la aplicación en `portal.oauthAppId`.
- No pedir nunca usuario y contraseña dentro de la aplicación, tampoco con el formulario por defecto del SDK. El inicio de sesión se hace en la página de ArcGIS.
- Si el contenido es privado y falta `portal.oauthAppId`, informar del error y pedirlo al usuario.
- No guardar nunca en el proyecto contraseñas, tokens ni `client_secret`.

## 7. Estructura y modularidad

Estructura mínima:

```text
/
├── index.html
├── config.json
├── css/style.css
├── js/main.js
├── js/sdk.js
├── js/arcgis.js
├── js/session.js
├── js/header.js
├── js/panels.js
├── js/layer-list.js
├── js/layer-selection.js
├── js/layer-properties.js
├── js/effects-panel.js
├── js/feature-effects.js
├── js/effect-flyout.js
├── js/effect-items.js
├── js/layer-effects.js
├── js/layer-data.js
├── js/attribute-tables.js
├── js/editor.js
├── js/editing-tools.js
├── js/editing.js
├── js/assistant.js
├── js/info.js
├── js/tooltip.js
├── js/map-controls.js
├── js/view-switch.js
├── resources/img/logo.svg
└── resources/img/effects/
```

- **HTML:** estructura semántica y referencias. Sin bloques de CSS ni JavaScript.
- **CSS:** toda la presentación, el layout y la adaptación a pantallas.
- **`main.js`:** punto de entrada. Coordina la inicialización, sin concentrar la lógica funcional.
- **`sdk.js`:** validación de la versión y carga del SDK.
- **`arcgis.js`:** portal, creación de las vistas y operaciones geográficas. Sin interfaz general ni lógica de negocio.
- **`session.js`:** OAuth, usuario, inicio y cierre de sesión. Sin interfaz.
- **`header.js`:** contenido de la cabecera. Sin acceso al portal.
- **`panels.js`:** apertura y cierre de los paneles laterales. Sin lógica de cada herramienta.
- **`layer-list.js`:** menú y selección de capas.
- **`layer-selection.js`:** capa seleccionada y selector común a los paneles de capa.
- **`layer-properties.js`:** panel de propiedades de la capa seleccionada.
- **`effects-panel.js`:** panel Efectos y efectos de la capa entera.
- **`feature-effects.js`:** estilos y expresiones de los efectos de entidad.
- **`effect-flyout.js`:** ventana de ajustes de los efectos.
- **`effect-items.js`:** filas de las listas de efectos.
- **`layer-effects.js`:** lectura y aplicación de los efectos en la capa. Sin interfaz.
- **`layer-data.js`:** información y campos de tiempo de las capas. Sin interfaz.
- **`attribute-tables.js`:** pestañas y tablas de atributos del panel inferior.
- **`editor.js`:** disponibilidad del editor.
- **`editing-tools.js`:** barra de herramientas avanzadas de edición.
- **`editing.js`:** consulta y guardado de entidades. Sin interfaz.
- **`assistant.js`:** disponibilidad y textos del asistente de IA.
- **`info.js`:** ventana de información a partir de `config.json`.
- **`tooltip.js`:** texto de ayuda de las acciones laterales.
- **`map-controls.js`:** contraer y mostrar los controles del mapa.
- **`view-switch.js`:** vista visible y cambio entre 2D y 3D.
- **Resto de funcionalidades:** módulos propios con una única responsabilidad.

Además:

- La inicialización geográfica tiene un único punto de entrada. Los demás módulos no crean mapas ni configuran el portal.
- Los módulos se comunican con funciones explícitas, sin dependencias circulares ni variables globales innecesarias.
- La estructura se amplía solo cuando la complejidad lo justifica, sin archivos ni carpetas vacíos.

## 8. CSS y diseño responsive

- Gestionar el layout y la adaptación exclusivamente con CSS: Grid, Flexbox, media queries, unidades relativas, `clamp()`, `min()` y `max()`.
- No usar JavaScript para calcular tamaños o posiciones de la interfaz, detectar breakpoints ni cambiar el layout según el dispositivo.
- Declarar en `:root`, como variables CSS, los valores globales de color, tipografía, layout, espaciado, bordes, sombras, transiciones y `z-index`. No repetir esos valores en las reglas.
- Partir de los estilos para móvil y usar únicamente estos breakpoints:

| Rango | Media query |
|---|---|
| Tablet | `@media (min-width: 48rem)` |
| Portátil | `@media (min-width: 64rem)` |
| Escritorio y gran formato | `@media (min-width: 90rem)` |

- No declarar los breakpoints como variables CSS: `var()` no funciona en la condición de una media query. Redefinir dentro de ella las variables que cambien.
- Usar `@media not (min-width: …)`, con esos mismos valores, solo para reglas que no se puedan deshacer en un tamaño mayor, como ocultar el lado que no cabe.

## 9. Calidad

- Revisar si existe una implementación reutilizable antes de crear otra.
- Usar nombres descriptivos y comentarios solo cuando aporten contexto.
- No fragmentar el código sin motivo ni concentrarlo para reducir archivos.
- Gestionar los errores de forma explícita.

## 10. Antes de terminar

No se dará por terminado un desarrollo sin ejecutarlo en el navegador y comprobar que:

1. Se muestran las vistas configuradas en `config.json`, conservan su configuración y, si están las dos, se puede cambiar entre ellas sin perder la posición.
2. Los errores de configuración y de acceso se muestran al usuario.
3. No hay errores en la consola en el funcionamiento normal.
4. La interfaz es correcta en móvil, tablet, portátil y escritorio.
5. La cabecera muestra la identidad de la aplicación y el estado de la sesión, y permite cerrarla.
6. El loader cubre la carga y desaparece de forma suave, también cuando hay un error.
7. Los controles del mapa están abajo a la derecha, sin sombra, funcionan, y el grupo se contrae y se muestra.
8. Cada acción lateral abre y cierra su panel, y su componente funciona con el mapa.
9. El menú de cada capa funciona, Propiedades y Efectos solo están activas con una capa seleccionada que las admita, los efectos se aplican, la tabla se abre, se pliega y se cierra, y la edición solo se ofrece donde está permitida.
10. La acción Información abre su ventana con el contenido de `config.json`.
11. Las funcionalidades anteriores siguen operativas.

Se indicará expresamente lo que no se haya podido verificar.
