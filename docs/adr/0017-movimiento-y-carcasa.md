# ADR 0017 — Movimiento de la mascota y carcasa con bisel

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

La mascota se veía inmóvil: el arte tenía un rebote de un píxel y un parpadeo fácil de pasar por alto. Además, la pantalla rectangular quedaba demasiado cerca del borde del óvalo y la carcasa se percibía pequeña.

## Decisión

- **Movimiento determinista por frame.** `src/adapters/render/motion.ts` calcula:
  - paseo horizontal con una onda senoidal y amplitud según escala y estado;
  - rebote vertical (más marcado si está feliz, suave si duerme);
  - parpadeo cada ~64 frames;
  - deriva de la Z al dormir.
- **Solo presentación.** El movimiento no entra en el save ni en el dominio; se congela con `prefers-reduced-motion` porque el renderizador usa el frame 0.
- **Carcasa más grande con bisel.** El dispositivo pasa a 780 px máximos, con la pantalla dentro de un bisel de hasta 560 px centrado. La geometría deja margen suficiente para que el rectángulo quede dentro del óvalo en escritorio y en móvil (86 % del ancho interior).
- **Marca y jerarquía.** La palabra FLICKY va grabada dentro del óvalo, encima del bisel; los botones quedan debajo con más aire.

## Consecuencias

- La mascota transmite vida sin sprites nuevos: el atlas se mueve como un conjunto.
- El movimiento es barato (unas pocas operaciones por frame) y testeable de forma pura.
- La pantalla deja de “flotar” sobre el óvalo: el bisel la integra visualmente.
- En móviles muy estrechos el óvalo se aproxima a un rectángulo redondeado; el bisel sigue dentro.
