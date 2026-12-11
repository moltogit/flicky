import type { EpochMs } from './epoch';
import type { CharacterId } from './ids';

/** Instantánea de una mascota adulta con la que se forma pareja. */
export interface PartnerSnapshot {
  readonly characterId: CharacterId;
  readonly generation: number;
  readonly careScore: number;
  readonly metAt: EpochMs;
}
