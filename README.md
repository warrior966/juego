# Battle Royale 3D — GitHub Pages + WebRTC

Juego 3D de navegador para PC y móvil, construido con Three.js y PeerJS/WebRTC. El modo online utiliza una arquitectura P2P: el primer dispositivo que crea una sala hace de anfitrión y los demás se conectan directamente a él.

## Características
- Isla 3D procedural, edificios, vegetación, rocas y suministros.
- Entrada desde un avión y descenso en paracaídas.
- Personajes con animación procedural.
- Modo individual con bots.
- Multijugador P2P por código de sala, hasta 12 conexiones como límite lógico.
- Inventario, botiquines, escudo, energía, zona segura y clasificación.\n- Tres equipos de energía ficticios: Rayo, Ráfaga y Onda, seleccionables con 1/2/3 o E.\n- Cofres repartidos por el mapa que otorgan un equipo aleatorio y energía.
- Controles para PC y móvil.
- Despliegue estático automatizado en GitHub Pages mediante Actions.

## Publicar en GitHub Pages
1. Abre **Settings → Pages** en el repositorio.
2. En **Build and deployment**, selecciona **GitHub Actions** como fuente.
3. El workflow `.github/workflows/pages.yml` publica el contenido de `public/` automáticamente al actualizar `main`.
4. Cuando termine la acción **Deploy static game to GitHub Pages**, abre la URL mostrada en Settings → Pages.

La web carga Three.js y PeerJS desde esm.sh. No necesita un servidor Node/Render para alojar el juego ni para mantener las partidas.

## Cómo jugar online
1. Un jugador abre la web, introduce un código de sala y pulsa **MULTIJUGADOR ONLINE**. Su dispositivo intentará convertirse en anfitrión.
2. Los demás abren la misma web, escriben exactamente el mismo código y entran al modo online.
3. El anfitrión debe mantener el juego abierto durante toda la partida.

## Ejecutar localmente
Requiere Node.js 20 o superior:
```bash
npm install
npm start
```
Abre http://localhost:3000. La ruta local usa el servidor Express existente; el modo online P2P utiliza PeerJS.

## Controles
- PC: WASD o flechas para moverte; Shift para correr; mantén botón derecho y mueve el ratón para mirar; clic o espacio para disparar; 1/2/3 o E para cambiar de equipo; Q para usar botiquín.
- Móvil: joystick izquierdo para moverte; arrastra la zona derecha de la pantalla para girar; botones PULSO, EQUIPO y BOTIQUÍN.
- Al iniciar la partida hay una breve secuencia de descenso en paracaídas.

## Limitaciones importantes
Este es un prototipo y no un juego competitivo listo para producción:
- El primer jugador es el anfitrión. Si cierra la pestaña, pierde conexión o el móvil suspende el navegador, la partida termina. Todavía no hay migración automática del anfitrión.
- PeerJS utiliza un servicio público de señalización y STUN para iniciar la conexión. Algunas redes, routers o políticas escolares pueden bloquear WebRTC; sin un servidor TURN propio, la conexión directa no está garantizada en todas las redes.
- El anfitrión consume batería, datos y recursos del dispositivo. Empieza probando con 2–4 jugadores; el límite de 12 es solo lógico y no garantiza rendimiento.
- El anfitrión controla el estado de la partida; esta arquitectura no protege contra trampas ni manipulación del cliente.
- No hay cuentas, base de datos, persistencia ni reconexión robusta.
- Los bots usan navegación directa sencilla. Modelos, animaciones, sonidos y entorno son procedurales.
- GitHub Pages aloja los archivos estáticos; no ejecuta el servidor de señalización ni garantiza la disponibilidad de servicios externos como PeerJS/esm.sh.
