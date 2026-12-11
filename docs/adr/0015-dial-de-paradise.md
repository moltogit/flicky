# ADR 0015 — Dial de Paradise como capa de presentación

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

Paradise introdujo un dial que mueve la cámara entre cuatro escalas: celular, hogar, calle y planeta. Flicky ya tiene un LCD de 64×48 y no necesita cambiar el dominio para representar esa idea.

## Decisión

- **El dial es solo UI.** La escala (0–3) se guarda en `localStorage` (`flicky:dial`) y se pasa al renderizador. No entra en el save, no afecta a la simulación ni a la evolución.
- **Cuatro escenas**:
  - **Celular**: fondo de células y mascota dibujada a 2× con `ctx.scale(2, 2)` para mantener los píxeles nítidos.
  - **Hogar**: ventana, planta y mascota a tamaño normal.
  - **Calle**: edificios con ventanas y mascota a un lado.
  - **Planeta**: estrellas, planeta con anillo y mascota diminuta en el centro.
- **Control accesible**: un `input[type=range]` de cuatro posiciones bajo la carcasa, con etiquetas traducidas, `aria-valuetext` y una marca activa. Funciona con teclado y táctil.
- **Sin assets nuevos**: fondos y planetas se dibujan con rectángulos y círculos de píxeles (`drawBlockCircle`), coherentes con el arte procedural.

## Consecuencias

- La escala puede cambiar sin migraciones ni tests de dominio.
- El render sigue siendo barato: unos pocos rectángulos y una transformación de canvas.
- El día que llegue el atlas final, las escenas se mantienen; solo cambia el dibujo del personaje.
- La escala es una preferencia del dispositivo, no de la partida; viaja con el jugador solo si exporta el save (no se incluye).
