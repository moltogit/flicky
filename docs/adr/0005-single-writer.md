# ADR 0005 — Un solo escritor entre pestañas

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

Una PWA puede abrirse en varias pestañas. Si dos pestañas simulan y guardan a la vez, la partida se corrompe o retrocede. El dispositivo original no tenía este problema porque era un único proceso.

## Decisión

- Puerto `SingleWriterLock` con `acquire(): Promise<Result<ReleaseLock, LockError>>`.
- Adaptador principal: **Web Locks API** (`navigator.locks.request('flicky-writer', ...)`), disponible en navegadores modernos y con HTTPS.
- Fallback: _lease_ en `localStorage` con timestamp y renovación periódica, para navegadores sin Web Locks.
- La pestaña que no obtiene el lock entra en **modo espectador**: muestra el estado persistido, no simula y no escribe. La UI lo comunica explícitamente.
- El lock se libera en `pagehide` y al cerrar la pestaña.

## Consecuencias

- Un único proceso lógico escribe la partida, aunque haya varias pestañas abiertas.
- El fallback puede tardar unos segundos en detectar un cierre abrupto; se documenta como limitación aceptable.
- Si el lock no está disponible en absoluto, el juego funciona en modo unipestaña no garantizado; se avisa en el panel de debug.
