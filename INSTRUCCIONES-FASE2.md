# Bloques Salvajes — segunda fase de correcciones

Esta entrega conserva la caída de columnas de bloques de la fase anterior y añade:

- Gravedad para los objetos que se sueltan al romper bloques: ahora caen hasta el suelo/superficie de bloque, en vez de quedarse suspendidos.
- Hojas con recorte alfa opaco (look de follaje sólido), sin la translucidez global que hacía ver transparentes las copas. El vidrio sí sigue translúcido.
- Mantiene los puntos de aparición múltiples, árboles con alturas variables y variación procedural de textura.

## Sustituir archivos

Reemplaza en el proyecto estos archivos, manteniendo sus rutas:

- `pom.xml`
- `src/main/java/dev/voxel/Game.java`
- `src/main/resources/index.html`
- `src/main/resources/game.js`
- `src/main/resources/style.css`

No borres `.github`, `signaling`, `lan-relay` ni `textures`.

## Build y Pages

Usa JDK 21. Desde la raíz del proyecto ejecuta `mvn -U clean package`. El workflow de Pages debe publicar `target/classes/webapp`.

## Multijugador en GitHub Pages

Pages es hosting estático; no ejecuta el servidor LAN/relay local. El cliente guarda la URL del Worker de Cloudflare en `localStorage`, que es distinto para `localhost` y para el dominio `github.io`. En la web publicada abre Multijugador, introduce la URL HTTPS de tu Worker (por ejemplo, la URL `*.workers.dev` del Worker ya desplegado) y pulsa **Guardar URL** en cada navegador.

El Worker se despliega aparte desde el proyecto `signaling`. Sus archivos deben estar limpios de marcadores de conflicto de Git (`<<<<<<<`, `=======`, `>>>>>>>`). El modo LAN que conecta a `/relay` requiere el servidor Node local y no está servido por GitHub Pages.

## Alcance pendiente

Esta entrega aún no añade las categorías nuevas de herramientas ni los modelos de armas/objeto equipado en avatar que pediste inicialmente.
