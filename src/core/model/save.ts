import type { EpochMs } from './epoch';
import type { CharacterId } from './ids';
import type { MinigameProgress } from './minigame';
import type { PartnerSnapshot } from './partner';
import type { LifeRecord, Pet } from './pet';
import type { Settings } from './settings';

export const SAVE_VERSION = 4;
export type SaveVersion = typeof SAVE_VERSION;

export interface SaveStats {
  readonly meals: number;
  readonly snacks: number;
  readonly games: number;
}

export interface Save {
  readonly version: SaveVersion;
  readonly pet: Pet;
  readonly lastTick: EpochMs;
  readonly createdAt: EpochMs;
  readonly packId: string;
  readonly packVersion: string;
  readonly stats: SaveStats;
  readonly settings: Settings;
  readonly unlocked: readonly CharacterId[];
  readonly achievements: readonly string[];
  readonly history: readonly LifeRecord[];
  readonly minigames: MinigameProgress;
  readonly partner: PartnerSnapshot | null;
  readonly lineage: readonly CharacterId[];
}

export interface CreateSaveInput {
  readonly pet: Pet;
  readonly now: EpochMs;
  readonly packId: string;
  readonly packVersion: string;
  readonly settings: Settings;
}

export const EMPTY_STATS: SaveStats = { meals: 0, snacks: 0, games: 0 };

export const createSave = (input: CreateSaveInput): Save => ({
  version: SAVE_VERSION,
  pet: input.pet,
  lastTick: input.now,
  createdAt: input.now,
  packId: input.packId,
  packVersion: input.packVersion,
  stats: EMPTY_STATS,
  settings: input.settings,
  unlocked: [],
  achievements: [],
  history: [],
  minigames: { day: 0, plays: { guess: 0, catch: 0 } },
  partner: null,
  lineage: [],
});
