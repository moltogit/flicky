# ADR 0008 — Simulación por minuto y evolución por datos

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

El dominio necesitaba avanzar el tiempo de forma determinista, sobrevivir a cierres de días y decidir la evolución de la mascota sin incrustar nombres ni umbrales en TypeScript. Además, el estado debía poder reconstruirse desde un save tras una ausencia.

## Decisión

- **Tick de un minuto de juego.** `advanceTime(pet, elapsedMs, options)` descompone el tiempo transcurrido en pasos de 60 s y devuelve el nuevo `Pet` más los eventos ocurridos.
- **Contadores persistidos.** `Pet.timers` guarda los minutos acumulados de hambre/felicidad, la cuenta atrás de la caca, los minutos enfermo, los minutos de abandono y el último ciclo de llamada falsa regañado. Sin ellos, el catch-up no sería reproducible.
- **Ventana de ausencia.** El avance se acota a `absenceCapHours`; en modo ausencia no se muere por abandono ni enfermedad, y los _care mistakes_ se limitan a `absenceMaxCareMistakes`.
- **Evolución por datos.** Cada personaje del pack declara `evolution.from` y `evolution.criteria` (`maxCareMistakes`, `minDiscipline`, `maxWeight`, `priority`). El dominio elige el primer candidato de la siguiente etapa que cumple los criterios, ordenado por prioridad; si ninguno cumple, cae al último.
- **Sin nombres en el código.** El dominio solo conoce `CharacterId`. El pack y el catálogo traducido (`toCharacterCatalog`) aportan los identificadores.
- **Guardado v2.** La incorporación de `timers` y `deathCause` rompe el formato v1. Se añade una migración pura v1→v2 que rellena los valores por defecto; el codec solo acepta v2.
- **Hora local del juego.** El dominio no lee el reloj: recibe `EpochMs` y deriva la hora local con `Date` únicamente para el ciclo día/noche. Los tests construyen timestamps locales, de modo que no dependen de la zona horaria del runner.

## Consecuencias

- Un mismo save y un mismo seed producen exactamente el mismo resultado.
- La simulación de 48 h tarda milisegundos y se puede testear sin esperar.
- Añadir o rebalancear personajes es editar el pack, no el dominio.
- El save crece unos pocos bytes y requiere migración en cada cambio de esquema; la cadena ya está preparada.
- La UI puede animar la evolución y los avisos a partir de los eventos, sin duplicar reglas.
