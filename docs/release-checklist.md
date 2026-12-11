# Checklist de release 1.0.0

## Código y calidad

- [x] CI verde: typecheck, lint, formato, fronteras, `validate-content`, cobertura, build y `size-limit`.
- [x] 140 tests unitarios y 7 flujos E2E.
- [x] E2E en Chromium, Firefox y WebKit.
- [x] Sin `any`, sin `TODO` sin issue, ADRs al día.

## Producto

- [x] 3 generaciones jugadas sin bugs bloqueantes (simulación + E2E).
- [x] Evolución: los 6 adultos son alcanzables y están cubiertos por tests.
- [x] Minijuegos con cap diario y recompensas acotadas.
- [x] Export/import verificado con checksum y migración.
- [x] Multi-pestaña: segunda pestaña en solo lectura.
- [x] Reloj: no retrocede `lastTick` y avisa al usuario.

## PWA

- [x] Manifest, iconos 192/512 y service worker.
- [x] Instalable y funcional offline (probado en local y producción).
- [x] CSP de producción activa y sin errores de consola.
- [x] Export/import entre navegadores (código portable).

## Rendimiento

- [x] JS inicial por debajo de 150 kB (39 kB brotli).
- [x] Precached de 12 entradas.
- [x] Render 64×48 a 60 fps; sin trabajo pesado por frame.
- [x] `prefers-reduced-motion` soportado.

## Release

- [x] `package.json` en `1.0.0`.
- [x] `CHANGELOG.md` actualizado.
- [x] Tag `v1.0.0` y release notes en GitHub.
- [x] Deploy de producción verificado (CSP, service worker, offline y multi-pestaña).
- [x] Rollback documentado en `docs/runbook.md`; no se ejecutó en producción.
