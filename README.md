# Proyecto-Base-ArcGIS-Skill
Proyecto base definido con reglas para crear aplicaciones me diante IA con instrucciones definidas de control

## Configuración

La aplicación muestra un Web Map a pantalla completa. Los parámetros se definen en `config.json`:

| Parámetro | Descripción |
|---|---|
| `portal.url` | URL de la organización, por ejemplo `https://miorganizacion.maps.arcgis.com` |
| `portal.webMapId` | Identificador de elemento del Web Map |
| `portal.oauthAppId` | Identificador de la aplicación OAuth. Solo es necesario si el mapa no es público |

## Ejecución en local

La aplicación necesita un servidor web; no funciona abriendo `index.html` directamente.

```
python -m http.server 8080
```

Después, abre `http://localhost:8080`.
