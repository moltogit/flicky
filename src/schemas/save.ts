import './config';
import { z } from 'zod';

export const StageSchema = z.enum(['egg', 'baby', 'child', 'teen', 'adult', 'dead']);

export const ActivitySchema = z.enum([
  'idle',
  'eating',
  'playing',
  'refusing',
  'sleeping',
  'sick',
  'evolving',
  'dead',
]);

export const DeathCauseSchema = z.enum(['old-age', 'neglect', 'sickness']);

export const LocaleSchema = z.enum(['es', 'en']);

export const PetTimersDtoSchema = z.object({
  hungerCarryMinutes: z.number().nonnegative(),
  happinessCarryMinutes: z.number().nonnegative(),
  minutesUntilPoop: z.number().nonnegative(),
  sickMinutes: z.number().int().nonnegative(),
  neglectMinutes: z.number().int().nonnegative(),
  lastScoldedCycle: z.number().int().nonnegative().nullable(),
});

export const PetDtoSchema = z.object({
  id: z.string().min(1),
  generation: z.number().int().positive(),
  characterId: z.string().min(1),
  stage: StageSchema,
  activity: ActivitySchema,
  bornAt: z.number().int().nonnegative(),
  ageMinutes: z.number().int().nonnegative(),
  hunger: z.number().int().min(0).max(4),
  happiness: z.number().int().min(0).max(4),
  discipline: z.number().int().min(0).max(100),
  weight: z.number().int().min(1).max(99),
  sick: z.boolean(),
  poop: z.union([z.literal(0), z.literal(1), z.literal(2), z.literal(3)]),
  careMistakes: z.number().int().nonnegative(),
  attentionSince: z.number().int().nonnegative().nullable(),
  fakeCallUntil: z.number().int().nonnegative().nullable(),
  lightsOff: z.boolean(),
  deathCause: DeathCauseSchema.nullable(),
  timers: PetTimersDtoSchema,
});

export const LifeRecordDtoSchema = z.object({
  characterId: z.string().min(1),
  generation: z.number().int().positive(),
  ageMinutes: z.number().int().nonnegative(),
  cause: DeathCauseSchema,
  careScore: z.number().min(0).max(100),
  endedAt: z.number().int().nonnegative(),
});

export const SettingsDtoSchema = z.object({
  sound: z.boolean(),
  language: LocaleSchema,
  reduceMotion: z.boolean(),
});

export const SaveStatsDtoSchema = z.object({
  meals: z.number().int().nonnegative(),
  snacks: z.number().int().nonnegative(),
  games: z.number().int().nonnegative(),
});

export const MinigameProgressDtoSchema = z.object({
  day: z.number().int().nonnegative(),
  plays: z.object({
    guess: z.number().int().nonnegative(),
    catch: z.number().int().nonnegative(),
  }),
});

export const PartnerSnapshotDtoSchema = z.object({
  characterId: z.string().min(1),
  generation: z.number().int().positive(),
  careScore: z.number().min(0).max(100),
  metAt: z.number().int().nonnegative(),
});

export const SaveDtoSchema = z.object({
  version: z.literal(4),
  pet: PetDtoSchema,
  lastTick: z.number().int().nonnegative(),
  createdAt: z.number().int().nonnegative(),
  packId: z.string().min(1),
  packVersion: z.string().min(1),
  stats: SaveStatsDtoSchema,
  settings: SettingsDtoSchema,
  unlocked: z.array(z.string().min(1)),
  achievements: z.array(z.string().min(1)),
  history: z.array(LifeRecordDtoSchema),
  minigames: MinigameProgressDtoSchema,
  partner: PartnerSnapshotDtoSchema.nullable(),
  lineage: z.array(z.string().min(1)),
});

export type PetDto = z.infer<typeof PetDtoSchema>;
export type LifeRecordDto = z.infer<typeof LifeRecordDtoSchema>;
export type SaveDto = z.infer<typeof SaveDtoSchema>;
