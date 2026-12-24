# Zombies Hormiga

Juego web de realidad aumentada en tiempo real, para jugar solo o en equipo (hasta 6). Los zombies son gastos hormiga, la meta común es la libertad financiera y el jefe final es el Préstamo.

## Abrirlo
Son archivos estáticos: no hay nada que instalar ni compilar. La cámara exige una dirección `https://` (GitHub Pages sirve) o `localhost`.

## Crear otro juego con el mismo motor
1. Copia `juegos/plantilla.js` con otro nombre, por ejemplo `juegos/reciclaje.js`.
2. Cambia nombres, valores, etapas, arma, dificultades y jefe.
3. Ábrelo con `?juego=reciclaje`.

Los objetos que llevan los zombies en la cabeza están en `OBJETOS`, en `motor/monstruos.js`.

## Piezas
| Archivo | Qué hace |
|---|---|
| `juegos/*.js` | Los datos de cada juego |
| `motor/reglas.js` | Partida, daño, arma, etapas y jefe, sin gráficos |
| `motor/ar.js` | ARCore (WebXR), cámara con giroscopio o arrastre |
| `motor/red.js` | Salas y conexión entre celulares (PeerJS) |
| `motor/monstruos.js` | Zombies y escenario en 3D |
| `motor/sonido.js` | Efectos de sonido |
| `motor/juego.js` | Une todo y maneja las pantallas |

Las salas usan el servidor público gratuito de PeerJS para que los celulares se encuentren. Cada jugador ve los mismos zombies ubicados alrededor de sí mismo; no comparten un mismo punto físico de la habitación.

Librerías incluidas en `vendor/`: three.js, PeerJS y qrcode-generator (licencia MIT).
