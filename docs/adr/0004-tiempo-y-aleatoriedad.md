# ADR 0004 — Tiempo y aleatoriedad inyectados

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

La mascota evoluciona en tiempo real, pero el juego debe ser reproducible, testeable sin esperar horas y capaz de recalcular una partida tras días de ausencia. Si el dominio llamara a `Date.now()` o `Math.random()`, cada test sería no determinista y el catch-up sería imposible de verificar.

## Decisión

- El dominio **nunca** lee el reloj ni genera aleatoriedad por sí mismo.
- `Clock` (`now(): EpochMs`) y `Random` (`next(): number` en `[0,1)`) son puertos de salida definidos en `application/ports`.
- En producción se inyectan `BrowserClock` y un RNG criptográfico; en tests, `ManualClock` y `SeededRng` (mulberry32).
- El avance del juego se calcula por **delta de tiempo**, en pasos fijos de un minuto de juego, con un guardia de pasos máximos.
- `EpochMs` es un tipo con marca para no confundir milisegundos con minutos.

## Consecuencias

- Un mismo save y un mismo seed producen exactamente el mismo resultado.
- Los escenarios se escriben como `advance(hours(6))` y corren en milisegundos.
- Si se detecta un salto de reloj, la política de ausencia (§5.7 del plan) se aplica igualmente; no se confía en la hora del sistema para castigar.
- Todo nuevo efecto aleatorio (enfermedad, caca, llamadas falsas) pasa por `Random`, nunca por `Math.random()`.
