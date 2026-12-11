# Flicky — Plan de desarrollo de punta a punta

> Mascota virtual de bolsillo. Clon conceptual del Tamagotchi original (1996) con identidad propia.
> Repositorio: `github.com/moltogit/flicky` (vacío, rama `main` sin commits).
> Documento vivo: se actualiza al cerrar cada hito.

---

## 0. Resumen ejecutivo

| Aspecto       | Decisión                                                                                                  |
| ------------- | --------------------------------------------------------------------------------------------------------- |
| Producto      | **Flicky**: mascota virtual 1-bit, ciclo de vida completo, 12 personajes propios                          |
| Plataforma    | **PWA** instalable, mobile-first, offline, escritorio y móvil                                             |
| Stack         | TypeScript estricto + Vite + Canvas 2D + WebAudio; sin framework de UI en el MVP                          |
| Arquitectura  | **Hexagonal** (dominio puro / aplicación / adaptadores) + 12-Factor adaptado                              |
| Persistencia  | Snapshot autoritativo + log rodante de eventos; `localStorage` detrás de un puerto                        |
| Arte          | Pixel art 1-bit original, pantalla virtual 64×48, paleta de 4 tonos                                       |
| Hitos         | 9 (M0–M8), cada uno con demo jugable y criterios de aceptación verificables                               |
| Secuencia     | Por dependencias, sin estimaciones: contratos congelados y 4 oleadas de trabajo paralelizable (§10)       |
| Configuración | Nombres, personajes, balance, textos y paleta son datos (§6.1–6.4); renombrar no toca código              |
| Ejecución     | Desarrollo dirigido por un agente de IA, con sub-agentes en paralelo sobre paquetes de archivos disjuntos |
| Éxito         | Un jugador completa 3 generaciones sin bugs, sin pérdida de partida y sin instrucciones                   |

**Regla de oro del proyecto:** _el núcleo se construye y se prueba antes de dibujar_. Si el dominio está bien, el arte es sustituible; al revés, no.

---

## 1. Contexto y decisiones ya tomadas

### 1.1 Referencia: qué tomamos de la web oficial

La web oficial de Tamagotchi (Bandai) documenta historia, personajes y líneas de producto, pero **no publica fórmulas internas**. De ahí extraemos:

| Referencia                                                                                                             | Uso                               |
| ---------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| Lanzamiento 23/11/1996; +100 M unidades (jul. 2025)                                                                    | Tono retro, "mascota de bolsillo" |
| Línea **Original**: huevo → bebé → niño → adolescente → adulto; hambre, felicidad, disciplina, caca, sueño, enfermedad | Núcleo del MVP                    |
| Línea **Connection**: comunicación, matrimonio, cría                                                                   | Roadmap post-1.0                  |
| Línea **Paradise**: dial de 4 escalas (celular → cósmico)                                                              | Roadmap v2                        |
| Tamaverse, eventos, Roblox                                                                                             | Roadmap v3 (contenido asíncrono)  |

### 1.2 Identidad y legal

- **Nombre:** Flicky. **No** se usa la marca _Tamagotchi_ ni assets de Bandai.
- **Personajes, sprites y sonidos:** 100 % originales.
- Si en el futuro se busca distribución comercial, revisar nombres de personajes antes de registrar.

### 1.3 Decisiones de producto

- **Un solo guardado activo**, como el dispositivo real. La enciclopedia y el historial de generaciones persisten entre partidas.
- **Sin cuentas, sin servidor, sin cookies, sin analítica** en el MVP. Privacidad por diseño.
- **Sin mecánicas de monetización.** Nada de vidas extra de pago: la muerte es parte del juego.
- **Ausencia justa:** volver tras días no mata a la mascota por defecto (ver §5.7).
- **Todo el contenido es configuración:** nombres, personajes, comidas, curva de balance, textos y paleta viven en packs validados. El código no contiene nombres propios ni cifras de balance.

---

## 2. Alcance

### 2.1 Dentro del MVP (1.0)

- Huevo → bebé → niño → adolescente → adulto → muerte → nueva generación.
- 4 corazones de hambre, 4 de felicidad, disciplina 0–100, peso, edad, generación.
- Caca, enfermedad, sueño nocturno, luces, llamadas de atención, _care mistakes_.
- 2 minijuegos (adivinar izquierda/derecha; atrapar fruta).
- 12 personajes propios con 10 animaciones cada uno.
- Enciclopedia de personajes descubiertos, historial de generaciones y logros básicos.
- Guardado automático, export/import de partida por código.
- PWA offline instalable, i18n es/en, accesibilidad por teclado.
- Panel de debug (solo en desarrollo y con `?debug=1`).

### 2.2 Fuera del MVP (explícito)

| Feature                                        | Versión        |
| ---------------------------------------------- | -------------- |
| Conexión entre dos mascotas (matrimonio, cría) | 1.2            |
| Dial de escalas (celular → cósmico)            | 1.3            |
| Ranking online / eventos asíncronos            | 2.0            |
| Notificaciones push reales                     | 1.4 (opcional) |
| Cuentas y sincronización en nube               | 2.0            |

---

## 3. Principios de ingeniería

1. **El tiempo es un dato, no un efecto.** Toda la simulación es determinista: `(estado, Δt, aleatoriedad sembrada) → estado`.
2. **El dominio no conoce el navegador.** Ni Canvas, ni `localStorage`, ni `window`, ni `Date`.
3. **Dependencias hacia dentro.** `adapters → application → core`. Se verifica en CI, no por convención.
4. **Inmutabilidad por defecto.** Value objects y actualizaciones por copia; sin setters.
5. **Errores como datos.** `Result<T, E>` en el dominio; excepciones solo en la frontera de I/O.
6. **Nada de sobreingeniería.** Sin Redux, sin DI con decoradores, sin event-sourcing puro, sin microservicios.
7. **Todo lo configurable es configurable.** Tiempos, umbrales y pesos viven en `config.ts` + JSON de contenido validado.
8. **Cada decisión arquitectónica deja un ADR.**

---

## 4. Arquitectura

### 4.1 Vista hexagonal

```
                 ┌──────────────────────────────────────┐
   UI / teclado  │  ADAPTADORES DE ENTRADA              │
   Game loop ───▶│  canvas-lcd, input, debug-panel      │
                 └───────────────┬──────────────────────┘
                                 │ GameCommands, GameLoop
                 ┌───────────────▼──────────────────────┐
                 │  APLICACIÓN                          │
                 │  FeedPet, PlayGame, CleanPoop,       │
                 │  AdvanceTime, StartNewGeneration…    │
                 └───────────────┬──────────────────────┘
                                 │ puertos de salida
                 ┌───────────────▼──────────────────────┐
                 │  ADAPTADORES DE SALIDA               │
                 │  LocalStorageRepo, WebAudio, Locks…  │
                 └──────────────────────────────────────┘

   DOMINIO (core/): Pet, Stats, reglas, evolución — 0 dependencias
```

### 4.2 Puertos

| Dirección | Puerto             | Responsabilidad                                   | Adaptadores                              |
| --------- | ------------------ | ------------------------------------------------- | ---------------------------------------- |
| Entrada   | `GameCommands`     | feed, play, clean, lights, medicine, scold, sleep | UI, teclado, tests                       |
| Entrada   | `GameLoop`         | `tick(nowMs)`                                     | rAF, manual                              |
| Entrada   | `SaveAdmin`        | export/import/migrar                              | ajustes, CLI                             |
| Salida    | `Clock`            | `now()`                                           | BrowserClock, ManualClock                |
| Salida    | `Random`           | `next()` 0..1                                     | CryptoRng, SeededRng                     |
| Salida    | `PetRepository`    | load/save/clear                                   | LocalStorage, Memory, IndexedDB (futuro) |
| Salida    | `EncyclopediaRepo` | desbloqueos, historial                            | IndexedDB, Memory                        |
| Salida    | `EventLog`         | eventos de dominio                                | Console, RingBuffer                      |
| Salida    | `AudioPort`        | sfx, mute                                         | WebAudioSynth, NoopAudio                 |
| Salida    | `Haptics`          | vibración (móvil)                                 | NavigatorVibrate, Noop                   |
| Salida    | `SingleWriterLock` | exclusión entre pestañas                          | WebLocks, LeaseLock, Noop                |
| Salida    | `Notifier`         | aviso de atención                                 | Notification, Noop                       |
| Salida    | `Translator`       | i18n                                              | CatalogEs, CatalogEn                     |

### 4.3 12-Factor aplicado (con adaptaciones honestas)

| Factor               | Decisión                                                           |
| -------------------- | ------------------------------------------------------------------ |
| I. Codebase          | Un repo, una rama `main`; entornos = builds, no ramas              |
| II. Dependencias     | `package.json` + lockfile; cero copy-paste de librerías            |
| III. Config          | `import.meta.env` + Zod al arrancar; **sin secretos en cliente**   |
| IV. Backing services | storage como recurso conectable detrás de puerto                   |
| V. Build/Release/Run | artefacto inmutable versionado; release = publicar; run = estático |
| VI. Procesos         | app sin estado en memoria; guardado tras cada comando              |
| VII. Port binding    | servida por URL, sin puertos asumidos                              |
| VIII. Concurrency    | un escritor: `Web Locks` (fallback lease en `localStorage`)        |
| IX. Disposability    | arranque rápido, flush en `pagehide`, guardado idempotente         |
| X. Dev/prod parity   | mismo pipeline; reloj/RNG falsos solo en test o `?debug=1`         |
| XI. Logs             | JSON por línea a consola + buffer circular                         |
| XII. Admin processes | `npm run sim`, `npm run migrate-saves`, `npm run validate-content` |

### 4.4 Patrones que se usan

| Patrón                | Dónde                                       | Motivación                       |
| --------------------- | ------------------------------------------- | -------------------------------- |
| Ports & Adapters      | global                                      | Testabilidad y portabilidad      |
| Strategy/Policy       | `decay`, `evolution`, `sickness`, `scoring` | Balancear sin tocar flujo        |
| FSM tipada            | actividad de la mascota                     | Estados imposibles no compilan   |
| Value Object          | Hunger, Happiness, Weight, Age, EpochMs     | Invariantes en el constructor    |
| Result                | dominio                                     | Errores de negocio explícitos    |
| Repository            | persistencia                                | Adaptadores intercambiables      |
| Factory + Registry    | personajes, comidas                         | Añadir contenido sin `if/else`   |
| Memento + migraciones | saves                                       | Compatibilidad hacia atrás       |
| Command               | casos de uso                                | La UI no muta estado             |
| Observer tipado       | eventos → UI/audio                          | Desacople                        |
| Null Object           | NoopAudio/Notifier/Logger                   | Sin condicionales dispersos      |
| Decorator             | ThrottledSave, ValidatingSave               | Guardado con debounce y Zod      |
| Branded types         | IDs, unidades                               | Errores de unidad en compilación |

**Rechazados:** Singleton mutable, herencia profunda de personajes, Redux, DI con decoradores, event-sourcing completo, microservicios.

---

## 5. Modelo de dominio

### 5.1 Tipos principales

```ts
type Stage = 'egg' | 'baby' | 'child' | 'teen' | 'adult' | 'dead';
type Activity =
  'idle' | 'eating' | 'playing' | 'refusing' | 'sleeping' | 'sick' | 'evolving' | 'dead';

interface Pet {
  readonly id: PetId;
  readonly generation: number;
  readonly characterId: CharacterId;
  readonly stage: Stage;
  readonly activity: Activity;
  readonly bornAt: EpochMs;
  readonly ageMinutes: Minutes;
  readonly hunger: Hunger; // 0..4
  readonly happiness: Happiness; // 0..4
  readonly discipline: Discipline; // 0..100
  readonly weight: Weight; // 1..99
  readonly sick: boolean;
  readonly poop: 0 | 1 | 2 | 3;
  readonly careMistakes: number;
  readonly attentionSince: EpochMs | null;
  readonly fakeCallUntil: EpochMs | null;
}

interface Save {
  readonly version: number; // migraciones
  readonly pet: Pet;
  readonly lastTick: EpochMs;
  readonly stats: { plays: number; meals: number; games: number };
  readonly settings: { sound: boolean; language: 'es' | 'en'; reduceMotion: boolean };
}
```

### 5.2 Parámetros iniciales (todos en `config.ts`)

| Parámetro             | Valor                                                           | Nota                                                   |
| --------------------- | --------------------------------------------------------------- | ------------------------------------------------------ |
| Eclosión              | 5 min                                                           | animación de grietas                                   |
| Etapa bebé            | 60 min                                                          | cuidado intensivo                                      |
| Etapa niño            | 24 h                                                            |                                                        |
| Etapa adolescente     | 48 h                                                            |                                                        |
| Vida adulta           | 5–10 días                                                       | longevidad según cuidado                               |
| Hambre                | −1 corazón / 40 min                                             |                                                        |
| Felicidad             | −1 corazón / 25 min                                             |                                                        |
| Sueño                 | La luz controla el sueño                                        | apagada duerme ×0.5; encendida de noche felicidad ×1.5 |
| Caca                  | cada 3–4 h (aleatorio)                                          | máx. 3 en pantalla                                     |
| Enfermedad            | 0.5 %/h base; +2 %/h por caca; +5 %/h con hambre 0; tope 25 %/h |                                                        |
| Llamada de atención   | cada 10 min si hay necesidad                                    |                                                        |
| _Care mistake_        | a los 15 min ignorando la llamada                               |                                                        |
| Disciplina            | +25 al regañar llamada falsa                                    |                                                        |
| Muerte por abandono   | 12 h acumuladas con hambre y felicidad a 0                      |                                                        |
| Muerte por enfermedad | 6 h sin curar                                                   |                                                        |
| Peso                  | inicial 5; comida +1, snack +2, minijuego −1                    | mínimo 1                                               |

**Resolución del tick:** pasos fijos de **1 minuto** del reloj de juego. 48 h = 2 880 pasos (trivial). El core recibe `elapsedMs` y lo descompone; nunca lee el reloj.

### 5.3 Ciclo de vida y evolución

| Etapa       | Duración  | Sale a                    |
| ----------- | --------- | ------------------------- |
| Huevo       | 5 min     | Bebé (Pip)                |
| Bebé        | 1 h       | Niño (Bolo o Pepa)        |
| Niño        | 24 h      | Adolescente (Tizo o Momi) |
| Adolescente | 48 h      | Adulto (según tabla)      |
| Adulto      | 5–10 días | Muerte por vejez          |

**Tabla de evolución a adulto** (se balancea en M7):

| _Care mistakes_ | Disciplina | Peso       | Adulto       |
| --------------- | ---------- | ---------- | ------------ |
| 0–1             | ≥ 90       | ≤ 18       | Nilo         |
| 0–1             | ≥ 75       | ≤ 22       | Lumi         |
| 2–3             | ≥ 50       | ≤ 28       | Tavo         |
| 4–5             | cualquiera | cualquiera | Rufo         |
| ≥ 6 o peso > 30 | cualquiera | cualquiera | Grin / Chopo |

### 5.4 Personajes (12, provisionales)

| ID     | Nombre | Etapa | Rasgo visual          |
| ------ | ------ | ----- | --------------------- |
| egg-01 | Huevo  | egg   | moteado, grietas      |
| pip    | Pip    | baby  | bola con ojos enormes |
| bolo   | Bolo   | child | redondo, sin patas    |
| pepa   | Pepa   | child | dos patas, antena     |
| tizo   | Tizo   | teen  | orejas largas         |
| momi   | Momi   | teen  | pico, cola            |
| nilo   | Nilo   | adult | esbelto, orejas altas |
| lumi   | Lumi   | adult | redondo, brillo       |
| tavo   | Tavo   | adult | fornido, ceño         |
| rufo   | Rufo   | adult | despeinado, panza     |
| grin   | Grin   | adult | dientes, mirada torva |
| chopo  | Chopo  | adult | caído, ojeras         |

Cada personaje requiere animaciones: `idle` (2 frames), `happy`, `sad`, `eat`, `play`, `sleep`, `sick`, `poop`, `evolve`, `die`.

Los nombres de la tabla son **valores por defecto del pack de contenido**, no constantes del código. En TypeScript cada personaje es un `id` + `nameKey`; el nombre visible se resuelve con i18n (`char.nilo` → «Nilo»). Cambiar nombre, sprite, orden o tabla de evolución es editar JSON, no recompilar lógica.

### 5.5 Pantallas y navegación

| Pantalla          | Contenido                                                                              |
| ----------------- | -------------------------------------------------------------------------------------- |
| Principal         | mascota, icono de atención, reloj                                                      |
| Menú              | carrusel de 8 iconos (comida, luz, juego, medicina, baño, disciplina, estado, ajustes) |
| Comida            | elegir plato o snack                                                                   |
| Estado            | edad, peso, disciplina, generación, cuidados                                           |
| Minijuego         | 2 variantes                                                                            |
| Evolución         | cutscene de 3 s, no interrumpible                                                      |
| Muerte / memorial | edad, generación, causa, "Nuevo huevo"                                                 |
| Enciclopedia      | 12 fichas, bloqueadas/descubiertas                                                     |
| Ajustes           | sonido, idioma, movimiento reducido, exportar/importar                                 |

**Controles:** botones A (ciclar), B (seleccionar), C (cancelar). Teclado: `A/S/D` o flechas + `Enter`/`Esc`. Zonas táctiles ≥ 48 px.

### 5.6 Persistencia

- Clave única `flicky:save:v1`, JSON validado con Zod.
- Guardado: debounce 1 s tras cada comando + flush en `visibilitychange`/`pagehide`.
- **Migraciones** como cadena de funciones puras `(SaveVn) => SaveVn+1`.
- **Export:** JSON → comprimido → Base64 + checksum CRC32 → código de partida.
- **Import:** límite de tamaño, validación estricta, mensaje claro si es inválido.
- **Multi-pestaña:** `Web Locks`; la segunda pestaña muestra "Flicky está abierto en otra pestaña" y queda en solo lectura.

### 5.7 Política de ausencia

| Ausencia | Efecto                                                                                                     |
| -------- | ---------------------------------------------------------------------------------------------------------- |
| ≤ 48 h   | simulación normal                                                                                          |
| > 48 h   | simulación hasta 48 h; al volver, la mascota sobrevive con hambre/felicidad a 0 y **máx. 3 care mistakes** |
| > 7 días | la mascota sobrevive igualmente; nunca muere por ausencia (decisión de producto)                           |

Razón: castigar la vida real es la principal causa de abandono de este género.

### 5.8 Muerte y legado

Al morir: pantalla de memorial, resumen de la vida y botón "Nuevo huevo". Se incrementa `generation`, se conserva la enciclopedia y se registra la vida en el historial (personaje, edad, causa, cuidados).

---

## 6. Arte, audio y contenido

- **Lienzo lógico:** 64×48, rejilla de 8 px, escalado entero (`image-rendering: pixelated`).
- **Paleta:** 4 tonos (#0f1a12, #3f5f3f, #9fbf8f, #e8f0d8) — ajustable por tema.
- **Pipeline:** Aseprite (1-bit) → PNG + JSON atlas → `src/content/sprites.json`.
- **Audio:** WebAudio, ondas cuadrada/triángulo, 10 SFX + melodía de 8 compases; sin archivos pesados.
- **Contenido:** todo en JSON validado (`characters.json`, `foods.json`, `minigames.json`, `i18n/*.json`), con `npm run validate-content` en CI.
- **Placeholders:** cajas de 8 px con letra inicial durante M2–M4; el arte final sustituye sin tocar código.

### 6.1 Configuración por capas

La configuración se resuelve al arrancar, con precedencia determinista (de menor a mayor):

| Capa       | Origen                  | Uso                                        |
| ---------- | ----------------------- | ------------------------------------------ |
| 1. Base    | `src/content/defaults/` | Valores de fábrica del juego               |
| 2. Pack    | `content/packs/<id>/`   | Set de personajes, balance, paleta, textos |
| 3. Usuario | `settings` del save     | Idioma, sonido, movimiento reducido, tema  |
| 4. Debug   | `localStorage`          | Solo con `?debug=1`; nunca en producción   |

Cada capa se valida con Zod y se fusiona con un _deep merge_ determinista (las listas se reemplazan, no se concatenan). El resultado se congela con `Object.freeze` y se registra en el log qué capas se aplicaron, para que una partida sea reproducible.

### 6.2 Esquema de un pack

```ts
const PackSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  nameKey: z.string(), // i18n, nunca texto literal
  characters: z.array(CharacterSchema).min(1),
  foods: z.array(FoodSchema),
  balance: BalanceSchema, // §5.2 completo
  palette: PaletteSchema, // 4 tonos
  audio: AudioMapSchema,
  flags: z.object({
    minigames: z.boolean(),
    notifications: z.boolean(),
    debugPanel: z.boolean(),
  }),
});

const CharacterSchema = z.object({
  id: z.string(),
  stage: z.enum(['egg', 'baby', 'child', 'teen', 'adult']),
  nameKey: z.string(),
  sprite: z.string(),
  animations: z.record(z.string(), z.object({ frames: z.number(), ms: z.number() })),
  evolution: z.object({ from: z.array(z.string()), rule: z.string() }),
  weightBand: z.object({ min: z.number(), max: z.number() }),
});
```

### 6.3 Qué es configurable (y qué no)

**Configurable:** tiempos y decaimientos, umbrales, tabla de evolución, personajes y animaciones, comidas y recompensas, puntuación y topes de minijuegos, paleta y tema, disposición de iconos, textos y locales, flags de features, política de ausencia, límites de export/import, mapa de audio y háptica.

**No configurable (invariantes):**

| Invariante                                             | Motivo                                                                           |
| ------------------------------------------------------ | -------------------------------------------------------------------------------- |
| Rangos de los Value Objects (p. ej. 4 corazones)       | Coherencia del dominio; el máximo viene del balance, pero se valida al construir |
| Monotonía de la edad y del contador de generación      | Evita estados imposibles                                                         |
| Regla de dependencias `adapters → application → core`  | Arquitectura, verificada por lint                                                |
| Versión del esquema de save y su cadena de migraciones | Compatibilidad de datos                                                          |
| Límites de tamaño y validación de import               | Seguridad                                                                        |
| Estructura del atlas y tamaño del LCD                  | Contrato de render                                                               |

### 6.4 Validación, versionado y Tuning Lab

- **`npm run validate-content`** en CI: esquema Zod, referencias cruzadas (todo `sprite` existe en el atlas, todo `nameKey` existe en **cada** locale, toda comida referenciada, toda regla de evolución alcanzable, sin huérfanos).
- **Runtime:** _fail-fast_ en desarrollo; en producción, fallback al pack por defecto con advertencia en el log (el juego nunca queda en pantalla en blanco por un pack roto).
- **Save vinculado al pack:** guarda `packId` y `packVersion`; al cargar con versión distinta se aplica migración o se avisa «partida de otro pack» con opción explícita de continuar.
- **Tuning Lab** (`?debug=1`): sliders sobre el balance, botón «exportar `balance.json`» y «simular 30 días» en vivo. Los valores ajustados se copian al pack; no se guardan en el save.
- **Tests de contenido:** todo personaje alcanzable, toda comida usada, todo locale completo, todo pack válido.

---

## 7. Estructura del repositorio

```
flicky/
  .github/
    workflows/ci.yml  deploy-pages.yml
    pull_request_template.md
    ISSUE_TEMPLATE/
  docs/
    adr/0001-stack.md … 0007-contenido.md
    architecture.md
    gameplay-tuning.md
  public/
    icons/  manifest.webmanifest
  src/
    core/
      model/        pet.ts stats.ts value-objects.ts ids.ts
      rules/        decay.ts evolution.ts sickness.ts discipline.ts
      events/       domain-events.ts
      errors.ts
    application/
      ports/        clock.ts random.ts pet-repository.ts …
      use-cases/    feed-pet.ts play.ts clean.ts advance-time.ts …
      view-model.ts
    adapters/
      storage/      local-storage-repo.ts memory-repo.ts migrations/
      render/       canvas-lcd.ts sprite-atlas.ts animations.ts
      audio/        web-audio-synth.ts noop-audio.ts
      clock/        browser-clock.ts manual-clock.ts
      lock/         web-locks.ts lease-lock.ts noop-lock.ts
      logging/      console-log.ts ring-buffer.ts
      i18n/         catalog.ts
    composition/
      container.ts  main.ts
    content/
      defaults/     pack.json characters.json foods.json balance.json
      i18n/         es.json en.json
  content/
    packs/          <id>/  pack.json characters.json foods.json balance.json i18n/
  schemas/          save.ts pack.ts balance.ts   (Zod, fuente de tipos)
  tests/
    unit/  scenarios/  contract/  e2e/  fixtures/
  scripts/
    sim.ts  migrate-saves.ts  validate-content.ts
```

**Convenciones:** rama `main` protegida; PR obligatorio con CI verde; commits convencionales (`feat:`, `fix:`, `docs:`, `test:`, `chore:`); un ADR por decisión estructural.

---

## 8. Calidad, CI/CD y presupuestos

### 8.1 TypeScript

```jsonc
"strict": true,
"noUncheckedIndexedAccess": true,
"exactOptionalPropertyTypes": true,
"noImplicitOverride": true,
"noPropertyAccessFromIndexSignature": true
```

`any` prohibido (excepción justificada en PR). Zod en toda frontera (save, import, contenido).

### 8.2 Pirámide de pruebas

| Nivel                   | Herramienta                      | Meta                                    |
| ----------------------- | -------------------------------- | --------------------------------------- |
| Unit dominio            | Vitest                           | cobertura `core/` ≥ 90 %                |
| Escenarios              | Vitest + ManualClock + SeededRng | 40 escenarios jugables                  |
| Contrato de adaptadores | Vitest                           | misma suite contra Memory/LocalStorage  |
| Property-based          | fast-check                       | invariantes (rangos, monotonía, no NaN) |
| E2E                     | Playwright                       | 6 flujos críticos                       |
| Mutación (opcional)     | Stryker                          | ≥ 70 % en `core/`                       |

**DSL de escenarios:**

```ts
scenario('cuidado perfecto termina en Nilo')
  .feed(3)
  .play(2)
  .clean()
  .sleep()
  .advance(hours(72))
  .expectCharacter('nilo')
  .expectAlive();
```

### 8.3 CI (GitHub Actions)

En cada PR: `npm ci` → `typecheck` → `lint` → `dependency-cruiser` → `test --coverage` → `build` → `size-limit` → `playwright`.
En `main`: deploy a **GitHub Pages** con `actions/upload-pages-artifact` + `actions/deploy-pages`, más tag de release. Cache de `node_modules` y de Playwright.

### 8.4 Presupuestos

| Métrica            | Objetivo        |
| ------------------ | --------------- |
| JS inicial         | < 150 KB gzip   |
| TTI en móvil medio | < 1.5 s         |
| Frame time         | < 4 ms (60 fps) |
| Lighthouse PWA     | ≥ 90            |
| Cobertura dominio  | ≥ 90 %          |
| Tamaño de save     | < 8 KB          |

### 8.5 Accesibilidad

Teclado completo, `aria-live` con el estado de la mascota, `prefers-reduced-motion`, contraste mínimo 4.5:1, foco visible, textos no incrustados en imágenes.

### 8.6 Hosting: GitHub Pages

Decisión: **GitHub Pages** para 1.0, servido desde `main` con Actions. URL inicial `https://moltogit.github.io/flicky/`.

| Aspecto        | Decisión                                                                                                   |
| -------------- | ---------------------------------------------------------------------------------------------------------- |
| `base` de Vite | `/flicky/` en producción, `/` en desarrollo (`VITE_BASE` por entorno)                                      |
| Rutas          | Relativas; el juego cabe en una sola ruta. Si aparecen rutas, copiar `index.html` a `404.html` en el build |
| Service worker | Registro con scope del `base`; precache con rutas relativas                                                |
| HTTPS          | Incluido, requisito de PWA y de Web Locks                                                                  |
| CSP            | Sin headers configurables: se aplica `meta http-equiv="Content-Security-Policy"` en el HTML                |
| Caché          | No configurable; los assets con hash y el service worker resuelven la invalidación                         |
| Límites        | 1 GB de sitio y ~100 GB/mes de tráfico; suficiente para 1.0                                                |
| Dominio propio | Opcional vía `CNAME` + DNS; no cambia el pipeline                                                          |
| Previews de PR | No disponibles en Pages; se evalúan más adelante (Cloudflare Pages) solo si hacen falta                    |

Workflow: permisos `pages: write` + `id-token: write`, entorno `github-pages`, concurrencia por rama y `cancel-in-progress`. El job de deploy solo corre si `verify` pasa.

**Nota operativa:** el repositorio es público y Pages está activo en `https://moltogit.github.io/flicky/`. El workflow conserva la variable `ENABLE_PAGES=true` como interruptor de despliegue; sin ella, el job se salta sin romper CI.

---

## 9. Hitos

Cada hito termina con **demo jugable**, CI verde y ADR si aplica. El progreso se mide en **puertas verdes** (tests + criterios de aceptación), no en tiempo: la secuencia la dictan las dependencias (§10).

---

### M0 — Fundaciones del repositorio

**Depende de:** nada · **Oleada:** 0 (secuencial; bloquea al resto)

**Objetivo:** que cualquier persona o agente clone, ejecute y vea CI verde sin ambigüedad.

**Tareas**

- [ ] `npm create vite` (TS, vanilla), estructura de carpetas de §7.
- [ ] `tsconfig` estricto, ESLint flat + typescript-eslint + boundaries, Prettier, EditorConfig, `.nvmrc`.
- [ ] Vitest, Playwright, `size-limit`, `dependency-cruiser`.
- [ ] GitHub Actions `ci.yml` y deploy en `main`.
- [ ] `docs/adr/0001-stack.md`, `0002-hexagonal.md`, `0003-persistencia.md`.
- [ ] PR template, plantillas de issue, milestones M0–M8 en GitHub, `main` protegida.
- [ ] `README.md` con arranque, scripts y mapa de arquitectura.

**Aceptación**

- `npm ci && npm run verify` pasa en local y en CI.
- Regla de fronteras: un import de `render/` dentro de `core/` **rompe** el lint (test de la regla).
- Deploy vacío accesible por URL.

**Riesgos:** fricción de tooling → mantener el `verify` como único comando de verdad.

---

### M1 — Núcleo de simulación

**Depende de:** M0 + contratos congelados · **Oleada:** 1 (secuencial: un solo dueño del dominio)

**Objetivo:** el juego completo jugable por terminal, sin UI.

**Tareas**

- [ ] Value objects con invariantes (`Hunger`, `Happiness`, `Discipline`, `Weight`, `Age`, `EpochMs`).
- [ ] FSM de actividad con tabla de transiciones tipada.
- [ ] Reglas: `decay`, `sickness`, `poop`, `sleep`, `discipline`, `careMistakes`.
- [ ] Evolución por etapa y tabla de adultos; muerte y causa.
- [ ] Casos de uso: `FeedPet`, `PlayGame`, `CleanPoop`, `ToggleLights`, `GiveMedicine`, `Scold`, `AdvanceTime`, `StartNewGeneration`.
- [ ] Puertos: `Clock`, `Random`, `PetRepository`, `EventLog` (+ implementaciones `ManualClock`, `SeededRng`, `MemoryRepo`, `NullLogger`).
- [ ] `view-model.ts` puro para la futura UI.
- [ ] Tests: unitarios, 30+ escenarios, property-based.
- [ ] `scripts/sim.ts` (CLI de balanceo: N días, política de cuidado, salida de tabla).

**Aceptación**

- `npm run sim -- --days=30 --policy=good` produce una vida coherente en < 1 s.
- Mismo seed ⇒ mismo resultado byte a byte.
- 3 generaciones consecutivas simuladas sin estados imposibles.
- Cobertura `core/` ≥ 90 %; sin `any`.

**Riesgos:** balance prematuro → no tocar números aún, solo dejarlos configurables.

---

### M2 — Pantalla LCD, carcasa e input

**Depende de:** contratos de `view-model` y atlas definidos en M1 · **Oleada:** 1–2 (paralelizable con M3)

**Objetivo:** ver y controlar la mascota en el navegador con placeholders.

**Tareas**

- [ ] Render Canvas 2D 64×48, escalado entero, letterbox, DPR.
- [ ] Carcasa tipo huevo en CSS, botones A/B/C, responsive.
- [ ] Input unificado (ratón, táctil, teclado) con antirrebote.
- [ ] Motor de animación por frames desde `sprites.json` (placeholders de 8 px).
- [ ] Iconos de menú y navegación A/B/C.
- [ ] Loop con `requestAnimationFrame`, pausa en `visibilitychange`.
- [ ] `?debug=1`: muestra estado crudo y permite acelerar el tiempo.

**Aceptación**

- Se puede alimentar y limpiar desde móvil y escritorio.
- 60 fps en un móvil de gama media; sin reflow al redimensionar.
- Sin errores de consola ni warnings de accesibilidad básicos.

---

### M3 — Bucle de juego completo

**Depende de:** M1 (reglas) y M2 (input/render) · **Oleada:** 2 (paralelizable con M4 y M6 en partes)

**Objetivo:** que la mascota "viva": pida atención, enferme, duerma y muera.

**Tareas**

- [ ] Comida y snack con animación y efecto en stats/peso.
- [ ] Baño, medicina (1–3 dosis), disciplina (regañar llamada falsa).
- [ ] Ciclo día/noche, luces, sueño y despertar.
- [ ] Llamadas de atención con beep y contador de _care mistakes_.
- [ ] Enfermedad, curación y muerte por negligencia.
- [ ] Cutscene de evolución y transición de etapas.
- [ ] Pantalla de estado y de ajustes.
- [ ] Feedback: corazones, iconos de alerta, animaciones de reacción.

**Aceptación**

- Una sesión de 20 min reproduce el ritmo del original.
- Ignorar 15 min una llamada suma exactamente 1 _care mistake_.
- Apagar la luz fuera de horario no rompe nada.
- Muerte y "nuevo huevo" funcionan sin recargar.

---

### M4 — Ciclo de vida, legado y enciclopedia

**Depende de:** M1 y M3 · **Oleada:** 2–3 (paralelizable con M5; el arte corre aparte)

**Objetivo:** cerrar el bucle largo del juego.

**Tareas**

- [ ] Tabla de evolución completa con 12 personajes.
- [ ] Muerte por vejez con longevidad según cuidado.
- [ ] Memorial con resumen y récord de generación.
- [ ] Nueva generación conservando enciclopedia e historial.
- [ ] Enciclopedia (12 fichas, silueta si no descubierto).
- [ ] 8 logros (primera eclosión, 3 generaciones, adulto perfecto, etc.).
- [ ] Pantalla de historial de vidas.

**Aceptación**

- 3 generaciones completas jugadas de principio a fin.
- La enciclopedia no se pierde al morir.
- Cada adulto es alcanzable con una política de cuidado documentada.

---

### M5 — Minijuegos y audio

**Depende de:** M3 · **Oleada:** 3 (paralelizable con M6 y con el arte final)

**Objetivo:** dar profundidad y personalidad.

**Tareas**

- [ ] Minijuego 1: adivinar izquierda/derecha (5 rondas, recompensa felicidad).
- [ ] Minijuego 2: atrapar fruta (ventana de tiempo, recompensa peso/felicidad).
- [ ] Puntuación con `MinigameScoring` (Strategy) y límites diarios.
- [ ] WebAudio: 10 SFX + melodía; `NoopAudio` cuando está silenciado.
- [ ] Vibración opcional en móvil (`Haptics`).
- [ ] Curva de dificultad y economía de recompensas.

**Aceptación**

- Los minijuegos no pueden explotarse (tope de recompensa/día).
- El audio no suena antes de la interacción del usuario (política de autoplay).
- Silenciar persiste entre sesiones.

---

### M6 — Persistencia real, offline y multi-pestaña

**Depende de:** M1 (contrato de repositorio) · **Oleada:** 2–3 (paralelizable con M4/M5; no requiere UI final)

**Objetivo:** que cerrar el navegador no importe.

**Tareas**

- [ ] `LocalStorageRepo` + `ValidatingSaveRepo` (Zod) + `ThrottledSaveRepo`.
- [ ] Migraciones versionadas y suite de compatibilidad con saves antiguos.
- [ ] Catch-up al arrancar + política de ausencia (§5.7).
- [ ] Export/import por código con checksum y límite de tamaño.
- [ ] `WebLocks` + fallback lease; UI de "otra pestaña".
- [ ] Flush en `pagehide`/`visibilitychange`.
- [ ] Service worker (Workbox) y manifest; instalación en móvil.
- [ ] Detección de manipulación de reloj (aviso, no bloqueo).

**Aceptación**

- Cerrar 24 h y reabrir produce el estado esperado (test con reloj falso).
- Importar un save corrupto no rompe la app.
- Dos pestañas: solo una simula.
- Instalable y funcional sin red.

---

### M7 — Meta, i18n, accesibilidad y balance

**Depende de:** M4, M5 y M6 · **Oleada:** 3–4 (arte, traducción y auditorías en paralelo; balance secuencial)

**Objetivo:** producto terminado, no solo funcional.

**Tareas**

- [ ] i18n es/en con catálogos externos; cero strings incrustados.
- [ ] Revisión de accesibilidad (teclado, `aria-live`, reduced motion, contraste).
- [ ] Balance con `npm run sim` sobre 1 000 vidas simuladas.
- [ ] Arte final de los 12 personajes y sustitución de placeholders.
- [ ] Pulido visual: transiciones, partículas, tipografía del LCD.
- [ ] Panel de debug definitivo y documentación de tuning.

**Aceptación**

- Tabla de evolución alcanzable y documentada.
- Lighthouse ≥ 90 en PWA y accesibilidad.
- Un usuario nuevo juega sin instrucciones (test con 3 personas).

---

### M8 — Release 1.0

**Depende de:** M7 completo · **Oleada:** 4 (secuencial; cierre)

**Objetivo:** publicar en GitHub Pages con red de seguridad.

**Tareas**

- [ ] QA final: matriz de navegadores (Chrome, Safari iOS, Firefox), orientación y tamaños.
- [ ] Revisión de seguridad: CSP, sin `eval`, validación de import, límites de tamaño.
- [ ] Rendimiento: presupuestos de §8.4 y perfilado en móvil real.
- [ ] `CHANGELOG.md`, versión `1.0.0`, tag y release notes.
- [ ] Deploy de producción + dominio + verificación de cache.
- [ ] Documentación de mantenimiento y runbook de rollback.

**Aceptación**

- Checklist de release completa.
- Soak test: 200 ciclos abrir/cerrar y 30 días simulados sin pérdida ni corrupción.
- Rollback probado a la versión anterior.

---

## 10. Secuencia, dependencias y paralelización

### 10.1 Principio

No hay estimaciones: el progreso se mide en **puertas verdes** (CI + criterios de aceptación). La secuencia la dictan las dependencias técnicas, no el calendario.

### 10.2 Camino crítico

```
M0 ─▶ contratos ─▶ M1 ─▶ M3 ─▶ M4 ─▶ M7 ─▶ M8
         │           │      │      │
         │           ├─▶ M2 ─┘      │
         │           ├─▶ M6 ────────┤
         │           └─▶ M5 ────────┘
```

M2 arranca en cuanto exista el contrato de `view-model`; M6 en cuanto exista el puerto de repositorio; M5 en cuanto cierre M3. **M4, M5 y M6 son intercambiables entre sí.**

### 10.3 Puerta de contratos (fin de M0 + primer bloque de M1)

Antes de paralelizar se congelan:

- `core/model` tipos + Value Objects
- `application/ports/*`
- `core/events/*`
- `application/view-model.ts` (forma exacta)
- `schemas/` (save, pack, balance)
- tokens de diseño (LCD 64×48, paleta, formato de atlas)
- convención de claves i18n

Cambiar un contrato después exige ADR + bump de versión + actualización de todos los consumidores. Es el precio de paralelizar; sin esto, el paralelismo genera retrabajo.

### 10.4 Oleadas de trabajo

| Oleada | Paquetes paralelos                                                                                                                                                               | Depende de | Archivos (disjuntos)                                           |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- | -------------------------------------------------------------- |
| 0      | Scaffolding + contratos                                                                                                                                                          | —          | repo, configs, `core/model`, `application/ports`, `schemas/`   |
| 1      | A. Reglas de dominio + tests · B. Pack de contenido + i18n + `validate-content` · C. Storage + migraciones + contrato de repos · D. Render/audio con fixtures · E. CI/ADR/README | Contratos  | `core/rules`, `content/`, `adapters/storage`, `adapters/render | audio`, `.github`/`docs` |
| 2      | F. Casos de uso + container (integrador) · G. UI shell + input · H. E2E desde criterios · I. CLI de balance + Tuning Lab                                                         | Oleada 1   | `application`, `ui`, `tests/e2e`, `scripts`                    |
| 3      | J. Arte 12 personajes · K. SFX/melodía · L. Traducción EN · M. Accesibilidad/rendimiento · N. Offline/PWA (M6)                                                                   | M3 / M4    | `public/`, `content/packs`, `adapters/audio`, `i18n`, docs     |
| 4      | Integración, QA y release                                                                                                                                                        | Todo       | `composition`, `package.json`, CI, release                     |

Regla: **un paquete = un conjunto disjunto de archivos**. Si dos paquetes necesitan el mismo archivo, se fusionan o se secuencian.

### 10.5 Qué NO se paraleliza

| Elemento                                            | Motivo                                      |
| --------------------------------------------------- | ------------------------------------------- |
| Tipos, contratos y esquemas                         | Todo lo demás depende de ellos              |
| `pet.ts`, FSM y tabla de transiciones               | Un solo dueño evita estados contradictorios |
| Tabla de evolución y balance                        | Números contradictorios entre agentes       |
| `composition/container.ts`                          | Punto único de cableado                     |
| `package.json`, lockfile, `tsconfig`, `vite.config` | Conflictos triviales y costosos             |
| Migraciones de save                                 | Cadena ordenada por naturaleza              |

Estos archivos los toca solo el **integrador**.

### 10.6 Reglas de trabajo con sub-agentes

1. Cada sub-agente recibe un **briefing cerrado**: objetivo, contratos congelados, allowlist de archivos, "no tocar", criterios de aceptación y tests que debe dejar verdes.
2. Trabaja en su **worktree** aislado y devuelve una rama; la integración es serial y la hace el agente principal.
3. **Nunca** edita archivos compartidos: si los necesita, propone un parche o un ADR.
4. Los **contratos ejecutables** son el árbitro: si el contrato y el agente discrepan, gana el contrato.
5. Definición de hecho: tipos estrictos, tests, lint, sin `TODO` sin issue, resumen de comandos ejecutados.
6. El integrador corre la suite completa + `dependency-cruiser` antes de fusionar.

Plantilla de briefing:

```
Objetivo:
Contratos congelados: (rutas)
Archivos permitidos: (allowlist)
No tocar: ...
Criterios de aceptación: ...
Tests obligatorios: ...
Entregable: rama + resumen + comandos ejecutados
```

### 10.7 Dónde aporta y dónde no

- **Aporta:** contenido, adaptadores, tests de escenario, arte/audio, traducciones, documentación y auditorías de accesibilidad/rendimiento.
- **No aporta:** diseño del dominio, integración y balance. Ahí un solo agente debe mantener la coherencia.
- **Coste:** cada sub-agente arranca sin contexto; el briefing es largo. Vale la pena en paquetes con archivos disjuntos y criterios claros.

---

## 11. Riesgos y mitigaciones

| Riesgo                                      | Prob. | Impacto | Mitigación                                                                                 |
| ------------------------------------------- | ----- | ------- | ------------------------------------------------------------------------------------------ |
| _Scope creep_ (dial, online)                | Alta  | Alto    | Fuera de alcance por escrito; congelado hasta 1.1                                          |
| Balance monótono o injusto                  | Media | Alto    | CLI de simulación + 1 000 vidas antes de M7                                                |
| Pérdida de partida en móvil                 | Media | Alto    | Guardado en cada comando + flush en `pagehide`                                             |
| Dos pestañas corrompen el save              | Media | Medio   | Web Locks + lease fallback                                                                 |
| Arte final retrasa la release               | Media | Medio   | Placeholders desde M2; el arte no bloquea código                                           |
| Bugs de zona horaria/sueño                  | Media | Medio   | Reloj inyectado y tests con TZ distintas                                                   |
| Autoplay de audio bloqueado                 | Alta  | Bajo    | Audio solo tras primera interacción                                                        |
| Curva de evolución inalcanzable             | Media | Alto    | Tests de escenario por cada adulto                                                         |
| Fatiga de tests en adaptadores              | Media | Bajo    | Contratos compartidos, no duplicación                                                      |
| Conflictos de integración entre sub-agentes | Media | Medio   | Contratos congelados + allowlist de archivos + integrador único                            |
| Límites de GitHub Pages (sin headers, 1 GB) | Baja  | Bajo    | CSP por `<meta>`, assets con hash y service worker; migrar a Cloudflare Pages si se supera |

---

## 12. Checklist de release 1.0

- [ ] CI verde y cobertura en objetivo.
- [ ] 3 generaciones jugadas sin bugs bloqueantes.
- [ ] Sin pérdida de datos en 50 ciclos abrir/cerrar.
- [ ] Export/import verificado en otro navegador.
- [ ] PWA instalable y offline en iOS y Android.
- [ ] Deploy en GitHub Pages con `base` correcto, service worker activo y PWA instalada desde la URL pública.
- [ ] Presupuestos de rendimiento cumplidos.
- [ ] i18n completo (es/en), sin strings sueltos.
- [ ] Accesibilidad revisada con teclado y lector de pantalla.
- [ ] ADRs al día y `README` con arquitectura.
- [ ] Rollback probado.

---

## 13. Post-1.0

| Versión | Contenido                                            | Notas de arquitectura                                                |
| ------- | ---------------------------------------------------- | -------------------------------------------------------------------- |
| 1.2     | Conexión: dos mascotas se visitan, matrimonio y cría | Nuevo puerto `PeerPort`; adaptadores por código/enlace; sin servidor |
| 1.1     | Notificaciones de atención locales (opt-in)          | `Notifier` ya existe; solo añadir permiso                            |
| 1.3     | Dial de escalas (celular → cósmico)                  | Nuevo `ZoomPort`; el dominio no cambia                               |
| 2.0     | Ranking y eventos asíncronos                         | Requiere BFF mínimo, cuentas y política de privacidad                |

---

## 14. ADRs previstos

1. **0001** Stack: TypeScript + Vite + Canvas 2D (y por qué no Godot/Expo).
2. **0002** Hexagonal y regla de dependencias aplicada por lint.
3. **0003** Persistencia: snapshot + log rodante, no event-sourcing.
4. **0004** Tiempo y aleatoriedad inyectados; determinismo por semilla.
5. **0005** Single-writer con Web Locks y fallback lease.
6. **0006** Política de ausencia: la mascota no muere por inactividad real.
7. **0007** Contenido dirigido por datos: packs JSON + Zod, nombres por i18n y arte propio.
8. **0008** Hosting estático en GitHub Pages, `base` configurable y CSP por meta.
9. **0009** Paralelización por contratos congelados y paquetes de archivos disjuntos.

---

## 15. Decisiones abiertas

| Tema                         | Opciones                                           | Dueño                    |
| ---------------------------- | -------------------------------------------------- | ------------------------ |
| Sonido: síntesis vs. samples | Síntesis (recomendado) vs. grabaciones             | Técnico, M5              |
| Notificaciones push          | Incluir en 1.0 o 1.1                               | Producto, M6             |
| Tema visual                  | Paleta verde LCD vs. variantes desbloqueables      | Diseño, M7               |
| Dominio propio               | `*.github.io` vs. `CNAME` con dominio del proyecto | Producto, opcional en M8 |
