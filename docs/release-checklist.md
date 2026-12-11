# Checklist de release

## 1.5.1 — actual

### Calidad

- [x] CI verde: typecheck, lint, formato, fronteras, `validate-content`, cobertura, build y `size-limit`.
- [x] **159 tests unitarios** y **12 flujos E2E × Chromium, Firefox y WebKit**.
- [x] Cobertura: 89,6 % sentencias · 82,3 % ramas.
- [x] Sin `any`, `@ts-ignore` ni `TODO` sin issue.

### Comportamiento

- [x] La luz controla el sueño: apagarla duerme al instante, encenderla despierta.
- [x] Efecto visual completo: pantalla atenuada, luna, ventana oscura, icono atenuado y mensaje.
- [x] De noche con luz encendida la felicidad decae ×1,5.
- [x] Export/import con casos de uso cubiertos por tests; checksum y migración.
- [x] Movimiento, arte 16×16, dial, Connection y notificaciones opt-in.

### PWA y producción

- [x] Manifest, iconos, service worker y precache de 12 entradas.
- [x] Offline, multi-pestaña y CSP verificados en producción.
- [x] Bundle inicial por debajo de 150 kB (44,3 kB brotli).
- [x] `prefers-reduced-motion` soportado.

### Release

- [x] `package.json` en `1.5.1`.
- [x] `CHANGELOG.md` actualizado.
- [x] Tag `v1.5.1` y release notes en GitHub.
- [x] Deploy de producción verificado.
- [x] Rollback documentado en `docs/runbook.md`.

### Auditoría de dependencias

- [x] Runtime: 0 vulnerabilidades (`npm audit --omit=dev`).
- [x] 4 alertas moderadas solo en herramientas de build (`workbox-build → glob → minimatch`).
- [x] Override de `minimatch` probado y descartado: rompía el precache de Workbox (0 entradas).
- [x] Pendiente: actualizar `vite-plugin-pwa`/`workbox-build` cuando upstream publique una versión compatible.

---

## Histórico — 1.0.0

- 140 tests unitarios y 7 flujos E2E.
- Ciclo de vida, evolución, minijuegos, legado y PWA offline.
- Tag `v1.0.0` y rollback documentado.
