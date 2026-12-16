---
name: crear-app-arcgis
description: Crea o amplía aplicaciones web con ArcGIS Maps SDK for JavaScript, HTML, CSS y JavaScript nativos a partir de una plantilla probada. Úsala cuando se pida crear una aplicación, visor, mapa web o escena 3D con ArcGIS, añadir funcionalidades geográficas (leyenda, búsqueda, filtros, capas, gráficos, consultas), combinar vistas 2D y 3D, crear o modificar la interfaz con Calcite (cabecera, usuario, colores y tema, barras de acciones, paneles, controles del mapa, ventana de información), mostrar o editar tablas de atributos, geometrías y adjuntos, incorporar el asistente de IA del SDK (arcgis-assistant, embeddings, agentes), configurar el acceso OAuth a mapas privados o ampliar la estructura modular del proyecto.
---

# Crear aplicaciones ArcGIS

Las reglas obligatorias están en `.claude/rules/arcgis.md`. Esta skill explica cómo aplicarlas. Si hay conflicto, prevalecen las reglas.

## Crear una aplicación nueva

1. **Reunir los datos.** Se necesitan la URL de la organización, el identificador del Web Map, de la Web Scene o de ambos, el título, el subtítulo, el logo y el contenido de la ventana de información, y saber si el contenido es público. Si falta alguno, pedirlo o dejar el campo vacío en `config.json` e indicarlo al terminar. Nunca inventarlo.
2. **Copiar la plantilla.** Si el proyecto es una copia de este repositorio base, la aplicación ya está en la raíz: pasar al paso 3. Si no, copiar el contenido de `assets/plantilla/` a la raíz del proyecto. Si ya existen archivos con esos nombres, no sobrescribirlos: ampliar la aplicación existente. Si el destino es otro proyecto, copiar también `.claude/rules/arcgis.md`.
3. **Configurar.** Rellenar `config.json` con los datos del paso 1. Sustituir todos los valores de la aplicación anterior: identificadores, `oauthAppId`, textos, logo y enlaces de `info`.
4. **Adaptar.** Si combina 2D y 3D o necesita OAuth, leer [references/inicializacion.md](references/inicializacion.md). Para cambiar los colores, la cabecera, el loader o añadir paneles, leer [references/interfaz.md](references/interfaz.md). Para cambiar la lista de capas, sus propiedades, sus efectos, las tablas o la edición, leer [references/capas-y-edicion.md](references/capas-y-edicion.md). Si el Web Map tiene embeddings o se pide IA, leer [references/asistente-ia.md](references/asistente-ia.md).
5. **Añadir funcionalidades**, solo las solicitadas. Seguir el apartado siguiente.
6. **Verificar** con la lista final.

La plantilla usa Calcite y muestra una cabecera con la identidad de la aplicación y el usuario, barras de acciones con paneles a ambos lados, al estilo de Map Viewer, y en el centro un Web Map, una Web Scene o ambos con un botón de cambio 2D/3D, con controles abajo a la derecha (búsqueda, pantalla completa, posición de origen y zoom), cubierto por un loader hasta que termina de dibujarse. También valida la configuración y presenta los errores:

| Archivo | Contenido |
|---|---|
| `index.html` | Estructura con `calcite-shell`, cabecera, `<template>` del mapa y la escena con sus componentes, loader y aviso de error |
| `config.json` | Secciones `sdk` (versión), `app` (título, subtítulo y logo), `info` (ventana de información), `portal` (URL, Web Map, Web Scene y OAuth) y `assistant` (textos del asistente de IA) |
| `css/style.css` | Variables globales, ajustes de la cabecera, mapa, transición del loader y aviso de error |
| `js/main.js` | Carga y validación de la configuración, coordinación y errores |
| `js/sdk.js` | Validación de la versión y carga del SDK |
| `js/arcgis.js` | Portal, inserción de las vistas y espera a que se dibujen |
| `js/session.js` | OAuth, usuario, inicio y cierre de sesión |
| `js/header.js` | Contenido de la cabecera y menú de usuario |
| `js/panels.js` | Apertura y cierre de los paneles laterales |
| `js/layer-list.js` | Menú y selección de capas |
| `js/layer-selection.js` | Capa seleccionada y selector común a Propiedades y Efectos |
| `js/layer-properties.js`, `js/layer-data.js` | Panel de propiedades de la capa seleccionada y sus datos |
| `js/effects-panel.js`, `js/feature-effects.js` | Panel Efectos: capa entera y específico de entidad |
| `js/effect-flyout.js`, `js/effect-items.js` | Ventana de ajustes y filas de las listas de efectos |
| `js/layer-effects.js` | Catálogo de efectos y estilos, y su aplicación en la capa |
| `js/attribute-tables.js` | Panel inferior con las tablas de atributos |
| `js/editor.js` | Disponibilidad del editor |
| `js/editing-tools.js`, `js/editing.js` | Herramientas avanzadas de edición y guardado de entidades |
| `js/assistant.js` | Disponibilidad y textos del asistente de IA |
| `js/info.js` | Ventana de información |
| `js/tooltip.js` | Texto de ayuda de las acciones laterales |
| `js/map-controls.js` | Contraer y mostrar los controles del mapa |
| `js/view-switch.js` | Vista visible y cambio entre 2D y 3D |
| `resources/img/logo.svg` | Logo genérico, que se debe sustituir |
| `resources/img/effects/` | Miniaturas del panel Efectos, con el identificador de cada efecto |

## Añadir una funcionalidad

1. Comprobar si el Web Map ya la resuelve (simbología, etiquetas, ventanas emergentes, visibilidad). En ese caso, configurarla en el portal, no en el código.
2. Buscar un componente oficial en la [documentación de componentes](https://developers.arcgis.com/javascript/latest/components/) y confirmar que corresponde a la versión fijada del SDK.
3. Añadirla como una acción con su panel, a la izquierda si es contenido del mapa o a la derecha si es una herramienta, según [references/interfaz.md](references/interfaz.md). Si basta con un componente oficial, solo se edita `index.html`.
4. Antes de crear o mover módulos, leer [references/arquitectura.md](references/arquitectura.md).
5. Si necesita lógica propia, inicializarla desde `main.js` cuando `createViews` haya terminado, pasándole las vistas como parámetro. `views.map` o `views.scene` es `null` si no está configurada.

## Cambiar la versión del SDK

1. Leer las [notas de versión](https://developers.arcgis.com/javascript/latest/release-notes/) y buscar cambios que afecten a los componentes y módulos usados.
2. Cambiar `sdk.version` en `config.json`. No hay que tocar el código.
3. Abrir la aplicación y mirar en la consola la versión cargada. Si termina en `next`, es preliminar: sirve para probar, no para producción. El CDN puede ofrecerla antes de su publicación.
4. Repasar la lista de verificación completa y los avisos de obsolescencia de la consola.
5. Si se adopta como referencia, actualizarla en `.claude/rules/arcgis.md` y en el `config.json` de la plantilla.

`MINIMUM_VERSION`, en `js/sdk.js`, es la versión más antigua con la que funciona el código. Se sube solo cuando se usa una función que no existe en las anteriores.

## Mantener el proyecto base

Solo se aplica al modificar este repositorio base, no las aplicaciones creadas a partir de él.

- Un cambio común a todas las aplicaciones se hace en la raíz y se copia en `assets/plantilla/`. `index.html`, `css/`, `js/` y `resources/` deben ser idénticos en ambos sitios.
- `config.json` no se copia. El de la plantilla lleva las mismas claves, sin identificadores ni contenido propio.
- Lo obligatorio se añade a `.claude/rules/arcgis.md`. La forma de hacerlo, a esta skill.
- Lo específico de una aplicación no se incorpora a la plantilla.

## Verificar antes de terminar

Ejecutar la aplicación en un servidor local y comprobarla en el navegador. No funciona abriendo `index.html` directamente, porque `fetch()` no puede leer `config.json`.

```
python -m http.server 8080
```

**ArcGIS**
- El Web Map o Web Scene existe, es accesible y carga conservando su configuración original.
- El componente recibe su `item-id` desde `config.json`.
- Solo con Web Map o solo con Web Scene, no aparece el botón de cambio. Con ambos, el cambio conserva la posición, la escala y la rotación.
- Los controles del mapa están abajo a la derecha, sin sombra, y funcionan. El botón superior contrae búsqueda, pantalla completa y posición de origen, y deja visible el zoom.
- La pantalla completa abarca las dos vistas y permite cambiar entre 2D y 3D.
- No hay capas duplicadas ni más de un punto de inicialización geográfica.
- La consola muestra la versión del SDK indicada en `sdk.version`, sin el sufijo `next`.

**Errores**
- Con parámetros obligatorios vacíos, o con una versión del SDK no válida o inexistente, se muestra un mensaje claro.
- Con un identificador inexistente se muestra un mensaje claro y no queda un mapa vacío.
- Con contenido privado, el acceso es por OAuth y nunca aparece un formulario de contraseña en la aplicación.

**Cabecera y sesión**
- El logo, el título y el subtítulo proceden de `config.json`.
- Con sesión iniciada se ven el avatar y el nombre, y el menú permite cerrar sesión.
- Con OAuth y sin sesión se ofrece iniciarla.

**Paneles**
- Cada acción abre y cierra su panel, y el componente funciona con el mapa.
- Al cambiar entre 2D y 3D, cada panel muestra el componente de la vista visible. En 3D, la galería incluye los mapas base 3D.
- Desde portátil puede haber un panel abierto por lado. En tablet y móvil, uno solo.
- Si el mapa no carga, las acciones siguen desactivadas, salvo Información.
- Información abre la ventana con los apartados de `config.json` y sus enlaces. Sin apartados, la acción no aparece.

**Capas, tablas y edición**
- Las capas se pueden ordenar, buscar y ocultar. El menú acerca a la capa, abre sus propiedades y abre su tabla.
- Al seleccionar una capa se abre Propiedades, o se mantiene Efectos si estaba abierto. Al quitar la selección, el panel se cierra y las dos acciones quedan desactivadas. Al cerrar el panel, la capa se desmarca en la lista. Cada vista conserva su selección.
- Cada efecto cambia el mapa al activarlo y abre su ventana de ajustes. Se puede restablecer, ordenar arrastrando y desactivar. La ventana cabe en pantalla también en móvil y desaparece al cerrar el panel.
- Con un estilo y una expresión, unas entidades se destacan y el resto pierde importancia. En 3D, Efectos está desactivada.
- La tabla flota sobre el mapa con margen, sin franja vacía debajo, y no tapa los controles ni la atribución. Muestra el número de registros y de seleccionados.
- La tabla se redimensiona, se pliega y se cierra. Cada capa tiene una sola pestaña, y cada vista, las suyas.
- Con capas editables aparece Editar y las celdas se modifican con doble clic. Sin ellas, la acción no aparece y la tabla es de solo lectura.
- Con adjuntos en el servicio, aparecen en la tabla y en el editor.
- Las herramientas avanzadas se activan según la selección: una entidad para dividir, remodelar, añadir o restar; dos o más para fusionar. Cancelar no deja dibujos en el mapa.
- Guardar cambios se prueba solo con un servicio de pruebas. Si no hay ninguno, indicarlo al terminar.

**Asistente de IA**
- La acción aparece solo con embeddings y `oauthAppId`, y se desactiva en 3D.
- Con sesión iniciada, responde a una pregunta y mueve o filtra el mapa. Lo comprueba el usuario.

**Carga**
- El loader cubre el mapa hasta que está dibujado y se desvanece de forma suave.
- Ante un error, el loader se retira y se ve el aviso.

**Diseño**
- La interfaz es correcta en móvil, tablet, portátil y escritorio.
- El layout depende solo de CSS y los valores globales usan variables.
- Al cambiar `--color-brand` cambian botones, enlaces, pestañas y selección. El texto se lee bien sobre todos los fondos, y el mapa no cambia.

**Código**
- No hay errores en la consola en el funcionamiento normal.
- Cada módulo tiene una responsabilidad y no hay código duplicado.
- Las funcionalidades anteriores siguen operativas.

Si se usan valores de prueba en `config.json`, restaurar los originales. Al terminar, indicar lo que no se haya podido verificar, por ejemplo el acceso a contenido privado.
