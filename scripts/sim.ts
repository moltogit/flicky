import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { epochMs } from '../src/core/model/epoch';
import { characterId, petId } from '../src/core/model/ids';
import type { Balance } from '../src/core/model/balance';
import type { CharacterCatalog } from '../src/core/model/character';
import { createPet } from '../src/core/model/pet';
import { Happiness, Hunger, Weight } from '../src/core/model/values';
import { advanceTime } from '../src/core/rules/tick';
import { SeededRandom } from '../src/adapters/random/seeded-random';
import { PackSchema } from '../src/schemas/pack';
import { toCharacterCatalog } from '../src/adapters/content/pack-catalog';
import { POLICIES, applyPolicy, type PolicyName } from './lib/policy';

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

  pet = applyPolicy(pet, minute, start, balance, policy);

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
