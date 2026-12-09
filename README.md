# Bloques Salvajes

Sandbox voxel 3D para navegador. La lógica del mundo y del jugador está escrita en Java y se compila a JavaScript con TeaVM; Three.js dibuja el mundo con WebGL. Se juega desde una página web, sin instalar el juego. La partida online requiere desplegar por separado el relay de Cloudflare; GitHub Pages solo sirve los archivos estáticos.

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. En **Settings → Pages**, selecciona **GitHub Actions** como origen.
3. El flujo incluido compila con Java 17 y Maven y publica `target/classes/webapp` al hacer push a `main` (o al ejecutarlo manualmente desde Actions).
4. Abre la URL de Pages con un navegador moderno. El navegador necesita conexión a Internet para cargar Three.js desde CDN.

Para compilar localmente se necesita Java 17 y Maven: `mvn package`. El sitio compilado queda en `target/classes/webapp`.

## Mundo y supervivencia

- Elige **128 × 64 × 128**, **256 × 128 × 256** o **512 × 512 × 512** en el menú. Se generan chunks de 16 × 16 alrededor del jugador, no se reserva en memoria todo el mundo de 512³ a la vez.
- El terreno procedural contiene árboles, hierro, cobre, carbón, vetas profundas de cristal y cajas de munición. Los bloques rotos aparecen como drops flotantes con un aro amarillo; recógelos para añadirlos al inventario. Los cambios se sincronizan durante la partida, pero no se guardan en una base de datos.
- Supervivencia empieza con el inventario vacío. El panel tiene ranuras, búsqueda de objetos/recetas y organización por arrastre. Reúne **4 troncos** para fabricar una mesa; junto a ella puedes crear espada, hacha, bloques, armas y picos de madera, piedra e hierro. La madera extrae piedra/carbón, la piedra también cobre/hierro y el hierro cristal.
- Las armas son pistola, rifle de asalto, escopeta, subfusil y rifle de precisión. La munición es limitada: recoge cajas de madera sobre palés y recarga con **R**. También aparecen botiquines: recógelos y pulsa **Q** (o usa su tarjeta en el inventario) para recuperar hasta 40 puntos de salud. Saltar desde más de tres bloques causa daño al aterrizar; **F** permite atacar con los puños o la espada.
- Activa **Modo pruebas · inventario creativo** en el menú inicial para obtener todos los bloques y herramientas, recetas desbloqueadas y munición infinita. En ese modo construir no consume bloques y no hay daño de caída.
- Romper bloques tiene un retardo de 0,5 s. Las hojas y el vidrio son translúcidos; las texturas integradas usan 32 × 32 píxeles y 64 × 64 para piedra, grava y minerales.
- La pantalla inicial permite importar una skin PNG de 64 × 64 o 64 × 32. Se almacena en el navegador; al jugar online se comparte con los demás jugadores.

## Controles

- **W/A/S/D** para moverte, **Espacio** para saltar, **Shift** para correr y ratón para mirar.
- **1** selecciona bloques; **2–6** seleccionan las cinco armas. Con bloques, clic izquierdo rompe y clic derecho construye; con un arma, clic izquierdo dispara.
- **E** abre el inventario; **R** recarga; **F** golpea con los puños o la espada equipada; **Esc** cierra paneles o libera el ratón.
- Pulsa **⚙** para reasignar teclas y mostrar u ocultar el minimapa. El HUD de juego mantiene la barra rápida/inventario, sin una guía fija de controles.
- El HUD muestra los FPS. En móvil, usa el pad izquierdo para moverte, arrastra sobre el mundo para mirar y utiliza los botones táctiles para saltar, disparar, romper, construir, curarte, recargar, atacar y abrir el inventario.
- El renderizado carga dos chunks en cada dirección horizontal (unos 40 bloques por eje, hasta 56 en diagonal); el detalle y los FPS dependen del dispositivo. En móviles se reduce la resolución de renderizado y se desactivan sombras innecesarias.

## Texturas personalizadas

Las claves configurables están en `src/main/resources/game.js`, dentro de `texturePaths`. Copia una imagen a `src/main/resources/textures/` y asigna una ruta relativa, por ejemplo `grass: "textures/grass.png"`. Hay claves para césped, tierra, piedra, madera, arena, hojas, minerales, cristal, mesa, tablones, adoquín, ladrillo, vidrio y grava. Las rutas vacías usan texturas generadas de 32 × 32 o 64 × 64 para minerales, piedra y grava. Consulta [src/main/resources/textures/README.md](src/main/resources/textures/README.md) para los nombres exactos.

## Multijugador online con Cloudflare

El relay sirve salas de hasta **32 jugadores** (anfitrión incluido). El tráfico de la partida pasa por un Durable Object de Cloudflare; no es una conexión P2P. La sala se mantiene activa mientras haya tráfico y caduca tras 10 minutos sin actividad. El modo P2P directo mantiene un límite de dos jugadores.

1. Despliega primero el juego en GitHub Pages.
2. En el equipo de despliegue, instala Node.js/npm, abre una terminal en `signaling/` y ejecuta:
   ```powershell
   npx wrangler login
   npx wrangler deploy
   ```
3. Copia la URL `https://…workers.dev` que proporciona Wrangler.
4. Cada jugador abre el juego, entra en **Multijugador**, elige **Online con relay**, pega la URL del Worker y pulsa **Guardar URL**.
5. El anfitrión crea la sala online y comparte el código de ocho caracteres. Los demás introducen el mismo código y se unen.

GitHub Pages no ejecuta el Worker por sí solo: Cloudflare y GitHub Pages son despliegues separados. Para dos jugadores también se puede elegir **P2P directo**; ese modo usa el Worker solo para intercambiar la invitación y la conexión directa puede estar bloqueada por la red.

## Relay local en una LAN

El modo `?lan=1` retransmite la partida desde un servidor Node.js en la red local y admite hasta 32 jugadores. Los equipos pueden conectarse por Ethernet; no es necesario que todos tengan Wi-Fi, pero deben poder alcanzar la dirección local del anfitrión.

1. Instala Node.js LTS en el PC anfitrión.
2. En PowerShell, desde la carpeta `juego/`, ejecuta:
   ```powershell
   cd .\lan-relay
   npm install
   npm start
   ```
3. Abre en todos los navegadores la URL `http://...:8787/?lan=1` que imprime el servidor, usando la dirección LAN del anfitrión.
4. El anfitrión crea la sala y comparte el código de ocho caracteres. Mantén abierta la terminal mientras se juega; **Ctrl+C** detiene el relay.

Si el firewall o la red del centro bloquea la conexión, solicita autorización al administrador de red; no desactives el firewall.

## Pruebas

- `lan-relay/`: `npm test`
- `signaling/`: `npm test`

Es un prototipo sin cuentas, persistencia de mundos ni autoridad antitrampas. La disponibilidad del multijugador online depende de desplegar y configurar el Worker.
=======
# Bloques Salvajes

Sandbox voxel 3D para navegador. La lógica del mundo y del jugador está escrita en Java y se compila a JavaScript con TeaVM; Three.js dibuja el mundo con WebGL. Se juega desde una página web, sin instalar el juego. La partida online requiere desplegar por separado el relay de Cloudflare; GitHub Pages solo sirve los archivos estáticos.

## Publicar en GitHub Pages

1. Sube el contenido de esta carpeta a un repositorio de GitHub.
2. En **Settings → Pages**, selecciona **GitHub Actions** como origen.
3. El flujo incluido compila con Java 17 y Maven y publica `target/classes/webapp` al hacer push a `main` (o al ejecutarlo manualmente desde Actions).
4. Abre la URL de Pages con un navegador moderno. El navegador necesita conexión a Internet para cargar Three.js desde CDN.

Para compilar localmente se necesita Java 17 y Maven: `mvn package`. El sitio compilado queda en `target/classes/webapp`.

## Mundo y supervivencia

- Elige **128 × 64 × 128**, **256 × 128 × 256** o **512 × 512 × 512** en el menú. Se generan chunks de 16 × 16 alrededor del jugador, no se reserva en memoria todo el mundo de 512³ a la vez.
- El terreno procedural contiene árboles, hierro, cobre, carbón y cajas de munición. Las ediciones se sincronizan entre jugadores mientras dura la partida, pero no se guardan en una base de datos.
- El inventario muestra los recursos y las recetas. Reúne **4 troncos** para fabricar una mesa; junto a ella puedes crear espada, pico, hacha, bloques y armas. Las armas son pistola, rifle de asalto, escopeta, subfusil y rifle de precisión. La munición es limitada: recoge cajas repartidas por el mundo y recarga con **R**.
- Romper bloques tiene un retardo de 0,5 s. Las hojas y el vidrio son translúcidos; las texturas integradas se generan a 16 × 16 píxeles.
- La pantalla inicial permite importar una skin PNG de 64 × 64 o 64 × 32. Se almacena en el navegador; al jugar online se comparte con los demás jugadores.

## Controles

- **W/A/S/D** para moverte, **Espacio** para saltar, **Shift** para correr y ratón para mirar.
- **1** selecciona bloques; **2–6** seleccionan las cinco armas. Con bloques, clic izquierdo rompe y clic derecho construye; con un arma, clic izquierdo dispara.
- **E** abre el inventario; **R** recarga; **F** ataca cuerpo a cuerpo; **Esc** cierra paneles o libera el ratón.
- Pulsa **⚙** para reasignar teclas y mostrar u ocultar el minimapa. El HUD de juego mantiene la barra rápida/inventario, sin una guía fija de controles.
- En móvil, usa el pad izquierdo para moverte, arrastra sobre el mundo para mirar y utiliza los botones táctiles para saltar, disparar, romper, construir, recargar, atacar y abrir el inventario.

## Texturas personalizadas

Las claves configurables están en `src/main/resources/game.js`, dentro de `texturePaths`. Copia una imagen a `src/main/resources/textures/` y asigna una ruta relativa, por ejemplo `grass: "textures/grass.png"`. Hay claves para césped, tierra, piedra, madera, arena, hojas, minerales, mesa, tablones, adoquín, ladrillo, vidrio y grava. Las rutas vacías usan la textura 16 × 16 generada por el juego. Consulta [src/main/resources/textures/README.md](src/main/resources/textures/README.md) para los nombres exactos.

## Multijugador online con Cloudflare

El relay sirve salas de hasta **16 jugadores** (anfitrión incluido). El tráfico de la partida pasa por un Durable Object de Cloudflare; no es una conexión P2P. La sala se mantiene activa mientras haya tráfico y caduca tras 10 minutos sin actividad.

1. Despliega primero el juego en GitHub Pages.
2. En el equipo de despliegue, instala Node.js/npm, abre una terminal en `signaling/` y ejecuta:
   ```powershell
   npx wrangler login
   npx wrangler deploy
   ```
3. Copia la URL `https://…workers.dev` que proporciona Wrangler.
4. Cada jugador abre el juego, entra en **Multijugador**, elige **Online con relay**, pega la URL del Worker y pulsa **Guardar URL**.
5. El anfitrión crea la sala online y comparte el código de ocho caracteres. Los demás introducen el mismo código y se unen.

GitHub Pages no ejecuta el Worker por sí solo: Cloudflare y GitHub Pages son despliegues separados. Para dos jugadores también se puede elegir **P2P directo**; ese modo usa el Worker solo para intercambiar la invitación y la conexión directa puede estar bloqueada por la red.

## Relay local en una LAN

El modo `?lan=1` retransmite la partida desde un servidor Node.js en la red local y admite hasta 16 jugadores. Los equipos pueden conectarse por Ethernet; no es necesario que todos tengan Wi-Fi, pero deben poder alcanzar la dirección local del anfitrión.

1. Instala Node.js LTS en el PC anfitrión.
2. En PowerShell, desde la carpeta `juego/`, ejecuta:
   ```powershell
   cd .\lan-relay
   npm install
   npm start
   ```
3. Abre en todos los navegadores la URL `http://...:8787/?lan=1` que imprime el servidor, usando la dirección LAN del anfitrión.
4. El anfitrión crea la sala y comparte el código de ocho caracteres. Mantén abierta la terminal mientras se juega; **Ctrl+C** detiene el relay.

Si el firewall o la red del centro bloquea la conexión, solicita autorización al administrador de red; no desactives el firewall.

## Pruebas

- `lan-relay/`: `npm test`
- `signaling/`: `npm test`

Es un prototipo sin cuentas, persistencia de mundos ni autoridad antitrampas. La disponibilidad del multijugador online depende de desplegar y configurar el Worker.
>>>>>>> e4cc6d74b51273e929ed5a239b44a0d7edd3633b
