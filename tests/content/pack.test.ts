import { describe, expect, it } from 'vitest';
import en from '../../content/packs/default/i18n/en.json';
import es from '../../content/packs/default/i18n/es.json';
import pack from '../../content/packs/default/pack.json';
import { validatePack } from '../../scripts/validate-content';

const locales = { en, es };

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

const reachableFromEgg = (): Set<string> => {
  const reachable = new Set<string>(['egg-01']);
  let changed = true;

  while (changed) {
    changed = false;
    for (const character of pack.characters) {
      if (reachable.has(character.id)) {
        continue;
      }
      if (character.evolution.from.some((from) => reachable.has(from))) {
        reachable.add(character.id);
        changed = true;
      }
    }
  }

  return reachable;
};

describe('pack de contenido por defecto', () => {
  it('valida sin errores', () => {
    expect(validatePack(pack, locales)).toEqual([]);
  });

  it('tiene 12 personajes, 6 adultos y 4 comidas', () => {
    expect(pack.characters).toHaveLength(12);
    expect(pack.characters.filter((character) => character.stage === 'adult')).toHaveLength(6);
    expect(pack.foods).toHaveLength(4);
  });

  it('alcanza todos los adultos desde egg-01', () => {
    const reachable = reachableFromEgg();
    const adults = pack.characters.filter((character) => character.stage === 'adult');

    expect(adults.length).toBeGreaterThan(0);
    for (const adult of adults) {
      expect(reachable.has(adult.id)).toBe(true);
    }
  });

  it('rechaza un pack con un personaje sin nameKey', () => {
    const corrupt = clone(pack);
    const character = corrupt.characters[0];
    if (!character) {
      throw new Error('pack sin personajes');
    }
    character.nameKey = '';

    expect(validatePack(corrupt, locales).length).toBeGreaterThan(0);
  });

  it('rechaza un pack con un evolution.from inexistente', () => {
    const corrupt = clone(pack);
    const pip = corrupt.characters.find((character) => character.id === 'pip');
    if (!pip) {
      throw new Error('pack sin pip');
    }
    pip.evolution.from = ['fantasma'];

    const errors = validatePack(corrupt, locales);
    expect(errors.some((error) => error.includes('fantasma'))).toBe(true);
  });

  it('rechaza un pack con un nameKey ausente en los locales', () => {
    const corrupt = clone(pack);
    corrupt.nameKey = 'pack.desconocido';

    const errors = validatePack(corrupt, locales);
    expect(errors.some((error) => error.includes('pack.desconocido'))).toBe(true);
  });

  it('rechaza ids de personaje duplicados', () => {
    const corrupt = clone(pack);
    const first = corrupt.characters[0];
    const second = corrupt.characters[1];
    if (!first || !second) {
      throw new Error('pack sin personajes suficientes');
    }
    second.id = first.id;

    const errors = validatePack(corrupt, locales);
    expect(errors.some((error) => error.includes('personaje duplicado'))).toBe(true);
  });
});
