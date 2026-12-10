import { describe, expect, it } from 'vitest';
import { toViewModel } from '../../src/application/view-model';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';

const pet = createPet({
  id: petId('pet-1'),
  generation: 2,
  characterId: characterId('pip'),
  bornAt: epochMs(500),
  hunger: Hunger.of(2),
  happiness: Happiness.of(3),
  weight: Weight.of(7),
});

describe('view model', () => {
  it('proyecta el estado sin texto traducible', () => {
    const vm = toViewModel(pet);

    expect(vm).toMatchObject({
      characterId: 'pip',
      generation: 2,
      hunger: 2,
      hungerMax: 4,
      happiness: 3,
      happinessMax: 4,
      discipline: 0,
      weight: 7,
      sleeping: false,
      lightsOff: false,
      needsAttention: false,
    });
    expect(vm).not.toHaveProperty('ageLabel');
  });

  it('marca sueño y atención correctamente', () => {
    const vm = toViewModel({
      ...pet,
      stage: 'baby',
      activity: 'sleeping',
      hunger: Hunger.of(0),
    });

    expect(vm.sleeping).toBe(true);
    expect(vm.needsAttention).toBe(true);
  });
});
