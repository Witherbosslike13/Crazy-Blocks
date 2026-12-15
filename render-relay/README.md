# Relay WSS de prueba para Render

Este servicio es independiente del relay LAN y del Worker de Cloudflare. Render termina TLS y el juego se conecta al endpoint seguro `wss://<servicio>.onrender.com/relay`.

## Desplegar

1. En Render, crea un **Web Service** desde este repositorio y configura `Root Directory` como `render-relay`.
2. Usa `npm install` como comando de compilación y `npm start` como comando de inicio.
3. Añade `ALLOWED_ORIGINS` con el origen exacto de GitHub Pages, por ejemplo `https://witherbosslike13.github.io`. Si pruebas desde otro dominio, agrégalo separado por comas.
4. Espera a que el servicio esté disponible y comprueba `https://<servicio>.onrender.com/healthz`; debe devolver `{"ok":true,"rooms":0}`.
5. En el juego, abre Multijugador, selecciona **Relay WSS de prueba · Render**, introduce `https://<servicio>.onrender.com`, guarda la URL y crea o únete a la sala con el código.

Ambos jugadores deben estar en la misma URL de juego y usar la misma URL del servicio. El proceso usa `PORT` de Render, admite hasta 32 personas por sala y elimina la sala al desconectarse quien la creó. Los códigos duran 10 minutos si nadie se une.

## Probar localmente

```powershell
npm install
$env:ALLOWED_ORIGINS = "http://localhost:8080"
npm start
```

El relay escucha en `http://localhost:$env:PORT` (por defecto `8787`) y acepta `ws://localhost:8787/relay`. Para jugar desde GitHub Pages utiliza el servicio Render con WSS.
