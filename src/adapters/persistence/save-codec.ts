import { fail } from '../../core/errors';
import { characterId, petId } from '../../core/model/ids';
import { epochMs } from '../../core/model/epoch';
import type { LifeRecord, Pet } from '../../core/model/pet';
import type { PartnerSnapshot } from '../../core/model/partner';
import { SAVE_VERSION, type Save } from '../../core/model/save';
import { AgeMinutes, Discipline, Happiness, Hunger, Weight } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { formatZodError } from '../../schemas/format-error';
import { SaveDtoSchema, type LifeRecordDto, type PetDto, type SaveDto } from '../../schemas/save';

const toPet = (dto: PetDto): Pet => ({
  id: petId(dto.id),
  generation: dto.generation,
  characterId: characterId(dto.characterId),
  stage: dto.stage,
  activity: dto.activity,
  bornAt: epochMs(dto.bornAt),
  ageMinutes: AgeMinutes.of(dto.ageMinutes),
  hunger: Hunger.of(dto.hunger),
  happiness: Happiness.of(dto.happiness),
  discipline: Discipline.of(dto.discipline),
  weight: Weight.of(dto.weight),
  sick: dto.sick,
  poop: dto.poop,
  careMistakes: dto.careMistakes,
  attentionSince: dto.attentionSince === null ? null : epochMs(dto.attentionSince),
  fakeCallUntil: dto.fakeCallUntil === null ? null : epochMs(dto.fakeCallUntil),
  lightsOff: dto.lightsOff,
  deathCause: dto.deathCause,
  timers: dto.timers,
});

const toLifeRecord = (dto: LifeRecordDto): LifeRecord => ({
  characterId: characterId(dto.characterId),
  generation: dto.generation,
  ageMinutes: AgeMinutes.of(dto.ageMinutes),
  cause: dto.cause,
  careScore: dto.careScore,
  endedAt: epochMs(dto.endedAt),
});

const toPartner = (dto: {
  characterId: string;
  generation: number;
  careScore: number;
  metAt: number;
}): PartnerSnapshot => ({
  characterId: characterId(dto.characterId),
  generation: dto.generation,
  careScore: dto.careScore,
  metAt: epochMs(dto.metAt),
});

/** Valida el formato de disco y lo convierte al modelo de dominio. */
export const decodeSave = (input: unknown): Result<Save, DomainError> => {
  const parsed = SaveDtoSchema.safeParse(input);
  if (!parsed.success) {
    return err(fail('INVALID_SAVE', formatZodError(parsed.error)));
  }

  try {
    const dto = parsed.data;
    return ok({
      version: SAVE_VERSION,
      pet: toPet(dto.pet),
      lastTick: epochMs(dto.lastTick),
      createdAt: epochMs(dto.createdAt),
      packId: dto.packId,
      packVersion: dto.packVersion,
      stats: dto.stats,
      settings: dto.settings,
      unlocked: dto.unlocked.map(characterId),
      achievements: dto.achievements,
      history: dto.history.map(toLifeRecord),
      minigames: dto.minigames,
      partner: dto.partner === null ? null : toPartner(dto.partner),
      lineage: dto.lineage.map(characterId),
    });
  } catch (error) {
    return err(fail('INVALID_SAVE', error instanceof Error ? error.message : 'Partida inválida'));
  }
};

/** Convierte el modelo de dominio al formato de disco. */
export const encodeSave = (save: Save): SaveDto => ({
  version: save.version,
  pet: save.pet,
  lastTick: save.lastTick,
  createdAt: save.createdAt,
  packId: save.packId,
  packVersion: save.packVersion,
  stats: save.stats,
  settings: save.settings,
  unlocked: [...save.unlocked],
  achievements: [...save.achievements],
  history: save.history.map((record) => ({
    characterId: record.characterId,
    generation: record.generation,
    ageMinutes: record.ageMinutes,
    cause: record.cause,
    careScore: record.careScore,
    endedAt: record.endedAt,
  })),
  minigames: save.minigames,
  partner: save.partner,
  lineage: [...save.lineage],
});
