import { describe, expect, it } from 'vitest';
import { characterId, foodId, petId } from '../../src/core/model/ids';

describe('identificadores', () => {
  it('acepta minúsculas, números y guiones', () => {
    expect(petId('pet-1')).toBe('pet-1');
    expect(characterId('nilo')).toBe('nilo');
    expect(foodId('meal-01')).toBe('meal-01');
    expect(petId('a'.repeat(64))).toBe('a'.repeat(64));
  });

  it('rechaza mayúsculas, vacíos, espacios y símbolos', () => {
    expect(() => petId('Pet-1')).toThrow(RangeError);
    expect(() => petId('')).toThrow(RangeError);
    expect(() => petId('pet 1')).toThrow(RangeError);
    expect(() => petId('pet_1')).toThrow(RangeError);
    expect(() => petId('-pet')).toThrow(RangeError);
    expect(() => petId('a'.repeat(65))).toThrow(RangeError);
  });
});
