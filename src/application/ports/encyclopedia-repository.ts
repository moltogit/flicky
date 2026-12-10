import type { CharacterId } from '../../core/model/ids';
import type { LifeRecord } from '../../core/model/pet';
import type { Result } from '../../core/result';
import type { StorageError } from './pet-repository';

export interface EncyclopediaSnapshot {
  readonly unlocked: readonly CharacterId[];
  readonly history: readonly LifeRecord[];
}

/** Progreso que sobrevive a la muerte de la mascota. */
export interface EncyclopediaRepository {
  load(): Promise<Result<EncyclopediaSnapshot, StorageError>>;
  save(snapshot: EncyclopediaSnapshot): Promise<Result<void, StorageError>>;
}
