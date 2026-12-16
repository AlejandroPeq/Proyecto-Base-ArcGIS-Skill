# Inicialización geográfica

## Orden obligatorio

El mapa y sus componentes se declaran en `index.html` dentro de `<template id="map-template">`, que el navegador no activa. `js/arcgis.js` lo copia e inserta cuando la configuración está validada. Así no arranca sin `item-id` ni contra el portal por defecto.

1. Cargar y validar `config.json`.
2. Cargar el SDK en la versión de `sdk.version` (`loadSdk`). Hasta entonces no existen `$arcgis` ni los componentes.
3. Asignar `portalUrl` en `@arcgis/core/config.js` (`configurePortal`).
4. Registrar OAuth, si `oauthAppId` tiene valor, y obtener el usuario (`initSession`).
5. Copiar del `<template>` las vistas configuradas y asignarles `item-id`.
6. Registrar los eventos de carga y error.
7. Insertarlas en su contenedor.

La implementación de referencia está en `assets/plantilla/js/`: `sdk.js` para la carga del SDK, `arcgis.js` para el portal y el mapa, y `session.js` para la sesión.

| Evento | Uso |
|---|---|
| `arcgisViewReadyChange` | La vista está disponible si `ready` es `true` |
| `arcgisLoadError` | El elemento no existe, no es accesible o no ha podido cargarse |

Los módulos del SDK se importan con `$arcgis.import()`. `require()` está obsoleto.

## Web Map, Web Scene o ambos

`createViews` inserta solo las vistas con identificador en `config.json` y devuelve `{ map, scene }`, con `null` en la que falte.

| `webMapId` | `webSceneId` | Resultado |
|---|---|---|
| Sí | No | Vista 2D, sin botón de cambio |
| No | Sí | Vista 3D, sin botón de cambio |
| Sí | Sí | Se abre en 2D, con un botón para cambiar entre 2D y 3D |
| No | No | Error de configuración |

Si están los dos y uno no carga, se muestra un error que indica cuál. No se abre el otro en silencio.

### Cambio entre 2D y 3D

Lo implementa `js/view-switch.js`, a partir del [ejemplo de Esri](https://developers.arcgis.com/javascript/latest/sample-code/views-switch-2d-3d/). No hay un componente oficial para esta función.

- Las dos vistas se cargan al inicio y se superponen. `calcite-shell` indica la visible en `data-active-view` y CSS oculta la otra. El loader solo espera a la primera.
- La posición se traslada al pulsar el botón, no de forma continua.
- La escala 2D en Web Mercator se refiere al ecuador y se corrige con el coseno de la latitud. Sin esa corrección, las vistas no muestran la misma zona.
- El centro se proyecta, porque el mapa puede usar otro sistema de coordenadas, por ejemplo UTM.
- `snapToZoom` se desactiva en el mapa. Si no, redondea la escala al nivel de zoom más próximo.
- La escena conserva su inclinación. Cada botón de posición de origen vuelve a la posición guardada en su propio elemento.

La configuración de la Web Scene se conserva: capas, cámara, iluminación, terreno y simbología.

## Borde de foco

El SDK dibuja un borde azul cuando el mapa recibe el foco, también al pulsarlo. La plantilla lo oculta con la variable pública `--arcgis-view-color-focus: transparent`, aplicada al componente en `style.css`.

- Mantenerlo oculto en todos los mapas y escenas, salvo que el usuario pida lo contrario.
- No usar variables `--arcgis-internal-*` ni modificar el Shadow DOM.
- El borde se oculta también al navegar con teclado. Condicionarlo con `arcgis-map:not(:focus-visible)` no funciona, porque el foco está dentro del Shadow DOM. Si se exige accesibilidad por teclado, avisar al usuario.

## Contenido privado

Se usa OAuth 2.0 según las [pautas de Esri](https://developers.arcgis.com/javascript/latest/tutorials/implement-user-authentication/). La plantilla ya lo implementa en `js/session.js`, así que solo hay que configurarlo.

### Configuración

1. El usuario crea unas credenciales OAuth para autenticación de usuarios en su portal. Esri exige un tipo de usuario Creator o superior.
2. Añade como URL de redirección la de cada entorno, incluida la local (`http://localhost:8080`). Debe coincidir con la que se abre: `localhost` y `127.0.0.1` son distintas.
3. Copia el identificador de cliente en `portal.oauthAppId`. Es un dato público. Nunca se guardan `client_secret`, contraseñas ni tokens.

### Comportamiento

| Situación | Resultado |
|---|---|
| Contenido público | No se pide inicio de sesión. Si hay `oauthAppId`, la cabecera permite iniciarla |
| Contenido privado con `oauthAppId` | El SDK redirige a ArcGIS (código de autorización con PKCE) y vuelve a la aplicación |
| Contenido privado sin `oauthAppId` | Mensaje de error. `esriConfig.request.useIdentity = false` evita el formulario de contraseña del SDK |
| El usuario cancela | Se carga el contenido público o, si es privado, se muestra un error. `initSession` evita que se le redirija en bucle |

- Registrar `OAuthInfo` antes de crear el componente. El SDK pide el acceso al encontrar contenido protegido; `getCredential()` solo se usa en el botón de iniciar sesión.
- Usar la redirección en la misma ventana, que es la opción por defecto. Usar `popup: true` solo si se solicita.
- Cerrar sesión con `identityManager.destroyCredentials()` y recargar la página.

### Verificación

Comprobar los cuatro casos de la tabla. Claude no introduce credenciales: el usuario debe iniciar sesión para confirmar que el mapa privado carga.

## ArcGIS Enterprise

`portal.url` debe apuntar a la instancia, por ejemplo `https://servidor.ejemplo.com/portal`. Comprobar que su versión es compatible con la del SDK.
