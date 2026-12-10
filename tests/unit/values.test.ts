import { describe, expect, it } from 'vitest';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import {
  AgeMinutes,
  Discipline,
  Happiness,
  Hunger,
  Weight,
  isMiserable,
  isStarving,
} from '../../src/core/model/values';
import { needsAttention } from '../../src/core/rules/needs-attention';

const basePet = createPet({
  id: petId('pet-1'),
  generation: 1,
  characterId: characterId('pip'),
  bornAt: epochMs(1_000),
  hunger: Hunger.of(4),
  happiness: Happiness.of(4),
  weight: Weight.of(5),
});

describe('value objects acotados', () => {
  it('acepta el rango completo', () => {
    expect(Hunger.of(0)).toBe(0);
    expect(Hunger.of(4)).toBe(4);
    expect(Discipline.of(100)).toBe(100);
    expect(Weight.of(1)).toBe(1);
  });

  it('rechaza valores fuera de rango o no enteros', () => {
    expect(() => Hunger.of(-1)).toThrow(RangeError);
    expect(() => Hunger.of(5)).toThrow(RangeError);
    expect(() => Hunger.of(2.5)).toThrow(RangeError);
    expect(() => Discipline.of(101)).toThrow(RangeError);
    expect(() => AgeMinutes.of(-1)).toThrow(RangeError);
  });

  it('clamp rechaza valores no finitos', () => {
    expect(() => Hunger.clamp(Number.NaN)).toThrow(RangeError);
    expect(() => Hunger.clamp(Number.POSITIVE_INFINITY)).toThrow(RangeError);
  });

  it('createPet valida la generación', () => {
    expect(() =>
      createPet({
        id: petId('pet-1'),
        generation: 0,
        characterId: characterId('pip'),
        bornAt: epochMs(1_000),
        hunger: Hunger.of(4),
        happiness: Happiness.of(4),
        weight: Weight.of(5),
      }),
    ).toThrow(RangeError);
  });

  it('clamp ajusta al rango y redondea', () => {
    expect(Hunger.clamp(-3)).toBe(0);
    expect(Hunger.clamp(9)).toBe(4);
    expect(Hunger.clamp(2.6)).toBe(3);
    expect(Weight.clamp(0)).toBe(1);
  });

  it('expone los máximos del dominio', () => {
    expect(Hunger.max).toBe(4);
    expect(Happiness.max).toBe(4);
    expect(Weight.max).toBe(99);
  });

  it('detecta hambre y tristeza extremas', () => {
    expect(isStarving(Hunger.of(0))).toBe(true);
    expect(isStarving(Hunger.of(1))).toBe(false);
    expect(isMiserable(Happiness.of(0))).toBe(true);
  });
});

describe('needsAttention', () => {
  it('un huevo no reclama atención', () => {
    expect(needsAttention(basePet)).toBe(false);
  });

  it('reclama atención con hambre a cero', () => {
    expect(needsAttention({ ...basePet, stage: 'baby', hunger: Hunger.of(0) })).toBe(true);
  });

  it('reclama atención con felicidad a cero', () => {
    expect(needsAttention({ ...basePet, stage: 'baby', happiness: Happiness.of(0) })).toBe(true);
  });

  it('reclama atención con tres cacas o enfermedad', () => {
    expect(needsAttention({ ...basePet, stage: 'child', poop: 3 })).toBe(true);
    expect(needsAttention({ ...basePet, stage: 'child', sick: true })).toBe(true);
  });

  it('una mascota muerta no reclama atención', () => {
    expect(needsAttention({ ...basePet, stage: 'dead', activity: 'dead' })).toBe(false);
  });
});
