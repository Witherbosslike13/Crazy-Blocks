# Texturas personalizadas

1. Añade imágenes PNG/JPG/WebP a esta carpeta, por ejemplo `grass.png`, `stone.png` o `wood.png`.
2. Abre `../game.js` y cambia el objeto `texturePaths` al comienzo del archivo:

   ```js
   const texturePaths = {
     grass: "textures/grass.png",
     dirt: "textures/dirt.png",
     stone: "textures/stone.png",
     wood: "textures/wood.png",
     sand: "textures/sand.png",
     leaves: "textures/leaves.png"
   };
   ```

3. Ejecuta `mvn package` y vuelve a publicar el contenido generado en `target/classes/webapp`, o espera al siguiente despliegue de GitHub Pages.

Usa imágenes cuadradas, pequeñas y en mosaico sin bordes visibles. Si dejas una ruta vacía (`""`), el juego dibuja ese bloque con su color predeterminado.
