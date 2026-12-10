# Contratos congelados (M1)

Cambiar cualquiera de estos artefactos requiere un ADR, un bump de versión y actualizar a todos los consumidores.

## Dominio — `src/core`

| Archivo                    | Contrato                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `result.ts`                | `Result<T, E>`, `ok`, `err`, `isOk`, `isErr`, `DomainError`                                                                                 |
| `model/epoch.ts`           | `EpochMs` con marca y `epochMs()` que rechaza valores no finitos                                                                            |
| `model/ids.ts`             | `PetId`, `CharacterId`, `FoodId`; minúsculas, números y guion, 1–64                                                                         |
| `model/values.ts`          | `Hunger` (0–4), `Happiness` (0–4), `Discipline` (0–100), `Weight` (1–99), `AgeMinutes` (≥0) con `of()` estricto y `clamp()` para simulación |
| `model/pet.ts`             | `Stage`, `Activity`, `DeathCause`, `Pet`, `LifeRecord`, `createPet()`                                                                       |
| `model/save.ts`            | `Save`, `SaveStats`, `SAVE_VERSION`, `createSave()`                                                                                         |
| `model/settings.ts`        | `Settings`, `Locale`, `DEFAULT_SETTINGS`                                                                                                    |
| `events/domain-events.ts`  | `DomainEventType`, `DomainEvent`, `domainEvent()`                                                                                           |
| `rules/needs-attention.ts` | Predicado puro de atención                                                                                                                  |

### Invariantes

- `core/` no importa nada fuera de `core/`: sin DOM, sin `Date`, sin `localStorage`.
- Los constructores de Value Objects lanzan `RangeError` fuera de rango; la simulación usa `clamp()`.
- `Pet` y `Save` son inmutables: se actualizan por copia.
- `needsAttention()` es puro y no depende de la hora.

## Aplicación — `src/application`

| Puerto                   | Métodos                                                     |
| ------------------------ | ----------------------------------------------------------- |
| `Clock`                  | `now(): EpochMs`                                            |
| `Random`                 | `next(): number` en `[0,1)`                                 |
| `PetRepository`          | `load()`, `save()`, `clear()` con `Result` y `StorageError` |
| `EncyclopediaRepository` | `load()`, `save()` de `EncyclopediaSnapshot`                |
| `EventLog`               | `append()`, `recent()`, `clear()`                           |
| `SingleWriterLock`       | `acquire(): Result<ReleaseLock, LockError>`                 |
| `AudioPort`              | `play()`, `setMuted()`, `isMuted()`                         |
| `Haptics`                | `vibrate()`, `isSupported()`                                |
| `Notifier`               | `permission()`, `requestPermission()`, `notify()`           |
| `Translator`             | `locale`, `t()`                                             |

`view-model.ts` expone `PetViewModel` y `toViewModel()`: proyección pura, sin texto traducible ni detalles de render.

## Esquemas — `src/schemas`

- `save.ts`: formato de disco de la partida (`SaveDto`), versión literal `1`.
- `pack.ts`: `PackSchema` con personajes, comidas, balance, paleta, audio y flags.
- La validación de disco ocurre en adaptadores (`save-codec.ts`), nunca en la aplicación.

## Reglas de cambio

1. **Aditivo y seguro:** nuevo archivo, nuevo puerto opcional, nuevo tipo de evento. No requiere ADR si nadie lo consume todavía.
2. **Breaking:** cambiar la firma de un puerto, un campo de `Save`, un rango de Value Object o el esquema de pack. Requiere ADR, versión y tests de migración.
3. **Prohibido:** que `core/` o `application/` importen `adapters/`, `schemas/` o `composition/`. Lo verifica ESLint y dependency-cruiser.
