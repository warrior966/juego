# Battle Royale 3D — GitHub Pages + WebRTC

Juego 3D de navegador para PC y móvil, construido con Three.js y WebRTC (PeerJS) para el modo multijugador P2P. Incluye modos individual y multijugador, con combate arcade ficticio mediante pulsos de energía.

## Características implementadas
- **Mapa ampliado:** isla procedural con terreno, vegetación, rocas y edificios.
- **Salto inicial:** secuencia de entrada desde un avión y descenso con paracaídas.
- **Personajes animados:** movimiento y animaciones sencillas generadas por código.
- **Modo individual:** bots con seguimiento básico, puntos y condición de victoria.
- **Modo online P2P:** el primer dispositivo que abre un código de sala actúa como anfitrión; los demás se conectan directamente mediante WebRTC. Hasta 12 jugadores por sala en el prototipo.
- **Inventario:** botiquines, escudo y energía para pulsos.
- **Suministros:** objetos coleccionables en el mapa.
- **Zona segura:** área que se reduce durante la partida.
- **Clasificación:** tabla de puntuación y detección básica del último jugador activo.
- **Controles PC/móvil:** WASD, Shift, ratón, teclado y joystick táctil.
- **Alojamiento estático:** preparado para publicarse en GitHub Pages; Three.js y PeerJS se cargan desde esm.sh.

## Ejecutar localmente
Requiere Node.js 20 o superior:
```bash
npm install
npm start
```
Abre http://localhost:3000. Para probar multijugador, abre la web en dos navegadores o dispositivos y utiliza el mismo código de sala.

## Publicar en Render
1. Sube el repositorio a GitHub.
2. En Render selecciona **New → Blueprint** y conecta este repositorio.
3. Render detectará `render.yaml`; selecciona el plan Free.
4. Abre la URL HTTPS que Render genere.

También puedes crear un Web Service manual con Build Command `npm install` y Start Command `npm start`.

## Controles
- PC: WASD o flechas para moverte; Shift para correr; botón derecho + ratón para girar; clic o espacio para lanzar un pulso; Q para usar botiquín.
- Móvil: joystick izquierdo para moverte; arrastra la vista para girar; botones PULSO y BOTIQUÍN.
- Al iniciar la partida hay una breve secuencia de descenso en paracaídas.

## Limitaciones y siguientes pasos técnicos
Este es un prototipo ampliado, no un juego competitivo listo para producción:
- El servicio gratuito de Render puede suspenderse tras inactividad y tardar en reactivarse.
- Las salas viven en la memoria del proceso; no hay cuentas, base de datos ni persistencia.
- La sincronización es básica y todavía necesita validación autoritativa más completa, reconexión robusta y pruebas de carga.
- La zona segura se calcula en el cliente y debe trasladarse al servidor para partidas competitivas.
- Los bots usan navegación directa sencilla, no navegación avanzada.
- Los modelos, animaciones, sonidos y entorno son procedurales; se pueden sustituir por recursos artísticos propios optimizados.

Empieza probando con 2–4 usuarios. El límite de 12 es solo un máximo lógico; el rendimiento depende del dispositivo anfitrión y de la conexión.
