# Asistente de IA

`arcgis-assistant` permite preguntar por los datos del Web Map y moverse por él en lenguaje natural. Viene incluido en el SDK. Está en **beta** en la versión 5.2: antes de ampliarlo, consultar la [introducción de Esri](https://developers.arcgis.com/javascript/latest/agentic-apps/ai-introduction/).

## Cuándo aparece

`js/assistant.js` lo decide al cargar el mapa, sin ningún parámetro de activación:

| Situación | Resultado |
|---|---|
| Web Map con embeddings y `oauthAppId` | Acción **Asistente de IA** en la barra derecha |
| Web Map sin embeddings | La acción se retira |
| Sin `oauthAppId` | La acción se retira. El asistente exige iniciar sesión y, sin OAuth, abriría el formulario de contraseña del SDK |
| Solo Web Scene | La acción se retira |
| Vista 3D activa | La acción se desactiva. Los agentes solo trabajan en 2D |

`hasEmbeddings`, en `js/arcgis.js`, busca el recurso `embeddings-v01.json` en el elemento del Web Map, igual que el componente. No es un nombre documentado: comprobarlo al cambiar la versión del SDK.

### Web Scene

`referenceElement` solo admite `arcgis-map`, y los embeddings se generan para un Web Map. Los agentes de Esri no pueden consultar una Web Scene ni moverse por ella.

- **Con Web Map y Web Scene:** usar el asistente en 2D y cambiar después a 3D. La posición se conserva; un filtro aplicado en el mapa no pasa a la escena.
- **Solo Web Scene:** haría falta un [agente propio](https://developers.arcgis.com/javascript/latest/agentic-apps/ai-custom-agents/), que no necesita un Web Map. Es un desarrollo aparte: hacerlo solo si se pide.

Comprobar la documentación al cambiar de versión, porque el componente está en beta.

## Requisitos

- **Mapa:** el propietario o un administrador genera los embeddings en la configuración del Web Map, en «Manage AI vector embeddings». Solo se usan las capas de entidades. Conviene que las capas y los campos tengan nombres, alias y descripciones claros. Ver la [guía de preparación](https://developers.arcgis.com/javascript/latest/agentic-apps/ai-webmap-setup/).
- **Usuario:** cuenta de una organización, también si el mapa es público, con privilegio para usar asistentes de IA.
- **Organización:** funciones de IA, agentes y capacidades beta permitidas. En ArcGIS Enterprise, 12.2 o posterior y conectado a ArcGIS Online.

Si falta un requisito del usuario o de la organización, el propio componente muestra el motivo. No duplicar esas comprobaciones ni usar `skip-portal-access-checks`.

Claude no genera los embeddings ni cambia la configuración de la organización: lo hace el usuario.

## Configuración

```json
"assistant": {
  "entryMessage": "Pregunta por los datos del mapa.",
  "suggestedPrompts": ["¿Qué capas tiene el mapa?"]
}
```

- `entryMessage`: mensaje inicial, visible con la sesión iniciada hasta la primera pregunta. El aviso sobre posibles errores es fijo y está en `description` del `calcite-panel`.
- `suggestedPrompts`: dos o tres preguntas que los datos del mapa puedan responder. No inventarlas sin conocer las capas.

## Agentes

Se declaran dentro de `arcgis-assistant`, en el `<template id="assistant-template">` de `index.html`. Sin ningún agente, el asistente no funciona.

| Componente | Función |
|---|---|
| `arcgis-assistant-navigation-agent` | Ir a lugares, capas, marcadores y entidades |
| `arcgis-assistant-data-exploration-agent` | Consultar y filtrar datos, y calcular estadísticas |
| `arcgis-assistant-help-agent` | Explicar el mapa y lo que se puede preguntar |

- El `<template>` es necesario: el componente lee `referenceElement` al crearse. Además, evita descargarlo hasta que se abre el panel.
- `heading=""` evita repetir el título, que ya muestra el `calcite-panel`.
- Las preguntas se envían a servicios de IA de Esri. Tenerlo en cuenta con datos sensibles.
- Esri indica que no tiene coste durante la beta y que puede tenerlo después.
