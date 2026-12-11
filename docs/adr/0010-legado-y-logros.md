# ADR 0010 — Legado: registros, enciclopedia y logros derivados

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

M4 necesitaba que la muerte dejara huella: memorial, historial de vidas, colección de personajes y logros. El estado ya persistía `history`, `unlocked` y `achievements`, pero nadie los actualizaba de forma consistente y la UI no podía consultarlos.

## Decisión

- **Un solo punto de progreso.** `withProgress()` se ejecuta tras cada comando en `runCommand`: desbloquea el personaje actual y evalúa los logros. `debugAdvance` lo reutiliza para que el panel de debug no cree estados incoherentes.
- **Logros derivados del estado.** `evaluateAchievements(save)` es una función pura e idempotente sobre `Pet`, `SaveStats`, `unlocked` e `history`. No hay eventos que perseguir ni contadores extra. Los ids viven en `ACHIEVEMENT_IDS`.
- **Historial como fuente del memorial.** `LifeRecord` guarda personaje, generación, edad, causa, puntuación y fecha. La pantalla de luto y la de historial leen el último registro.
- **Registros como páginas.** El icono de estado abre un carrusel de cuatro páginas: estado, historial, enciclopedia y logros. `A` avanza página y `C` vuelve. El LCD dibuja cada página; el hint HTML traduce el detalle.
- **Enciclopedia por siluetas.** Se muestran los 12 personajes del pack en una rejilla 4×3; los no descubiertos se dibujan como silueta en tono medio. No requiere assets nuevos.
- **Cutscene de evolución.** La UI compara la etapa anterior con la nueva y muestra una pantalla de evolución durante 1,6 s. El dominio no sabe que existe.
- **Logros basados en estado**, no en eventos: eclosionar, primera comida, primer juego, adulto, disciplina 100, tercera generación, cuidado perfecto y coleccionista.

## Consecuencias

- Añadir un logro es añadir un id y una condición pura; no hay migraciones.
- El save crece solo con ids cortos y registros de vida.
- La UI de registros es independiente del arte: las siluetas usan las mismas filas que los sprites.
- `debugAdvance` deja de ser una vía para saltarse el progreso.
