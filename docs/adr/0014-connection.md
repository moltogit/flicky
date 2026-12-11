# ADR 0014 — Connection por códigos y cría con linaje

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

La línea Connection del Tamagotchi original permitía que dos mascotas se visitaran, se casaran y tuvieran descendencia. Flicky no tiene servidor ni cuentas; cualquier solución debía funcionar con lo que ya existe: la partida portable.

## Decisión

- **Pareja como instantánea.** El código de partida de otra persona (Ajustes → Exportar) se importa en la pantalla Connection. Del save recibido solo se guarda `PartnerSnapshot`: personaje, generación, puntuación de cuidado y fecha. No se copia su historial ni su progreso.
- **Requisitos de matrimonio.** Ambas mascotas deben ser adultas y no estar enfermas. El dominio lo valida; la UI solo muestra el estado.
- **Cría en la siguiente generación.** Al morir la mascota y empezar de nuevo, si hay pareja:
  - el huevo guarda `lineage` con los dos personajes;
  - el personaje de la pareja se desbloquea en la enciclopedia;
  - la pareja se consume (se limpia), evitando crías infinitas con la misma instantánea.
- **Save v4.** `partner` y `lineage` son parte del save, con migración v3→v4 que los inicializa a `null`/`[]`.
- **Menú 3×3.** El noveno icono es Connection; los ocho clásicos conservan su orden y posición relativa.
- **Sin sincronización bidireccional.** El otro dispositivo no recibe el niño automáticamente: si quiere continuar el linaje, recibe el código de la nueva partida. Es la limitación honesta de no tener backend.

## Consecuencias

- Connection funciona entre cualquier par de dispositivos sin red compartida ni cuentas.
- El save crece unos bytes y la migración v1→v4 queda cubierta por tests.
- La pareja es una foto, no una relación en vivo; se documenta en la UI y en el changelog.
- La cría da valor a la enciclopedia y al historial sin cambiar la curva de evolución por cuidado.
