# Directrices de desarrollo ArcGIS

Estas reglas son obligatorias en cualquier desarrollo, modificación o refactorización del proyecto. Si una solución más sencilla entra en conflicto con ellas, prevalecen las reglas.

Para crear aplicaciones o añadir funcionalidades se usará la skill `crear-app-arcgis`, que contiene la plantilla, los patrones de código y la lista de verificación.

**Principio rector:** el Web Map o Web Scene es la fuente de verdad de la configuración cartográfica. La aplicación es la experiencia de interacción construida sobre él, no un visor que reproduce con código lo que ya ofrece la plataforma.

## 1. Tecnologías

- Usar solo HTML5, CSS3 y JavaScript ES6+ nativos, con ES Modules.
- No usar frameworks ni librerías de interfaz: React, Vue, Angular, Svelte, Next.js, Bootstrap, Tailwind CSS, jQuery o equivalentes.
- Se permiten ArcGIS Maps SDK for JavaScript, sus componentes y Calcite Design System.
- Cualquier otra librería especializada debe estar justificada por una necesidad que no cubran las anteriores.

## 2. Versión del SDK

Versión de referencia: **5.2**.

```html
<script type="module" src="https://js.arcgis.com/5.2/"></script>
```

- Declarar la versión una única vez, en `index.html`. Este script ya incluye los componentes y sus estilos.
- Iniciar los proyectos nuevos con la última versión estable y actualizar aquí la versión de referencia.
- Actualizar la versión como un cambio independiente, tras revisar las notas de versión y verificar la aplicación. La 6.0 eliminará los widgets y otras APIs obsoletas.
- Consultar la [documentación oficial](https://developers.arcgis.com/javascript/latest/) antes de implementar una funcionalidad y comprobar que los ejemplos corresponden a la versión fijada.
- No usar APIs obsoletas cuando exista una alternativa vigente.

## 3. Componentes, no widgets

- Usar `arcgis-map` para 2D y `arcgis-scene` para 3D.
- Usar el componente oficial de Esri siempre que exista uno para la funcionalidad: búsqueda, leyenda, capas, edición, medición, impresión, etc.
- No usar widgets si existe un componente equivalente ni mezclar ambos modelos sin necesidad.
- Integrar los componentes mediante sus propiedades, atributos, eventos, métodos y slots.

## 4. Mapas desde el portal

- Inicializar siempre el mapa o la escena con el `item-id` de un Web Map o Web Scene existente, leído de `config.json`.
- Crear el componente desde el módulo de ArcGIS, después de validar la configuración y asignar la URL del portal. No declararlo sin `item-id` en el HTML.
- Conservar la configuración del elemento: capas, orden, simbología, etiquetas, ventanas emergentes, extensión, escalas, visibilidad, cámara, iluminación y terreno.
- Consumir preferentemente servicios publicados en ArcGIS Online o ArcGIS Enterprise.

Está prohibido:

- Crear mapas vacíos o reconstruir con código un Web Map existente.
- Añadir por separado capas que ya están en el Web Map o Web Scene.
- Sustituir la configuración del portal por otra equivalente en JavaScript.
- Inventar identificadores. Si falta uno, se pide al usuario o se deja pendiente de forma explícita.
- Sustituir en silencio un mapa no disponible por un mapa vacío.

## 5. Configuración y seguridad

- Guardar en `config.json` la URL del portal, los identificadores, las URL de servicios y las opciones funcionales. No escribir esos valores en el código.
- Cargar y validar `config.json` antes de inicializar nada más.
- Informar claramente al usuario de los errores de configuración, carga y acceso. No usar valores inventados como recuperación silenciosa.
- Usar OAuth 2.0 para el contenido privado, con el identificador público de la aplicación en `portal.oauthAppId`.
- No guardar nunca en el proyecto contraseñas, tokens ni `client_secret`.

## 6. Estructura y modularidad

Estructura mínima:

```text
/
├── index.html
├── config.json
├── css/style.css
├── js/main.js
├── js/arcgis.js
└── resources/     solo si contiene archivos
```

- **HTML:** estructura semántica y referencias. Sin bloques de CSS ni JavaScript.
- **CSS:** toda la presentación, el layout y la adaptación a pantallas.
- **`main.js`:** punto de entrada. Coordina la inicialización, sin concentrar la lógica funcional.
- **`arcgis.js`:** SDK, portal, creación del mapa y operaciones geográficas. Sin interfaz general ni lógica de negocio.
- **Resto de funcionalidades:** módulos propios con una única responsabilidad.

Además:

- La inicialización geográfica tiene un único punto de entrada. Los demás módulos no crean mapas ni configuran el portal.
- Los módulos se comunican con funciones explícitas, sin dependencias circulares ni variables globales innecesarias.
- La estructura se amplía solo cuando la complejidad lo justifica, sin archivos ni carpetas vacíos.

## 7. CSS y diseño responsive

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

## 8. Calidad

- Revisar si existe una implementación reutilizable antes de crear otra.
- Usar nombres descriptivos y comentarios solo cuando aporten contexto.
- No fragmentar el código sin motivo ni concentrarlo para reducir archivos.
- Gestionar los errores de forma explícita.

## 9. Antes de terminar

No se dará por terminado un desarrollo sin ejecutarlo en el navegador y comprobar que:

1. El mapa carga desde el `item-id` de `config.json` y conserva su configuración.
2. Los errores de configuración y de acceso se muestran al usuario.
3. No hay errores en la consola en el funcionamiento normal.
4. La interfaz es correcta en móvil, tablet, portátil y escritorio.
5. Las funcionalidades anteriores siguen operativas.

Se indicará expresamente lo que no se haya podido verificar.
