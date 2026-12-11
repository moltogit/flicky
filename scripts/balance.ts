import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { PackSchema } from '../src/schemas/pack';
import { toCharacterCatalog } from '../src/adapters/content/pack-catalog';
import { SeededRandom } from '../src/adapters/random/seeded-random';
import { advanceTime } from '../src/core/rules/tick';
import { epochMs } from '../src/core/model/epoch';
import { characterId, petId } from '../src/core/model/ids';
import { createPet } from '../src/core/model/pet';
import { Happiness, Hunger, Weight } from '../src/core/model/values';
import type { Balance } from '../src/core/model/balance';
import type { CharacterCatalog } from '../src/core/model/character';
import { POLICIES, applyPolicy, type PolicyName } from './lib/policy';

interface LifeSummary {
  readonly stage: string;
  readonly character: string;
  readonly ageDays: number;
  readonly cause: string | null;
  readonly careMistakes: number;
}

const argValue = (name: string, fallback: string): string => {
  const prefix = `--${name}=`;
  const inline = process.argv.find((argument) => argument.startsWith(prefix));
  if (inline !== undefined) {
    return inline.slice(prefix.length);
  }
  const index = process.argv.indexOf(`--${name}`);
  const value = index >= 0 ? process.argv[index + 1] : undefined;
  return value ?? fallback;
};

const packPath = join(
  dirname(fileURLToPath(import.meta.url)),
  '..',
  'content',
  'packs',
  'default',
  'pack.json',
);

const pack = PackSchema.parse(JSON.parse(readFileSync(packPath, 'utf8')));
const balance: Balance = pack.balance;
const catalog: CharacterCatalog = toCharacterCatalog(pack);
const egg = pack.characters.find((character) => character.stage === 'egg');
if (egg === undefined) {
  throw new Error('El pack no define ningún huevo');
}

const start = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());

const simulate = (policyName: PolicyName, seed: number, days: number): LifeSummary => {
  const random = new SeededRandom(seed);
  let pet = createPet({
    id: petId(`pet-${seed}`),
    generation: 1,
    characterId: characterId(egg.id),
    bornAt: start,
    hunger: Hunger.of(balance.initialHunger),
    happiness: Happiness.of(balance.initialHappiness),
    weight: Weight.of(balance.initialWeight),
    poopAfterMinutes: balance.poopIntervalMinutesMin,
  });

  let cause: string | null = null;
  const totalMinutes = days * 24 * 60;

  for (let minute = 0; minute < totalMinutes && pet.stage !== 'dead'; minute += 1) {
    const now = epochMs(start + minute * 60_000);
    const result = advanceTime(pet, 60_000, { balance, catalog, random, now });
    pet = result.pet;

    for (const event of result.events) {
      if (event.type === 'died') {
        cause = String(event.payload?.['cause'] ?? 'unknown');
      }
    }

    pet = applyPolicy(pet, minute, start, balance, POLICIES[policyName]);
  }

  return {
    stage: pet.stage,
    character: pet.characterId,
    ageDays: Number((pet.ageMinutes / (24 * 60)).toFixed(2)),
    cause: cause ?? pet.deathCause ?? null,
    careMistakes: pet.careMistakes,
  };
};

const count = (values: readonly string[]): string => {
  const counts = new Map<string, number>();
  for (const value of values) {
    counts.set(value, (counts.get(value) ?? 0) + 1);
  }
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([value, total]) => `${value} ${total}`)
    .join(', ');
};

const lives = Math.max(1, Number(argValue('lives', '1000')));
const days = Math.max(1, Number(argValue('days', '10')));
const seedBase = Number(argValue('seed', '42'));

for (const policyName of ['good', 'average', 'bad'] as const) {
  const summaries = Array.from({ length: lives }, (_, index) =>
    simulate(policyName, seedBase + index, days),
  );

  const adults = summaries.filter((summary) => summary.stage === 'adult').length;
  const dead = summaries.filter((summary) => summary.stage === 'dead').length;
  const averageAge =
    summaries.reduce((total, summary) => total + summary.ageDays, 0) / summaries.length;
  const averageMistakes =
    summaries.reduce((total, summary) => total + summary.careMistakes, 0) / summaries.length;

  console.log(`\nPolítica ${policyName} · ${lives} vidas · ${days} días`);
  console.log(`  adultos vivos: ${adults} (${((adults / lives) * 100).toFixed(1)}%)`);
  console.log(`  muertes: ${dead}`);
  console.log(`  causas: ${count(summaries.map((summary) => summary.cause ?? 'alive'))}`);
  console.log(`  personajes: ${count(summaries.map((summary) => summary.character))}`);
  console.log(
    `  edad media: ${averageAge.toFixed(2)} d · fallos medios: ${averageMistakes.toFixed(2)}`,
  );
}
