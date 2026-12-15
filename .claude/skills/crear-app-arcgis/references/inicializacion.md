# Inicialización geográfica

## Orden obligatorio

El componente no se declara en `index.html`: lo crea `js/arcgis.js` cuando la configuración está validada. Así no arranca sin `item-id` ni contra el portal por defecto.

1. Cargar y validar `config.json`.
2. Asignar `portalUrl` en `@arcgis/core/config.js`.
3. Registrar OAuth, si `oauthAppId` tiene valor.
4. Crear el componente y asignarle `item-id`.
5. Registrar los eventos de carga y error.
6. Insertar el componente en su contenedor.

La implementación de referencia es `createMap` en `assets/plantilla/js/arcgis.js`.

| Evento | Uso |
|---|---|
| `arcgisViewReadyChange` | El mapa está disponible si `ready` es `true` |
| `arcgisLoadError` | El elemento no existe, no es accesible o no ha podido cargarse |

Los módulos del SDK se importan con `$arcgis.import()`. `require()` está obsoleto.

## Escenas 3D

Se aplica el mismo patrón, con estos cambios respecto a la plantilla:

- `config.json`: usar `portal.webSceneId` en lugar de `portal.webMapId`.
- `js/main.js`: exigir `webSceneId` en `REQUIRED_PORTAL_PARAMETERS`.
- `js/arcgis.js`: crear `arcgis-scene` con `portal.webSceneId` y adaptar el mensaje de error.
- `css/style.css`: aplicar a `arcgis-scene` las reglas de `arcgis-map`.

Se conserva la configuración de la Web Scene: capas, cámara, iluminación, terreno y simbología.

Si la aplicación ofrece 2D y 3D, mantener ambos identificadores y extraer a una función común la creación del componente, en lugar de duplicar `createMap`.

## Contenido privado

El acceso usa OAuth 2.0. La plantilla ya incluye `registerOAuth`; solo hay que configurarlo:

1. El usuario registra una aplicación en su portal y añade como URL de redirección la de cada entorno, incluida la local.
2. Se copia su identificador en `portal.oauthAppId`. Es un dato público.
3. El usuario comprueba el inicio de sesión con su cuenta.

Nunca se guardan `client_secret`, contraseñas ni tokens.

## ArcGIS Enterprise

`portal.url` debe apuntar a la instancia, por ejemplo `https://servidor.ejemplo.com/portal`. Comprobar que su versión es compatible con la del SDK.
