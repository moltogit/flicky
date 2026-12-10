# ADR 0002 — Arquitectura hexagonal y regla de dependencias

- **Estado:** aceptado
- **Fecha:** 2026-12-10

## Contexto

El juego debe sobrevivir a cambios de plataforma (web, PWA instalada, app nativa, hardware) y a cambios de almacenamiento sin reescribir las reglas del juego. Además, el desarrollo se hará con agentes de IA, donde los límites explícitos reducen el retrabajo.

## Decisión

Cuatro capas con dependencias unidireccionales:

```
composition → adapters → application → core
```

- `core/` no importa nada fuera de `core/`: sin DOM, sin `Date`, sin `localStorage`.
- `application/` declara puertos (interfaces) y casos de uso; no conoce adaptadores.
- `adapters/` implementa puertos con tecnología concreta.
- `composition/` es el único lugar que instancia implementaciones (composition root).

La regla se aplica por **dos mecanismos independientes**:

1. ESLint `boundaries/dependencies`, con tests que verifican que un import prohibido produce error.
2. dependency-cruiser con reglas `core-stays-pure` y `application-no-infrastructure`.

## Consecuencias

- Tests del dominio rápidos y deterministas.
- Cambiar `localStorage` por IndexedDB o una API remota es escribir un adaptador.
- Añadir una capa o un puerto exige ADR; no se hace por conveniencia.
- El coste es algo más de ceremonia al crear módulos nuevos, aceptado a cambio de portabilidad y testabilidad.
