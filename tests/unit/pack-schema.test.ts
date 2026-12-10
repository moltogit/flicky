import { describe, expect, it } from 'vitest';
import { PackSchema } from '../../src/schemas/pack';
import { validPack } from '../fixtures/pack';

describe('pack schema', () => {
  it('acepta un pack completo', () => {
    expect(PackSchema.safeParse(validPack).success).toBe(true);
  });

  it('rechaza versiones que no son semver', () => {
    expect(PackSchema.safeParse({ ...validPack, version: 'v1' }).success).toBe(false);
  });

  it('rechaza personajes sin nameKey', () => {
    const character = validPack.characters[0];
    if (!character) throw new Error('fixture sin personaje');

    const result = PackSchema.safeParse({
      ...validPack,
      characters: [{ ...character, nameKey: '' }],
    });

    expect(result.success).toBe(false);
  });

  it('rechaza paletas con colores inválidos', () => {
    const result = PackSchema.safeParse({
      ...validPack,
      palette: { ...validPack.palette, ink: 'negro' },
    });

    expect(result.success).toBe(false);
  });

  it('rechaza un pack sin comidas', () => {
    expect(PackSchema.safeParse({ ...validPack, foods: [] }).success).toBe(false);
  });
});
