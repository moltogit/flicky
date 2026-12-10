# ADR 0009 — La UI como adaptador de entrada y render procedural

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

El dominio ya era jugable por terminal, pero faltaba una pantalla real. Se necesitaba una UI que no duplicara reglas, que funcionara con teclado y táctil, y que pudiera sustituir los placeholders por arte final sin tocar lógica.

## Decisión

- **DOM mínimo + Canvas 2D.** La carcasa y los botones viven en HTML/CSS; el LCD es un canvas de 64×48 escalado con `image-rendering: pixelated`. Sin framework de UI en el MVP.
- **Render procedural.** Los personajes se dibujan con siluetas de anchos por fila y rasgos (orejas, pico, pelo, dientes) definidos en `src/adapters/render/lcd.ts`. Cuando llegue el atlas definitivo, se sustituye el render sin cambiar el dominio.
- **La UI solo habla con casos de uso.** Los botones invocan `feedPet`, `playWithPet`, `cleanPoop`, `toggleLights`, `giveMedicine`, `scoldPet`, `startNewGeneration` y `advanceTimeUseCase`. La única excepción es `debugAdvance`, aislada tras `?debug=1`.
- **Estado de pantalla propio.** `src/ui/navigation.ts` es puro y testable: `pet → menu → food`, `status`, `dead`, con `A` para abrir/mover, `B` para elegir y `C` para volver.
- **Teclado y táctil.** `a`/`b`/`c`, `s`/`d` como alias, flechas, `Enter`/`Espacio` y `Escape`.
- **Observabilidad para E2E.** El `<body>` expone `data-screen`, `data-stage` y `data-character`, de modo que Playwright verifica la navegación sin depender de píxeles.
- **Accesibilidad.** El canvas tiene `aria-label` dinámico, el hint usa `aria-live` y los botones tienen etiquetas.

## Consecuencias

- Cambiar el arte no obliga a tocar casos de uso ni reglas.
- La UI es descartable: si mañana se porta a Capacitor o a otro framework, el núcleo viaja intacto.
- El render se redibuja en cada `requestAnimationFrame`; con 64×48 es barato y mantiene las animaciones simples.
- Los tests de navegación cubren la máquina de estados de pantallas; los flujos completos se cubren con Playwright.
