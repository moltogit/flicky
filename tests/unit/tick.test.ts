import { describe, expect, it } from 'vitest';
import { epochMs, type EpochMs } from '../../src/core/model/epoch';
import { characterId } from '../../src/core/model/ids';
import { AgeMinutes, Discipline, Happiness, Hunger, Weight } from '../../src/core/model/values';
import { adultEntryMinutes, adultLifespanMinutes } from '../../src/core/rules/evolution';
import { advanceTime } from '../../src/core/rules/tick';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { makePet } from '../fixtures/pet';
import { fixedRandom, seededRandom } from '../fixtures/random';

const balance = testBalance();

const at = (hour: number, minute = 0): EpochMs =>
  epochMs(new Date(2026, 0, 1, hour, minute, 0).getTime());

const run = (
  pet: ReturnType<typeof makePet>,
  minutes: number,
  options: {
    start?: EpochMs;
    random?: ReturnType<typeof seededRandom>;
    balance?: typeof balance;
  } = {},
) =>
  advanceTime(pet, minutes * 60_000, {
    balance: options.balance ?? balance,
    catalog: testCatalog,
    random: options.random ?? seededRandom(42),
    now: options.start ?? at(12),
  });

const eventTypes = (result: ReturnType<typeof run>): string[] =>
  result.events.map((event) => event.type);

describe('avance del tiempo', () => {
  it('no avanza con delta cero o negativo', () => {
    const pet = makePet();

    expect(
      advanceTime(pet, 0, { balance, catalog: testCatalog, random: seededRandom(1), now: at(12) })
        .pet,
    ).toBe(pet);
    expect(
      advanceTime(pet, -5_000, {
        balance,
        catalog: testCatalog,
        random: seededRandom(1),
        now: at(12),
      }).pet,
    ).toBe(pet);
  });

  it('descuenta hambre cada 40 minutos y felicidad cada 25', () => {
    const pet = makePet({ hunger: Hunger.of(4), happiness: Happiness.of(4) });

    const result = run(pet, 40);

    expect(result.pet.hunger).toBe(3);
    expect(result.pet.happiness).toBe(3);
  });

  it('la luz controla el sueño y el despertar', () => {
    const sleepy = makePet({ activity: 'idle', lightsOff: true });

    const night = run(sleepy, 1, { start: at(22) });
    expect(night.pet.activity).toBe('sleeping');
    expect(eventTypes(night)).toContain('slept');

    const awake = run({ ...night.pet, lightsOff: false }, 1, { start: at(22) });
    expect(awake.pet.activity).toBe('idle');
    expect(eventTypes(awake)).toContain('woke');
  });

  it('la luz también permite dormir de día y estar despierta de noche', () => {
    const nap = run(makePet({ activity: 'idle', lightsOff: true }), 1, { start: at(12) });
    expect(nap.pet.activity).toBe('sleeping');

    const awake = run(makePet({ activity: 'idle', lightsOff: false }), 1, { start: at(22) });
    expect(awake.pet.activity).toBe('idle');
  });

  it('la luz encendida de noche acelera la pérdida de felicidad', () => {
    const day = run(makePet({ happiness: Happiness.of(4), lightsOff: false }), 20, {
      start: at(12),
    });
    const night = run(makePet({ happiness: Happiness.of(4), lightsOff: false }), 20, {
      start: at(22),
    });

    expect(day.pet.happiness).toBe(4);
    expect(night.pet.happiness).toBe(3);
  });

  it('produce caca al agotarse el temporizador', () => {
    const pet = makePet({ poop: 0 });
    const result = run({ ...pet, timers: { ...pet.timers, minutesUntilPoop: 1 } }, 1, {
      start: at(12),
      random: fixedRandom(0),
    });

    expect(result.pet.poop).toBe(1);
    expect(eventTypes(result)).toContain('pooped');
    expect(result.pet.timers.minutesUntilPoop).toBe(balance.poopIntervalMinutesMin);
  });

  it('enferma con la tirada de probabilidad', () => {
    const highRisk = testBalance({
      sicknessBasePerHour: 1,
      sicknessMaxPerHour: 1,
      sicknessPerPoopPerHour: 0,
      sicknessHungerPerHour: 0,
    });

    const result = run(makePet(), 1, { start: at(12), random: fixedRandom(0), balance: highRisk });

    expect(result.pet.sick).toBe(true);
    expect(eventTypes(result)).toContain('got-sick');
  });

  it('registra atención y un care mistake tras 15 minutos', () => {
    const pet = makePet({ hunger: Hunger.of(0) });

    const attention = run(pet, 1);
    expect(eventTypes(attention)).toContain('attention');
    expect(attention.pet.attentionSince).not.toBeNull();

    const neglected = run(attention.pet, 16);
    expect(neglected.pet.careMistakes).toBe(1);
    expect(eventTypes(neglected)).toContain('care-mistake');
  });

  it('muere por abandono a las horas configuradas', () => {
    const harsh = testBalance({ neglectDeathHours: 0.25 });
    const pet = makePet({ hunger: Hunger.of(0), happiness: Happiness.of(0) });

    const result = run(pet, 15, { balance: harsh });

    expect(result.pet.stage).toBe('dead');
    expect(result.pet.activity).toBe('dead');
    expect(eventTypes(result)).toContain('died');
  });

  it('muere por enfermedad sin curar', () => {
    const harsh = testBalance({ sicknessDeathHours: 0.25 });
    const pet = makePet({ sick: true });

    const result = run(pet, 15, { balance: harsh });

    expect(result.pet.stage).toBe('dead');
  });

  it('la ausencia no mata y acota los care mistakes', () => {
    const pet = makePet({ hunger: Hunger.of(0), happiness: Happiness.of(0) });
    const shortAbsence = testBalance({ absenceCapHours: 1, absenceMaxCareMistakes: 3 });

    const result = run(pet, 120, { balance: shortAbsence });

    expect(result.pet.stage).not.toBe('dead');
    expect(result.pet.careMistakes).toBeLessThanOrEqual(3);
    expect(eventTypes(result)).not.toContain('died');
    expect(result.pet.ageMinutes).toBe(pet.ageMinutes + 60);
  });

  it('eclosiona el huevo al cumplir los minutos', () => {
    const egg = makePet({
      stage: 'egg',
      characterId: characterId('egg-01'),
      ageMinutes: AgeMinutes.of(4),
    });

    const result = run(egg, 1);

    expect(result.pet.stage).toBe('baby');
    expect(result.pet.characterId).toBe('pip');
    expect(eventTypes(result)).toContain('evolved');
  });

  it('muere de viejo en el minuto exacto', () => {
    const entry = adultEntryMinutes(balance);
    const lifespan = adultLifespanMinutes(makePet({ careMistakes: 0 }), balance);
    const old = makePet({
      stage: 'adult',
      characterId: characterId('nilo'),
      ageMinutes: AgeMinutes.of(entry + lifespan - 1),
      discipline: Discipline.of(100),
      weight: Weight.of(10),
    });

    const result = run(old, 1);

    expect(result.pet.stage).toBe('dead');
    const died = result.events.find((event) => event.type === 'died');
    expect(died?.payload?.['cause']).toBe('old-age');
  });
});
