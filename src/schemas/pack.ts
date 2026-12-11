import './config';
import { z } from 'zod';

const HexColorSchema = z.string().regex(/^#[0-9a-f]{6}$/i, 'color hexadecimal de 6 dígitos');

export const PaletteSchema = z.object({
  background: HexColorSchema,
  ink: HexColorSchema,
  mid: HexColorSchema,
  light: HexColorSchema,
});

export const BalanceSchema = z.object({
  eggHatchMinutes: z.number().positive(),
  babyMinutes: z.number().positive(),
  childMinutes: z.number().positive(),
  teenMinutes: z.number().positive(),
  adultMinDays: z.number().positive(),
  adultMaxDays: z.number().positive(),

  initialHunger: z.number().int().min(0).max(4),
  initialHappiness: z.number().int().min(0).max(4),
  initialWeight: z.number().int().min(1).max(99),

  hungerDecayMinutes: z.number().positive(),
  happinessDecayMinutes: z.number().positive(),
  sleepStartHour: z.number().int().min(0).max(23),
  sleepEndHour: z.number().int().min(0).max(23),
  sleepDecayMultiplier: z.number().min(0).max(1),

  poopIntervalMinutesMin: z.number().positive(),
  poopIntervalMinutesMax: z.number().positive(),

  sicknessBasePerHour: z.number().min(0).max(1),
  sicknessPerPoopPerHour: z.number().min(0).max(1),
  sicknessHungerPerHour: z.number().min(0).max(1),
  sicknessMaxPerHour: z.number().min(0).max(1),

  attentionIntervalMinutes: z.number().positive(),
  careMistakeAfterMinutes: z.number().positive(),
  disciplineScoldGain: z.number().int().min(0).max(100),
  maxDiscipline: z.number().int().min(0).max(100),
  fakeCallEveryMinutes: z.number().positive(),
  fakeCallWindowMinutes: z.number().positive(),

  neglectDeathHours: z.number().positive(),
  sicknessDeathHours: z.number().positive(),

  weightPerMeal: z.number().int(),
  weightPerSnack: z.number().int(),
  weightPerGame: z.number().int(),
  overweightThreshold: z.number().int().min(1).max(99),

  absenceCapHours: z.number().positive(),
  absenceMaxCareMistakes: z.number().int().nonnegative(),
});

export const FoodSchema = z.object({
  id: z.string().min(1),
  nameKey: z.string().min(1),
  kind: z.enum(['meal', 'snack']),
  hunger: z.number().int().min(0).max(4),
  happiness: z.number().int().min(0).max(4),
  weight: z.number().int(),
});

export const AnimationSchema = z.object({
  frames: z.number().int().positive(),
  ms: z.number().int().positive(),
});

export const EvolutionCriteriaSchema = z.object({
  priority: z.number().int().nonnegative().optional(),
  maxCareMistakes: z.number().int().nonnegative().optional(),
  minDiscipline: z.number().int().min(0).max(100).optional(),
  maxWeight: z.number().int().min(1).max(99).optional(),
});

export const CharacterSchema = z.object({
  id: z.string().min(1),
  stage: z.enum(['egg', 'baby', 'child', 'teen', 'adult']),
  nameKey: z.string().min(1),
  sprite: z.string().min(1),
  animations: z.record(z.string(), AnimationSchema),
  evolution: z.object({
    from: z.array(z.string().min(1)),
    rule: z.string().min(1),
    criteria: EvolutionCriteriaSchema.optional(),
  }),
  weightBand: z.object({
    min: z.number().int().min(1).max(99),
    max: z.number().int().min(1).max(99),
  }),
});

export const FlagsSchema = z.object({
  minigames: z.boolean(),
  notifications: z.boolean(),
  debugPanel: z.boolean(),
});

export const MinigameSchema = z.object({
  id: z.enum(['guess', 'catch']),
  nameKey: z.string().min(1),
  rounds: z.number().int().min(1).max(20),
  happinessPerWin: z.number().int().min(0).max(4),
  weightPerWin: z.number().int().min(-10).max(10),
  dailyCap: z.number().int().min(1).max(50),
});

export const PackSchema = z.object({
  id: z.string().regex(/^[a-z0-9][a-z0-9-]{0,63}$/),
  version: z.string().regex(/^\d+\.\d+\.\d+$/),
  nameKey: z.string().min(1),
  characters: z.array(CharacterSchema).min(1),
  foods: z.array(FoodSchema).min(1),
  balance: BalanceSchema,
  palette: PaletteSchema,
  audio: z.record(z.string(), z.string().min(1)),
  flags: FlagsSchema,
  minigames: z.array(MinigameSchema).min(1),
});

export type PaletteDto = z.infer<typeof PaletteSchema>;
export type BalanceDto = z.infer<typeof BalanceSchema>;
export type FoodDto = z.infer<typeof FoodSchema>;
export type CharacterDto = z.infer<typeof CharacterSchema>;
export type FlagsDto = z.infer<typeof FlagsSchema>;
export type MinigameDto = z.infer<typeof MinigameSchema>;
export type PackDto = z.infer<typeof PackSchema>;
