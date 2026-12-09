# Bloques Salvajes — cambios de primera fase

Esta entrega contiene cambios para el motor y cliente web:

- Al romper un bloque, los bloques contiguos que tenga encima en la misma columna se desprenden, caen con gravedad y se asientan al tocar el terreno u otro bloque.
- La aparición inicial y la reaparición eligen entre varios puntos despejados.
- Los árboles generados tienen alturas variables (3 a 6 bloques) y copas escalonadas.
- Las texturas procedurales tienen mayor resolución y más variación de tono/grano.

## Archivos incluidos

- `src/main/java/dev/voxel/Game.java`
- `src/main/resources/game.js`
- `pom.xml`
- `src/main/resources/index.html`
- `src/main/resources/style.css`

## Instalación

1. Haz una copia de seguridad del proyecto.
2. Sustituye los archivos del mismo nombre, manteniendo esas rutas.
3. Usa JDK 21 en PowerShell (`mvn -v` debe mostrar Java 21).
4. Desde la carpeta que contiene `pom.xml`, ejecuta:

```powershell
mvn -U clean package
```

5. Comprueba que se generó el motor:

```powershell
Test-Path .\target\classes\webapp\classes.js
```

El resultado esperado es `True`.

## Nota de alcance

La caída de esta primera fase afecta a la columna vertical contigua situada encima del bloque roto; todavía no hace colapsar estructuras conectadas lateralmente. Las herramientas por categorías, los modelos de armas y el objeto equipado visible en el avatar quedan para la siguiente fase. Esta versión fue comprobada con análisis sintáctico de JavaScript y compilación de sintaxis Java; no se pudo ejecutar el build completo de TeaVM en este entorno.
