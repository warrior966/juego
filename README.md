# Battle Royale 3D

Starter web 3D para PC y móvil con Three.js, Node.js y Socket.IO.

## Incluye
- Arena 3D ligera con terreno, árboles, rocas y edificios.
- Cámara en tercera persona.
- Modo solo contra bots básicos.
- Modo online con sincronización de jugadores.
- Controles táctiles y teclado/ratón.
- Zona segura que se reduce.
- Configuración Blueprint para Render Free.

## Ejecutar localmente
Requiere Node.js 20+:
```bash
npm install
npm start
```
Abre http://localhost:3000. Para probar online, abre dos pestañas o dispositivos.

## Publicar en Render
1. Sube el repositorio a GitHub.
2. En Render elige **New → Blueprint** y conecta este repositorio.
3. Render detectará `render.yaml`; selecciona el plan Free.
4. Abre la URL HTTPS generada.

Alternativa: Web Service con Build Command `npm install` y Start Command `npm start`.

## Controles
- PC: WASD/flechas para moverte, botón derecho + ratón para girar, clic o espacio para lanzar un pulso.
- Móvil: joystick izquierdo, arrastra la vista para girar y pulsa PULSO.

## Limitaciones
El plan gratuito puede suspender el servicio tras inactividad y tardar en reactivarlo. Este prototipo no incluye cuentas, persistencia, matchmaking, salas aisladas ni protección antitrampas completa. Empieza probando con 2–4 usuarios simultáneos. No es todavía un juego competitivo listo para producción.
