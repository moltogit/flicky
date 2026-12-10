import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { epochMs } from '../src/core/model/epoch';
import { characterId, petId } from '../src/core/model/ids';
import type { Balance } from '../src/core/model/balance';
import type { CharacterCatalog } from '../src/core/model/character';
import { createPet, type Pet } from '../src/core/model/pet';
import { Discipline, Happiness, Hunger, Weight, poopCount } from '../src/core/model/values';
import { advanceTime } from '../src/core/rules/tick';
import { needsAttention } from '../src/core/rules/needs-attention';
import { SeededRandom } from '../src/adapters/random/seeded-random';
import { PackSchema } from '../src/schemas/pack';
import { toCharacterCatalog } from '../src/adapters/content/pack-catalog';

type PolicyName = 'good' | 'average' | 'bad';

interface Policy {
  readonly interval: number;
  readonly feedAt: number;
  readonly playAt: number;
  readonly clean: boolean;
  readonly cure: boolean;
  readonly scoldFake: boolean;
}

const POLICIES: Record<PolicyName, Policy> = {
  good: { interval: 10, feedAt: 4, playAt: 4, clean: true, cure: true, scoldFake: true },
  average: { interval: 30, feedAt: 2, playAt: 1, clean: true, cure: true, scoldFake: false },
  bad: { interval: 120, feedAt: 0, playAt: 0, clean: false, cure: false, scoldFake: false },
};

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
const eggId = characterId(egg.id);

const days = Math.max(1, Number(argValue('days', '6')));
const seed = Number(argValue('seed', '42'));
const policyName = argValue('policy', 'good') as PolicyName;
const policy = POLICIES[policyName] ?? POLICIES.good;

const start = epochMs(new Date(2026, 0, 1, 12, 0, 0).getTime());
const random = new SeededRandom(seed);

let pet = createPet({
  id: petId('pet-1'),
  generation: 1,
  characterId: eggId,
  bornAt: start,
  hunger: Hunger.of(balance.initialHunger),
  happiness: Happiness.of(balance.initialHappiness),
  weight: Weight.of(balance.initialWeight),
  poopAfterMinutes: balance.poopIntervalMinutesMin,
});

const eventCounts = new Map<string, number>();
const totalMinutes = days * 24 * 60;

const care = (current: Pet, minute: number): Pet => {
  if (current.stage === 'egg' || current.stage === 'dead') {
    return current;
  }

  const hour = new Date(start + minute * 60_000).getHours();
  const lightsOff = hour >= balance.sleepStartHour || hour < balance.sleepEndHour;
  let next: Pet = current;

  if (next.lightsOff !== lightsOff) {
    next = { ...next, lightsOff };
  }

  if (minute % policy.interval !== 0) {
    return next;
  }

  if (next.sick && policy.cure) {
    next = { ...next, sick: false, timers: { ...next.timers, sickMinutes: 0 } };
  }
  if (next.hunger <= policy.feedAt) {
    next = {
      ...next,
      hunger: Hunger.clamp(next.hunger + 1),
      timers: { ...next.timers, hungerCarryMinutes: 0 },
    };
  }
  if (next.happiness <= policy.playAt) {
    next = {
      ...next,
      happiness: Happiness.clamp(next.happiness + 1),
      weight: Weight.clamp(next.weight + balance.weightPerGame),
    };
  }
  if (next.poop > 0 && policy.clean) {
    next = { ...next, poop: poopCount(next.poop - 1) };
  }
  if (policy.scoldFake && next.attentionSince !== null && !needsAttention(next)) {
    const cycle = Math.floor(next.ageMinutes / balance.fakeCallEveryMinutes);
    if (next.timers.lastScoldedCycle !== cycle) {
      next = {
        ...next,
        discipline: Discipline.clamp(next.discipline + balance.disciplineScoldGain),
        timers: { ...next.timers, lastScoldedCycle: cycle },
      };
    }
  }

  return next;
};

console.log(`Flicky · simulación de ${days} días · política ${policyName} · seed ${seed}`);
console.log('día  etapa      personaje  hambre  felicidad  disc  peso  fallos  enfermo  caca');
console.log('---  ---------  ---------  ------  ---------  ----  ----  ------  -------  ----');

let lastDay = 0;
for (let minute = 0; minute < totalMinutes && pet.stage !== 'dead'; minute += 1) {
  const now = epochMs(start + minute * 60_000);
  const result = advanceTime(pet, 60_000, { balance, catalog, random, now });
  pet = result.pet;

  for (const event of result.events) {
    eventCounts.set(event.type, (eventCounts.get(event.type) ?? 0) + 1);
  }

  pet = care(pet, minute);

  const day = Math.floor(pet.ageMinutes / (24 * 60));
  if (day !== lastDay) {
    lastDay = day;
    console.log(
      [
        String(day).padStart(3),
        pet.stage.padEnd(9),
        pet.characterId.padEnd(10),
        String(pet.hunger).padStart(6),
        String(pet.happiness).padStart(10),
        String(pet.discipline).padStart(5),
        String(pet.weight).padStart(5),
        String(pet.careMistakes).padStart(7),
        String(pet.sick ? 'sí' : 'no').padStart(8),
        String(pet.poop).padStart(5),
      ].join('  '),
    );
  }
}

const ageDays = (pet.ageMinutes / (24 * 60)).toFixed(2);
console.log('\nResultado:');
console.log(
  JSON.stringify(
    {
      stage: pet.stage,
      character: pet.characterId,
      ageDays,
      generation: pet.generation,
      hunger: pet.hunger,
      happiness: pet.happiness,
      discipline: pet.discipline,
      weight: pet.weight,
      careMistakes: pet.careMistakes,
      deathCause: pet.deathCause,
      events: Object.fromEntries([...eventCounts.entries()].sort()),
    },
    null,
    2,
  ),
);

if (pet.stage !== 'adult' && pet.stage !== 'dead') {
  console.warn(
    `\nAviso: la simulación terminó en ${pet.stage} (edad ${ageDays} días). Prueba con más días.`,
  );
}
