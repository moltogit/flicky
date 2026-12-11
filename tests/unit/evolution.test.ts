import { describe, expect, it } from 'vitest';
import { characterId } from '../../src/core/model/ids';
import { AgeMinutes, Discipline, Weight } from '../../src/core/model/values';
import {
  adultEntryMinutes,
  adultLifespanMinutes,
  isOldAge,
  meetsCriteria,
  nextStage,
  selectCharacter,
  stageBoundaryMinutes,
} from '../../src/core/rules/evolution';
import { testBalance } from '../fixtures/balance';
import { testCatalog } from '../fixtures/catalog';
import { makePet } from '../fixtures/pet';

const balance = testBalance();

describe('evolución por datos', () => {
  it('ordena las etapas', () => {
    expect(nextStage('egg')).toBe('baby');
    expect(nextStage('teen')).toBe('adult');
    expect(nextStage('adult')).toBeNull();
    expect(nextStage('dead')).toBeNull();
  });

  it('calcula los límites acumulados de etapa', () => {
    expect(stageBoundaryMinutes('egg', balance)).toBe(5);
    expect(stageBoundaryMinutes('baby', balance)).toBe(65);
    expect(stageBoundaryMinutes('child', balance)).toBe(1505);
    expect(stageBoundaryMinutes('teen', balance)).toBe(4385);
    expect(stageBoundaryMinutes('adult', balance)).toBeNull();
  });

  it('elige niño según los care mistakes', () => {
    const good = makePet({ characterId: characterId('pip'), careMistakes: 0 });
    const bad = makePet({ characterId: characterId('pip'), careMistakes: 3 });

    expect(selectCharacter(good, 'child', testCatalog)).toBe('bolo');
    expect(selectCharacter(bad, 'child', testCatalog)).toBe('pepa');
  });

  it('elige adolescente según disciplina', () => {
    const disciplined = makePet({
      characterId: characterId('bolo'),
      discipline: Discipline.of(60),
    });
    const wild = makePet({ characterId: characterId('pepa'), discipline: Discipline.of(10) });

    expect(selectCharacter(disciplined, 'teen', testCatalog)).toBe('tizo');
    expect(selectCharacter(wild, 'teen', testCatalog)).toBe('momi');
  });

  it('elige adulto por cuidado, disciplina y peso', () => {
    const base = makePet({ characterId: characterId('tizo') });

    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 0,
          discipline: Discipline.of(100),
          weight: Weight.of(10),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('nilo');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 0,
          discipline: Discipline.of(75),
          weight: Weight.of(10),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('lumi');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 0,
          discipline: Discipline.of(85),
          weight: Weight.of(10),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('lumi');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 2,
          discipline: Discipline.of(60),
          weight: Weight.of(20),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('tavo');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 4,
          discipline: Discipline.of(10),
          weight: Weight.of(30),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('rufo');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 6,
          discipline: Discipline.of(10),
          weight: Weight.of(30),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('grin');
    expect(
      selectCharacter(
        {
          ...base,
          careMistakes: 9,
          discipline: Discipline.of(10),
          weight: Weight.of(30),
        },
        'adult',
        testCatalog,
      ),
    ).toBe('chopo');
  });

  it('evalúa criterios individuales', () => {
    const pet = makePet({
      careMistakes: 2,
      discipline: Discipline.of(50),
      weight: Weight.of(20),
    });

    expect(meetsCriteria(pet, undefined)).toBe(true);
    expect(meetsCriteria(pet, { maxCareMistakes: 1 })).toBe(false);
    expect(meetsCriteria(pet, { minDiscipline: 50 })).toBe(true);
    expect(meetsCriteria(pet, { maxWeight: 19 })).toBe(false);
  });

  it('calcula la longevidad adulta según el cuidado', () => {
    const perfect = makePet({ careMistakes: 0 });
    const careless = makePet({ careMistakes: 10 });

    expect(adultLifespanMinutes(perfect, balance)).toBe(10 * 24 * 60);
    expect(adultLifespanMinutes(careless, balance)).toBe(5 * 24 * 60);
  });

  it('detecta la vejez en el minuto exacto', () => {
    const entry = adultEntryMinutes(balance);
    const lifespan = adultLifespanMinutes(makePet({ careMistakes: 0 }), balance);
    const almost = makePet({
      stage: 'adult',
      characterId: characterId('nilo'),
      ageMinutes: AgeMinutes.of(entry + lifespan - 1),
    });
    const old = makePet({
      stage: 'adult',
      characterId: characterId('nilo'),
      ageMinutes: AgeMinutes.of(entry + lifespan),
    });

    expect(isOldAge(almost, balance)).toBe(false);
    expect(isOldAge(old, balance)).toBe(true);
  });
});
