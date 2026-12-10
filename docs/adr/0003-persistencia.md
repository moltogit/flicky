# ADR 0003 — Persistencia: snapshot autoritativo + log rodante

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

La partida debe sobrevivir al cierre de la pestaña, a la muerte del proceso en móvil y a cambios de esquema. El estado se simula por tiempo transcurrido, no por frames. Se necesita además trazabilidad para depurar y exportar partidas.

## Decisión

- El estado actual (`Save`) es la **fuente de verdad** y se serializa versionado.
- Se mantiene un **log rodante** de los últimos 200 eventos de dominio para animaciones, depuración y auditoría.
- No se usa event-sourcing puro: reconstruir semanas de simulación no aporta valor y complica el arranque.
- `localStorage` es el primer adaptador, detrás del puerto `PetRepository`; IndexedDB queda como evolución para la enciclopedia.
- Cada guardado se valida con Zod; las migraciones son funciones puras encadenadas por versión.
- El guardado se hace tras cada comando con debounce de 1 s y flush en `pagehide`/`visibilitychange`.

## Consecuencias

- Arranque O(1) respecto a la antigüedad de la partida.
- Compatibilidad hacia atrás mediante migraciones testeables.
- El save incluye `packId`/`packVersion` para detectar partidas de otro pack de contenido.
- El log no es la fuente de verdad: puede descartarse sin perder la partida.
