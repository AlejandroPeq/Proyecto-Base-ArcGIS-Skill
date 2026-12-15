---
name: crear-app-arcgis
description: Crea o amplía aplicaciones web con ArcGIS Maps SDK for JavaScript, HTML, CSS y JavaScript nativos a partir de una plantilla probada. Úsala cuando se pida crear una aplicación, visor, mapa web o escena 3D con ArcGIS, añadir funcionalidades geográficas (leyenda, búsqueda, filtros, capas, gráficos, consultas), configurar el acceso OAuth a mapas privados o ampliar la estructura modular del proyecto.
---

# Crear aplicaciones ArcGIS

Las reglas obligatorias están en `.claude/rules/arcgis.md`. Esta skill explica cómo aplicarlas. Si hay conflicto, prevalecen las reglas.

## Crear una aplicación nueva

1. **Reunir los datos.** Se necesitan la URL de la organización, el identificador del Web Map o Web Scene y saber si el contenido es público. Si falta alguno, pedirlo o dejar el campo vacío en `config.json` e indicarlo al terminar. Nunca inventarlo.
2. **Copiar la plantilla.** Copiar el contenido de `assets/plantilla/` a la raíz del proyecto. Si ya existen archivos con esos nombres, no sobrescribirlos: ampliar la aplicación existente. Si el destino es otro proyecto, copiar también `.claude/rules/arcgis.md`.
3. **Configurar.** Rellenar `config.json` con los datos del paso 1.
4. **Adaptar.** Si es una escena 3D o necesita OAuth, leer [references/inicializacion.md](references/inicializacion.md).
5. **Añadir funcionalidades**, solo las solicitadas. Seguir el apartado siguiente.
6. **Verificar** con la lista final.

La plantilla muestra un Web Map a pantalla completa, valida la configuración y presenta los errores al usuario:

| Archivo | Contenido |
|---|---|
| `index.html` | Contenedor del mapa, mensaje de error y scripts |
| `config.json` | `portal.url`, `portal.webMapId` y `portal.oauthAppId` |
| `css/style.css` | Variables globales, mapa a pantalla completa y mensaje de error |
| `js/main.js` | Carga y validación de la configuración, coordinación y errores |
| `js/arcgis.js` | Portal, OAuth y creación del componente |

## Añadir una funcionalidad

1. Comprobar si el Web Map ya la resuelve (simbología, etiquetas, ventanas emergentes, visibilidad). En ese caso, configurarla en el portal, no en el código.
2. Buscar un componente oficial en la [documentación de componentes](https://developers.arcgis.com/javascript/latest/components/) y confirmar que corresponde a la versión fijada del SDK.
3. Para la interfaz general, valorar [Calcite](https://developers.arcgis.com/calcite-design-system/) sin sobrescribir sus estilos internos.
4. Antes de crear o mover módulos, leer [references/arquitectura.md](references/arquitectura.md).
5. Inicializar la funcionalidad desde `main.js` cuando `createMap` haya terminado, pasándole el componente del mapa como parámetro.

## Verificar antes de terminar

Ejecutar la aplicación en un servidor local y comprobarla en el navegador. No funciona abriendo `index.html` directamente, porque `fetch()` no puede leer `config.json`.

```
python -m http.server 8080
```

**ArcGIS**
- El Web Map o Web Scene existe, es accesible y carga conservando su configuración original.
- El componente recibe su `item-id` desde `config.json`.
- No hay capas duplicadas ni más de un punto de inicialización geográfica.
- La versión del SDK coincide con la fijada en las reglas.

**Errores**
- Con parámetros obligatorios vacíos se muestra un mensaje claro.
- Con un identificador inexistente se muestra un mensaje claro y no queda un mapa vacío.

**Diseño**
- La interfaz es correcta en móvil, tablet, portátil y escritorio.
- El layout depende solo de CSS y los valores globales usan variables.

**Código**
- No hay errores en la consola en el funcionamiento normal.
- Cada módulo tiene una responsabilidad y no hay código duplicado.
- Las funcionalidades anteriores siguen operativas.

Si se usan valores de prueba en `config.json`, restaurar los originales. Al terminar, indicar lo que no se haya podido verificar, por ejemplo el acceso a contenido privado.
