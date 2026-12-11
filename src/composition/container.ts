import { NoopAudio } from '../adapters/audio/noop-audio';
import { WebAudioSynth } from '../adapters/audio/web-audio-synth';
import { BrowserClock } from '../adapters/clock/browser-clock';
import { NavigatorHaptics } from '../adapters/haptics/navigator-haptics';
import { defaultCatalogs, defaultPack } from '../adapters/content/default-pack';
import { toCharacterCatalog, toFoods } from '../adapters/content/pack-catalog';
import { CatalogTranslator } from '../adapters/i18n/catalog-translator';
import { MemoryEventLog } from '../adapters/logging/memory-log';
import { LocalStoragePetRepository } from '../adapters/persistence/local-storage-repo';
import { MemoryPetRepository } from '../adapters/persistence/memory-repo';
import { WebLocksAdapter } from '../adapters/lock/web-locks';
import { WebNotifier } from '../adapters/notifications/web-notifier';
import { CryptoRandom } from '../adapters/random/crypto-random';
import type { AudioPort } from '../application/ports/audio';
import type { Haptics } from '../application/ports/haptics';
import type { Notifier } from '../application/ports/notifier';
import type { SingleWriterLock } from '../application/ports/single-writer-lock';
import type { PetRepository } from '../application/ports/pet-repository';
import type { Translator } from '../application/ports/translator';
import { startNewGame, type PackMeta } from '../application/use-cases/new-game';
import type { GameDeps } from '../application/game-context';
import type { Food } from '../core/model/food';
import type { Save } from '../core/model/save';
import type { Locale } from '../core/model/settings';
import type { DomainError } from '../core/result';
import type { Result } from '../core/result';
import type { PackDto } from '../schemas/pack';

export interface Container {
  readonly deps: GameDeps;
  readonly pack: PackDto;
  readonly foods: readonly Food[];
  readonly translator: Translator;
  readonly audio: AudioPort;
  readonly haptics: Haptics;
  readonly lock: SingleWriterLock;
  readonly notifier: Notifier;
  readonly newGame: () => Promise<Result<Save, DomainError>>;
}

const detectLocale = (): Locale => {
  try {
    const stored = localStorage.getItem('flicky:locale');
    if (stored === 'es' || stored === 'en') {
      return stored;
    }
  } catch {
    // almacenamiento bloqueado: se usa el idioma del navegador
  }

  const language = typeof navigator === 'undefined' ? 'es' : navigator.language.toLowerCase();
  return language.startsWith('en') ? 'en' : 'es';
};

const createRepository = (): PetRepository => {
  try {
    if (typeof localStorage !== 'undefined') {
      return new LocalStoragePetRepository(localStorage);
    }
  } catch {
    // Almacenamiento bloqueado (modo privado): se juega en memoria.
  }
  return new MemoryPetRepository();
};

/** Composition root: único lugar que conoce implementaciones concretas. */
export const createContainer = (): Container => {
  const pack = defaultPack;
  const deps: GameDeps = {
    clock: new BrowserClock(),
    random: new CryptoRandom(),
    repository: createRepository(),
    log: new MemoryEventLog(),
    balance: pack.balance,
    catalog: toCharacterCatalog(pack),
    minigames: pack.minigames,
  };
  const meta: PackMeta = { id: pack.id, version: pack.version };
  const audio: AudioPort =
    typeof window !== 'undefined' && typeof window.AudioContext !== 'undefined'
      ? new WebAudioSynth()
      : new NoopAudio();

  return {
    deps,
    pack,
    foods: toFoods(pack),
    translator: new CatalogTranslator(defaultCatalogs, detectLocale()),
    audio,
    haptics: new NavigatorHaptics(),
    lock: new WebLocksAdapter(),
    notifier: new WebNotifier(),
    newGame: startNewGame(deps, meta),
  };
};
