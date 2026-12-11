# ADR 0012 — PWA offline, un solo escritor y partida portable

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

Flicky debía sobrevivir a cerrar el navegador, instalarse en el móvil, funcionar sin red y no corromperse con dos pestañas abiertas. También hacía falta mover una partida entre dispositivos sin backend.

## Decisión

- **PWA con Workbox.** `vite-plugin-pwa` genera manifest, service worker y precache del bundle (12 entradas). `registerType: 'autoUpdate'` mantiene la app al día; el manifest usa iconos 192/512 generados por `npm run icons` sin dependencias externas.
- **Un solo escritor.** `WebLocksAdapter` toma `flicky-writer` con `ifAvailable`. Si otra pestaña lo tiene, la nueva entra en **solo lectura**: carga y muestra el save, no simula ni escribe, y lo indica en la UI. El lock se libera en `pagehide`. Si el navegador no soporta Web Locks, se juega sin bloqueo (limitación documentada).
- **Guardado resistente.** Se guarda tras cada comando, cada 10 s, al ocultar la pestaña y en `pagehide`. El catch-up del arranque usa la ventana de ausencia de 48 h.
- **Partida portable.** `exportSaveCode` produce `FLICKY1.<crc32>.<base64url(JSON)>`. `importSaveCode` valida prefijo, checksum y formato, migra saves antiguos y decodifica con Zod antes de guardar. El import se hace desde ajustes y recarga la app.
- **Reloj a prueba de retrocesos.** `isClockBehind` avisa si el reloj retrocede más de 60 s. Además, `runCommand` nunca reduce `lastTick`: si el reloj va hacia atrás, el tiempo se congela y la UI lo explica.
- **Almacenamiento bloqueado.** El contenedor cae a `MemoryPetRepository` si `localStorage` no está disponible; el resto de errores se muestran traducidos y no rompen la partida.

## Consecuencias

- La app es instalable y arranca sin red en Chromium; el flujo está cubierto por Playwright (`setOffline`).
- Dos pestañas no pueden escribir a la vez; la segunda es transparente para el usuario.
- Una partida se puede respaldar y restaurar con un texto, sin cuentas ni servidores.
- Los saves antiguos siguen abriendo gracias a la cadena de migraciones.
