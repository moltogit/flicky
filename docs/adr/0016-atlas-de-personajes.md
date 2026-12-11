# ADR 0016 — Atlas de personajes 16×16

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

Los personajes se dibujaban con siluetas procedurales de anchos por fila. Funcionaba, pero eran formas planas y poco expresivas. El plan de M7 dejó el arte final para después de la 1.0.

## Decisión

- **Atlas en datos.** `src/adapters/render/character-art.ts` contiene 12 rejillas de 16×16 con símbolos: `#` tinta, `o` cuerpo medio, `b` brillo/vientre, `e` ancla de ojo.
- **Una sola rejilla por personaje.** La expresión se dibuja encima: ojos normales, parpadeo, feliz, triste, dormido, enfermo y muerto. La boca se coloca a partir de las anclas de los ojos.
- **Animación barata**: respiración con un desplazamiento vertical de un píxel y parpadeo cada ~64 frames.
- **Siluetas para la enciclopedia**: se pintan todos los píxeles del mapa en tono medio, incluidas las anclas, para que un personaje no descubierto no revele su cara.
- **Respaldo**: cualquier id sin mapa cae al arte de Pip.
- **Tamaño 16×16** en pantalla de 64×48; en la escala celular del dial se dibuja a 2× con `ctx.scale`, manteniendo los píxeles nítidos.

## Consecuencias

- Añadir un personaje es añadir una rejilla y su entrada en el pack; no toca la lógica.
- Los tests validan dimensiones, símbolos y número de anclas de ojo.
- El estilo es coherente en todas las escalas y estados del dial.
- Los fondos y la carcasa no cambian.
