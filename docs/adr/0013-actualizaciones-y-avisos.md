# ADR 0013 — Avisos de actualización y notificaciones locales

- **Estado:** aceptado
- **Fecha:** 2026-12-11

## Contexto

Una PWA instalada no se actualiza sola en el instante en que se publica. El service worker anterior puede seguir sirviendo el bundle viejo hasta el siguiente arranque. Además, el jugador no tenía forma de saber que su mascota necesitaba atención si la app estaba en segundo plano.

## Decisión

- **Registro manual con aviso.** `vite-plugin-pwa` pasa a `registerType: 'prompt'` e `injectRegister: null`; la app registra con `registerSW()` del módulo virtual. Cuando hay una versión esperando (`onNeedRefresh`), aparece un banner fijo con un botón **Actualizar** que llama a `updateServiceWorker(true)` (skipWaiting + recarga).
- **Sin actualización silenciosa a mitad de partida.** El service worker nuevo espera hasta que el jugador acepta; no se recarga la página por sorpresa.
- **Versión visible.** La versión de `package.json` se inyecta como `__APP_VERSION__` y se muestra bajo el dispositivo.
- **Notificaciones opt-in.** El permiso se pide solo al pulsar el icono de notificaciones en ajustes. El puerto `Notifier` se implementa con `registration.showNotification` (icono y badge del manifest). Si no hay permiso o service worker, es un no-op.
- **Alcance honesto.** El aviso se dispara cuando la mascota pasa a necesitar atención mientras la app sigue viva en segundo plano, con deduplicación de 30 minutos. No sustituye a push: si la app está cerrada, no hay proceso que avise.
- **Persistencia ligera.** El estado de avisos se guarda en `localStorage` (`flicky:notifications`), no en el save; así no cambia el esquema de la partida.

## Consecuencias

- El jugador controla cuándo actualizar y ve que hay versión nueva.
- Las notificaciones funcionan en Android/escritorio mientras la pestaña o PWA siga abierta; en iOS el soporte es limitado.
- No se añade backend ni push; el coste es cero.
- La próxima versión del service worker ya no tomará el control sin avisar.
