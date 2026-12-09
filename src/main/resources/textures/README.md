<<<<<<< HEAD
# Texturas personalizadas

El juego genera texturas pixel-art de 32 × 32; piedra, grava y minerales usan 64 × 64 para mostrar más detalle. El cristal procedural tiene facetas luminosas y también acepta una textura personalizada. Para usar tus imágenes:

1. Añade el archivo a esta carpeta, por ejemplo `grass.png`.
2. En `../game.js`, cambia la ruta de la clave correspondiente dentro de `texturePaths`:

   ```js
   const texturePaths = {
     grass: "textures/grass.png",
     dirt: "textures/dirt.png",
     stone: "textures/stone.png",
     wood: "textures/wood.png",
     sand: "textures/sand.png",
     leaves: "textures/leaves.png",
     iron: "textures/iron.png",
     copper: "textures/copper.png",
     coal: "textures/coal.png",
     craftingTable: "textures/crafting-table.png",
     planks: "textures/planks.png",
     cobblestone: "textures/cobblestone.png",
     brick: "textures/brick.png",
     glass: "textures/glass.png",
    gravel: "textures/gravel.png",
    crystal: "textures/crystal.png"
   };
   ```

3. Usa imágenes cuadradas en mosaico; 32 × 32 es el tamaño general recomendado y 64 × 64 funciona bien para texturas con más detalle. Ejecuta `mvn package` para compilar localmente o publica los cambios y deja que GitHub Actions reconstruya GitHub Pages.

Las rutas vacías (`""`) mantienen la textura generada. Si una imagen no se puede cargar, el navegador informa del error en la consola y conserva la textura de reserva.
=======
# Texturas personalizadas

El juego genera texturas pixel-art de 16 × 16 como reserva. Para usar tus imágenes:

1. Añade el archivo a esta carpeta, por ejemplo `grass.png`.
2. En `../game.js`, cambia la ruta de la clave correspondiente dentro de `texturePaths`:

   ```js
   const texturePaths = {
     grass: "textures/grass.png",
     dirt: "textures/dirt.png",
     stone: "textures/stone.png",
     wood: "textures/wood.png",
     sand: "textures/sand.png",
     leaves: "textures/leaves.png",
     iron: "textures/iron.png",
     copper: "textures/copper.png",
     coal: "textures/coal.png",
     craftingTable: "textures/crafting-table.png",
     planks: "textures/planks.png",
     cobblestone: "textures/cobblestone.png",
     brick: "textures/brick.png",
     glass: "textures/glass.png",
     gravel: "textures/gravel.png"
   };
   ```

3. Usa imágenes cuadradas en mosaico; 16 × 16 conserva mejor el estilo del juego. Ejecuta `mvn package` para compilar localmente o publica los cambios y deja que GitHub Actions reconstruya GitHub Pages.

Las rutas vacías (`""`) mantienen la textura generada. Si una imagen no se puede cargar, el navegador informa del error en la consola y conserva la textura de reserva.
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
