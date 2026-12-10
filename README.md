# Flicky

Mascota virtual de bolsillo. Un huevo, cuatro etapas y una vida que transcurre en tiempo real.

> Estado: **M0 — fundaciones**. El repositorio contiene el esqueleto arquitectónico, el pipeline de calidad y el arranque de la pantalla LCD. El juego llega en M1–M3.

## Stack

- **TypeScript estricto** + Vite
- **Canvas 2D** para la pantalla LCD (64×48, escalado entero)
- **Hexagonal**: dominio puro, aplicación con puertos, adaptadores
- **Vitest** (unitario/escenarios), **Playwright** (E2E), **dependency-cruiser** + ESLint (fronteras)
- **Zod** en todas las fronteras (save, packs de contenido)
- **PWA** en M6; **GitHub Pages** como hosting

## Arranque

```bash
npm ci
npm run dev        # http://localhost:5173
npm run verify     # puerta de calidad completa
```

## Scripts

| Script                  | Qué hace                              |
| ----------------------- | ------------------------------------- |
| `npm run dev`           | Servidor de desarrollo                |
| `npm run build`         | Typecheck + build de producción       |
| `npm run preview`       | Sirve el build                        |
| `npm run typecheck`     | `tsc --noEmit`                        |
| `npm run lint`          | ESLint con reglas de fronteras        |
| `npm run format`        | Prettier                              |
| `npm run test`          | Vitest                                |
| `npm run test:coverage` | Vitest con cobertura                  |
| `npm run test:e2e`      | Playwright (requiere `npm run build`) |
| `npm run deps:check`    | dependency-cruiser                    |
| `npm run size`          | Presupuesto de bundle                 |
| `npm run verify`        | Todo lo anterior en orden             |

## Arquitectura

```
src/
  core/          dominio puro: modelos, reglas, eventos — 0 dependencias
  application/   casos de uso y puertos
  adapters/      Canvas, WebAudio, localStorage, reloj, locks
  composition/   composition root y entrada de la app
```

Regla de dependencias: `composition → adapters → application → core`. Se verifica con ESLint (`boundaries/dependencies`) y con dependency-cruiser, y hay tests que prueban que un import prohibido falla.

Decisiones: [`docs/adr/`](docs/adr). Flujo de trabajo: [`docs/development.md`](docs/development.md). Plan completo: [`docs/plan.md`](docs/plan.md).

## Ramas

`main` está protegida. Cada paquete de trabajo vive en una rama `feat/mX-*` y se integra a `main` al cerrar la ola, con CI verde y revisión del integrador.

## Hosting

El workflow de GitHub Pages está listo pero **desactivado por defecto**: Pages no está disponible para repositorios privados en el plan actual. Para publicar, habilita Pages con origen «GitHub Actions» y define la variable de repositorio `ENABLE_PAGES=true`. Alternativa sin cambiar la visibilidad: Cloudflare Pages o Netlify sobre el mismo build estático.
