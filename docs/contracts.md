# Contratos congelados (M1)

Cambiar cualquiera de estos artefactos requiere un ADR, un bump de versión y actualizar a todos los consumidores.

## Dominio — `src/core`

| Archivo                    | Contrato                                                                                                                                    |
| -------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `result.ts`                | `Result<T, E>`, `ok`, `err`, `isOk`, `isErr`, `DomainError`                                                                                 |
| `model/epoch.ts`           | `EpochMs` con marca y `epochMs()` que rechaza valores no finitos                                                                            |
| `model/ids.ts`             | `PetId`, `CharacterId`, `FoodId`; minúsculas, números y guion, 1–64                                                                         |
| `model/values.ts`          | `Hunger` (0–4), `Happiness` (0–4), `Discipline` (0–100), `Weight` (1–99), `AgeMinutes` (≥0) con `of()` estricto y `clamp()` para simulación |
| `model/pet.ts`             | `Stage`, `Activity`, `DeathCause`, `Pet`, `PetTimers`, `LifeRecord`, `createPet()`                                                          |
| `model/save.ts`            | `Save`, `SaveStats`, `SAVE_VERSION` (4), `createSave()`                                                                                     |
| `model/partner.ts`         | `PartnerSnapshot`                                                                                                                           |
| `model/minigame.ts`        | `MinigameId`, `MinigameConfig`, `MinigameProgress`                                                                                          |
| `model/settings.ts`        | `Settings`, `Locale`, `DEFAULT_SETTINGS`                                                                                                    |
| `model/balance.ts`         | `Balance`: parámetros de simulación                                                                                                         |
| `model/character.ts`       | `CharacterRule`, `EvolutionCriteria`, `CharacterCatalog`                                                                                    |
| `model/food.ts`            | `Food`, `FoodKind`                                                                                                                          |
| `events/domain-events.ts`  | `DomainEventType`, `DomainEvent`, `domainEvent()`                                                                                           |
| `rules/needs-attention.ts` | Predicado puro de atención                                                                                                                  |
| `rules/fsm.ts`             | Tabla de transiciones de actividad                                                                                                          |
| `rules/evolution.ts`       | Etapas, criterios, selección de personaje y longevidad                                                                                      |
| `rules/tick.ts`            | `advanceTime()`: decaimiento, caca, enfermedad, atención, sueño y muerte                                                                    |
| `rules/scoring.ts`         | Puntuación de cuidado 0–100                                                                                                                 |
| `rules/achievements.ts`    | `AchievementId`, `ACHIEVEMENT_IDS`, `evaluateAchievements()`                                                                                |
| `rules/poop.ts`            | `randomPoopDelay()`                                                                                                                         |
| `rules/clock.ts`           | `isClockBehind()` con tolerancia de 60 s                                                                                                    |

### Invariantes

- `core/` no importa nada fuera de `core/`: sin DOM, sin `localStorage`, sin leer el reloj.
- Los constructores de Value Objects lanzan `RangeError` fuera de rango; la simulación usa `clamp()`.
- `Pet` y `Save` son inmutables: se actualizan por copia.
- `needsAttention()` es puro y no depende de la hora.
- `advanceTime()` recibe siempre el instante y la fuente de aleatoriedad; nunca usa `Date.now()` ni `Math.random()`.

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

### Casos de uso

| Caso de uso            | Efecto                                                                    |
| ---------------------- | ------------------------------------------------------------------------- |
| `feedPet(food)`        | Hambre, felicidad, peso y estadísticas; errores si huevo, dormido o lleno |
| `playWithPet()`        | Felicidad y peso; bloqueado si enfermo, dormido o ya feliz                |
| `cleanPoop()`          | Reduce la caca; error si no hay                                           |
| `toggleLights()`       | Alterna la luz                                                            |
| `giveMedicine()`       | Cura; error si no está enferma                                            |
| `scoldPet()`           | Disciplina solo en llamada falsa, una vez por ciclo                       |
| `advanceTimeUseCase()` | Aplica el tiempo transcurrido y persiste                                  |
| `startNewGeneration()` | Memorial, historial y huevo de generación +1                              |
| `finishMinigame()`     | Valida cap diario, aplica recompensas y persiste el progreso              |
| `connectPartner()`     | Forma pareja a partir del código de una mascota adulta                    |
| `exportSaveUseCase()`  | Serializa la partida activa como código portable                          |
| `importSaveUseCase()`  | Valida, migra y guarda una partida importada                              |

`runCommand()` centraliza el ciclo cargar → catch-up → comando → guardar → log. Si el comando falla, el tiempo transcurrido se persiste igualmente.

## Esquemas — `src/schemas`

- `save.ts`: formato de disco de la partida (`SaveDto`), versión literal `4`, con `timers`, `deathCause`, `minigames`, `partner` y `lineage`.
- `pack.ts`: `PackSchema` con personajes (`criteria` de evolución), comidas, balance, paleta, audio, flags y `minigames`.
- La validación de disco ocurre en adaptadores (`save-codec.ts`), nunca en la aplicación.
- `migrations.ts` encadena v1→v2→v3→v4 antes de decodificar.

## Progreso persistido

`Save` guarda `unlocked` (personajes vistos), `achievements` (ids) y `history` (`LifeRecord[]`). `runCommand` aplica `withProgress()` tras cada comando: desbloquea el personaje actual, evalúa logros y registra los nuevos eventos `achievement`.

## Transferencia y bloqueo

- `src/adapters/persistence/transfer.ts`: `FLICKY1.<crc32>.<base64url(JSON)>`; import con checksum, migración y Zod.
- `SingleWriterLock` (Web Locks) garantiza un escritor; la segunda pestaña es de solo lectura.
- La PWA usa Workbox y un manifest generado; los iconos se regeneran con `npm run icons`.

## Reglas de cambio

1. **Aditivo y seguro:** nuevo archivo, nuevo puerto opcional, nuevo tipo de evento. No requiere ADR si nadie lo consume todavía.
2. **Breaking:** cambiar la firma de un puerto, un campo de `Save`, un rango de Value Object o el esquema de pack. Requiere ADR, versión y tests de migración.
3. **Prohibido:** que `core/` o `application/` importen `adapters/`, `schemas/` o `composition/`. Lo verifica ESLint y dependency-cruiser.
