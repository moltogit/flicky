# Flujo de desarrollo

## Ramas

| Rama                  | Uso                                                |
| --------------------- | -------------------------------------------------- |
| `main`                | Siempre verde. Solo recibe merges de olas cerradas |
| `feat/m0-foundations` | Paquete de trabajo del hito M0                     |
| `feat/mX-<paquete>`   | Un paquete por rama, con archivos disjuntos        |
| `fix/<tema>`          | Correcciones puntuales                             |

Los merges a `main` son `--no-ff` para conservar el contexto de cada ola. No se hace squash del hito completo: se squash por PR si el PR tiene commits ruidosos.

## Commits

Convencionales: `feat:`, `fix:`, `test:`, `docs:`, `chore:`, `refactor:`. El asunto en imperativo y en minúsculas. El cuerpo explica el _porqué_, no el _qué_.

## Puerta de calidad

`npm run verify` es la única verdad. En CI se ejecuta además Playwright. Un PR no se fusiona si:

- falla typecheck, lint, formato, dependency-cruiser, tests o build;
- el bundle supera 150 kB gzip;
- introduce un import que cruce una frontera de arquitectura;
- no actualiza el ADR correspondiente si cambia una decisión estructural.

## Olas y paralelización

1. Se congelan los contratos (`core/model`, `core/ports`, `schemas/`, `view-model`).
2. Cada paquete recibe una **allowlist de archivos** y trabaja en su worktree.
3. Los archivos compartidos (`container.ts`, `package.json`, `tsconfig`, `vite.config`, lockfile) los toca solo el integrador.
4. La integración es serial: rebase sobre `main`, `npm run verify`, merge `--no-ff`.

## Briefing de un paquete

```
Objetivo:
Contratos congelados: (rutas)
Archivos permitidos: (allowlist)
No tocar: ...
Criterios de aceptación: ...
Tests obligatorios: ...
Entregable: rama + resumen + comandos ejecutados
```

## Definición de hecho

- Tipos estrictos y sin `any`.
- Tests que cubren los criterios de aceptación.
- `npm run verify` verde.
- Sin `TODO` sin issue asociado.
- Documentación o ADR actualizado si aplica.
