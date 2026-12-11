import type { Balance } from '../core/model/balance';
import type { CharacterCatalog } from '../core/model/character';
import type { MinigameConfig } from '../core/model/minigame';
import type { Clock } from './ports/clock';
import type { EventLog } from './ports/event-log';
import type { PetRepository } from './ports/pet-repository';
import type { Random } from './ports/random';

/** Dependencias que recibe todo caso de uso del juego. */
export interface GameDeps {
  readonly clock: Clock;
  readonly random: Random;
  readonly repository: PetRepository;
  readonly log: EventLog;
  readonly balance: Balance;
  readonly catalog: CharacterCatalog;
  readonly minigames: readonly MinigameConfig[];
}
