import type { CharacterId } from './ids';
import type { Stage } from './pet';

export type EvolvableStage = Exclude<Stage, 'dead'>;

export interface EvolutionCriteria {
  /** Menor prioridad se evalúa antes. */
  readonly priority?: number | undefined;
  readonly maxCareMistakes?: number | undefined;
  readonly minDiscipline?: number | undefined;
  readonly maxWeight?: number | undefined;
}

export interface CharacterRule {
  readonly id: CharacterId;
  readonly stage: EvolvableStage;
  readonly evolution: {
    readonly from: readonly string[];
    readonly criteria?: EvolutionCriteria;
  };
}

export type CharacterCatalog = readonly CharacterRule[];
