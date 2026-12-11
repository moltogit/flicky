# ADR 0011 — Minijuegos por datos y audio sintetizado

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

M5 añade profundidad de juego (dos minijuegos) y sonido. El proyecto no usa assets binarios y el dominio debe seguir siendo determinista y testeable. Además, las recompensas no pueden explotarse repitiendo partidas.

## Decisión

- **Configuración en el pack.** Cada minijuego declara `id`, `nameKey`, `rounds`, `happinessPerWin`, `weightPerWin` y `dailyCap`. Añadir o rebalancear un juego es editar JSON, no TypeScript.
- **La UI juega; la aplicación cobra.** `guess` y `catch` viven en la capa de UI (elección y ventana de tiempo). Al terminar, la UI llama a `finishMinigame({ id, wins })`, que valida etapa, sueño y **cap diario**, aplica recompensas y persiste.
- **Cap diario persistido.** `Save.minigames` guarda `day` y el número de partidas por juego. El día se deriva de la edad en minutos; al cambiar de día el contador se reinicia. Esto obliga a **Save v3** y a una migración v2→v3 que añade el progreso vacío.
- **Recompensas acotadas.** `wins` se recorta a `rounds`; felicidad y peso se ajustan con los Value Objects, así que nunca salen de rango.
- **Audio sintetizado.** `WebAudioSynth` genera 10 efectos con osciladores y envelopes (sin clics) y un arpegio de evolución. El contexto se crea en el primer gesto del usuario para respetar el autoplay. El mute se persiste en `localStorage` y el contenedor cae a `NoopAudio` si no hay WebAudio.
- **Háptica opcional.** `NavigatorHaptics` vibra al acertar o fallar; si no está soportada, es un no-op.

## Consecuencias

- El dominio no sabe qué es un minijuego: solo recibe un resultado y aplica economía.
- Los tests del cap y las recompensas son unitarios y deterministas; los minijuegos se cubren con Playwright.
- El save gana un campo pequeño y una migración más; la cadena v1→v2→v3 queda probada.
- El audio no añade peso al bundle ni problemas de licencias.
