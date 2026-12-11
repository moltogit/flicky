# Flicky

Mascota virtual de bolsillo. Un huevo, cuatro etapas y una vida que transcurre en tiempo real.

**Versión 1.5.1** · **Demo:** https://moltogit.github.io/flicky/ · **Release:** [v1.5.1](https://github.com/moltogit/flicky/releases/tag/v1.5.1)

> Estado: **1.5.1 — juego completo**. PWA offline, Connection, dial, arte final, movimiento y notificaciones opt-in.

## Estado de hitos

| Hito                        | Estado                                                             |
| --------------------------- | ------------------------------------------------------------------ |
| M0 — Fundaciones            | ✅ repo, CI, fronteras, deploy en Pages                            |
| M1 — Contratos              | ✅ modelo, puertos, esquemas, codec y ADRs 0004–0007               |
| M1 — Storage y contenido    | ✅ adaptadores memory/localStorage, pack `default` y validador     |
| M1 — Dominio                | ✅ FSM, reglas, evolución por datos, casos de uso y CLI `sim`      |
| M2 — LCD y carcasa          | ✅ canvas 64×48, arte 16×16, botones y panel debug                 |
| M3 — Bucle jugable          | ✅ comida, baño, medicina, disciplina, luz y estado                |
| M4 — Legado                 | ✅ memorial, historial, enciclopedia, 8 logros y cutscene          |
| M5 — Minijuegos y audio     | ✅ dos minijuegos, cap diario, WebAudio y háptica                  |
| M6 — Offline y PWA          | ✅ service worker, multi-pestaña, export/import y reloj            |
| M7 — Pulido                 | ✅ 1 000 vidas, i18n es/en, idioma en ajustes y motion reducido    |
| M8 — Release                | ✅ 1.0.0, QA multi-navegador, CSP, changelog y runbook             |
| 1.1 — Actualizaciones       | ✅ aviso de nueva versión, versión visible y notificaciones opt-in |
| 1.2 — Connection            | ✅ pareja por código, cría con linaje y menú 3×3                   |
| 1.3 — Dial de Paradise      | ✅ cuatro escalas, fondos y control persistido                     |
| 1.4 — Arte final            | ✅ atlas 16×16, expresiones y siluetas sólidas                     |
| 1.5 — Movimiento y marco    | ✅ paseo, respiración, parpadeo y pantalla dentro del óvalo        |
| 1.5.1 — Luz y mantenimiento | ✅ sueño por luz, tests de transferencia y docs al día             |

## Stack

- **TypeScript estricto** + Vite
- **Canvas 2D** para la pantalla LCD (64×48, escalado entero)
- **Hexagonal**: dominio puro, aplicación con puertos, adaptadores
- **Vitest** (unitario/escenarios), **Playwright** (E2E), **dependency-cruiser** + ESLint (fronteras)
- **Zod** en todas las fronteras (save, packs de contenido)
- **PWA** instalable y offline; **GitHub Pages** como hosting

## Arranque

```bash
npm ci
npm run dev        # http://localhost:5173
npm run verify     # puerta de calidad completa
```

## Scripts

| Script                     | Qué hace                               |
| -------------------------- | -------------------------------------- |
| `npm run dev`              | Servidor de desarrollo                 |
| `npm run build`            | Typecheck + build de producción        |
| `npm run preview`          | Sirve el build                         |
| `npm run typecheck`        | `tsc --noEmit`                         |
| `npm run lint`             | ESLint con reglas de fronteras         |
| `npm run format`           | Prettier                               |
| `npm run test`             | Vitest                                 |
| `npm run test:coverage`    | Vitest con cobertura                   |
| `npm run test:e2e`         | Playwright (requiere `npm run build`)  |
| `npm run deps:check`       | dependency-cruiser                     |
| `npm run validate-content` | Valida el pack y sus referencias       |
| `npm run icons`            | Regenera los iconos PNG de la PWA      |
| `npm run sim`              | Simula vidas por terminal              |
| `npm run balance`          | Simula 1 000 vidas y resume el balance |
| `npm run size`             | Presupuesto de bundle                  |
| `npm run verify`           | Todo lo anterior en orden              |

## Arquitectura

```
src/
  core/          dominio puro: modelos, reglas, eventos — 0 dependencias
  application/   casos de uso y puertos
  adapters/      Canvas, WebAudio, localStorage, reloj, locks
  composition/   composition root y entrada de la app
```

Regla de dependencias: `composition → adapters → application → core`. Se verifica con ESLint (`boundaries/dependencies`) y con dependency-cruiser, y hay tests que prueban que un import prohibido falla.

Decisiones: [`docs/adr/`](docs/adr). Contratos congelados: [`docs/contracts.md`](docs/contracts.md). Balance: [`docs/balance.md`](docs/balance.md). Flujo de trabajo: [`docs/development.md`](docs/development.md). Plan completo: [`docs/plan.md`](docs/plan.md).

## Ramas

`main` está protegida. Cada paquete de trabajo vive en una rama `feat/mX-*` y se integra a `main` al cerrar la ola, con CI verde y revisión del integrador.

## Hosting

GitHub Pages sirve el build en **https://moltogit.github.io/flicky/** con `VITE_BASE=/flicky/`. Cada push a `main` reconstruye y publica tras un `verify` verde. La variable de repositorio `ENABLE_PAGES=true` actúa como interruptor: si se elimina, el job de deploy se salta sin romper CI.
