import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet, type Pet } from '../../src/core/model/pet';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';

export const makePet = (overrides: Partial<Pet> = {}): Pet => {
  const pet = createPet({
    id: petId('pet-1'),
    generation: 1,
    characterId: characterId('pip'),
    bornAt: epochMs(0),
    hunger: Hunger.of(4),
    happiness: Happiness.of(4),
    weight: Weight.of(5),
    poopAfterMinutes: 180,
  });

  return {
    ...pet,
    stage: 'baby',
    ageMinutes: 10 as Pet['ageMinutes'],
    ...overrides,
  };
};
