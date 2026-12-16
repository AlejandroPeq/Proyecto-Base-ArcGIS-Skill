# Proyecto-Base-ArcGIS-Skill
Proyecto base definido con reglas para crear aplicaciones me diante IA con instrucciones definidas de control

## Cómo usarlo

1. Copia este repositorio y ábrelo con Claude Code.
2. Rellena `config.json` con los datos de tu aplicación y cambia el logo en `resources/img/`.
3. Pide las funcionalidades que necesites. Las reglas y la skill se aplican a partir de ahí.

| Ubicación | Contenido |
|---|---|
| `.claude/rules/arcgis.md` | Reglas obligatorias. Se cargan en todas las sesiones |
| `.claude/skills/crear-app-arcgis/` | Guía para crear y ampliar aplicaciones, con la plantilla y la lista de verificación |
| Raíz | Aplicación base en funcionamiento |

## Configuración

La aplicación usa Calcite Design System y muestra un Web Map, una Web Scene o ambos bajo una cabecera con logo, título, subtítulo y usuario, con barras de acciones y paneles a ambos lados. Los parámetros se definen en `config.json`:

| Parámetro | Descripción |
|---|---|
| `sdk.version` | Versión de ArcGIS Maps SDK for JavaScript, entre comillas, por ejemplo `"5.2"`. La mínima es la 5.2 |
| `app.title` | Título de la aplicación |
| `app.subtitle` | Subtítulo. Opcional |
| `app.logo` | Ruta del logo, por ejemplo `resources/img/logo.svg`. Opcional |
| `info.title` | Título de la ventana de información. Opcional |
| `info.sections` | Apartados de la ventana, cada uno con `title` y `text`. Sin apartados, el botón no aparece |
| `portal.url` | URL de la organización, por ejemplo `https://miorganizacion.maps.arcgis.com` |
| `portal.webMapId` | Identificador de elemento del Web Map. Vista 2D |
| `portal.webSceneId` | Identificador de elemento de la Web Scene. Vista 3D |
| `portal.oauthAppId` | Identificador de cliente OAuth. Obligatorio si el contenido es privado. Registra `http://localhost:8080` como URL de redirección para usarlo en local |
| `assistant.entryMessage` | Mensaje inicial del asistente de IA. Opcional |
| `assistant.suggestedPrompts` | Preguntas sugeridas. Opcional |

Hay que indicar al menos uno de los dos identificadores. Si están los dos, la aplicación se abre en 2D y un botón permite cambiar entre 2D y 3D conservando la posición.

El asistente de IA aparece en la barra derecha si el Web Map tiene embeddings y hay `portal.oauthAppId`. Cada usuario debe iniciar sesión con una cuenta que tenga permiso para usar asistentes de IA.

Al seleccionar una capa en la lista se abren sus propiedades en la barra derecha: simbología, transparencia, modo de combinación, rango visible, tiempo y actualización. Los cambios duran lo que la sesión.

Debajo de Propiedades está **Efectos**, como en Map Viewer, disponible en 2D. **Capa entera** aplica efectos como brillo, sombra, desenfoque o escala de grises a toda la capa. **Específico de entidad** destaca las entidades que cumplen unas expresiones y resta importancia al resto. Tampoco se guardan en el Web Map.

Desde el menú de cada capa se abre su tabla de atributos, en la parte inferior. Si el servicio, el Web Map y el usuario lo permiten, se pueden editar los datos y los adjuntos en la tabla, y también la geometría con **Editar**, en la barra derecha. El editor incluye copiar, pegar, dividir, fusionar, remodelar y añadir o restar a la forma. Los cambios en una celda de la tabla y las entidades pegadas se guardan al momento.

En los textos de `info.sections`, los enlaces se escriben como `[texto](https://…)`:

```json
"info": {
  "title": "Información",
  "sections": [
    { "title": "Datos", "text": "Consulta la [ficha del mapa](https://www.arcgis.com/home/item.html?id=…)." }
  ]
}
```

## Colores

Se cambian en las variables `--color-*`, al principio de `css/style.css`. Con `--color-brand` cambia el color principal de todos los componentes. La cabecera y la barra izquierda tienen las suyas: `--color-header-*` y `--color-dark-*`.

## Ejecución en local

La aplicación necesita un servidor web; no funciona abriendo `index.html` directamente.

```
python -m http.server 8080
```

Después, abre `http://localhost:8080`.
