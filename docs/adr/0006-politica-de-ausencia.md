# ADR 0006 — Política de ausencia

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

El juego original castigaba la ausencia con la muerte de la mascota. En una PWA usada en ratos libres, eso produce abandono: el jugador vuelve, encuentra una lápida y no tiene incentivo para continuar. Al mismo tiempo, ignorar la ausencia por completo rompe la fantasía de que la mascota vive en tiempo real.

## Decisión

- Ausencia ≤ **48 h**: simulación normal.
- Ausencia > 48 h: se simulan como máximo 48 h de decaimiento y la mascota **sobrevive**, con hambre y felicidad a 0 y como máximo **3 care mistakes**.
- La mascota **nunca muere por ausencia real**. Solo muere por negligencia jugando, por enfermedad no tratada o por vejez.
- Los valores (`absenceCapHours`, `absenceMaxCareMistakes`) viven en el pack de balance y son configurables.
- Al volver, la UI muestra un resumen de lo ocurrido durante la ausencia.

## Consecuencias

- El jugador puede volver sin castigo desproporcionado, pero nota que la mascota le echó de menos.
- El catch-up es acotado: el coste de arranque no depende de cuántos días hayan pasado.
- El diseño debe evitar que la política se use como excusa para no cuidar: las ausencias cortas sí tienen consecuencias.
