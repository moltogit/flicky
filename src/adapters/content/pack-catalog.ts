import type { CharacterCatalog, CharacterRule } from '../../core/model/character';
import type { Food } from '../../core/model/food';
import { characterId, foodId } from '../../core/model/ids';
import type { FoodDto, PackDto } from '../../schemas/pack';

/** Traduce el pack de contenido a las reglas puras que consume el dominio. */
export const toCharacterCatalog = (pack: PackDto): CharacterCatalog =>
  pack.characters.map((character): CharacterRule => ({
    id: characterId(character.id),
    stage: character.stage,
    evolution: {
      from: character.evolution.from,
      ...(character.evolution.criteria === undefined
        ? {}
        : { criteria: character.evolution.criteria }),
    },
  }));

export const toFood = (food: FoodDto): Food => ({
  id: foodId(food.id),
  kind: food.kind,
  hunger: food.hunger,
  happiness: food.happiness,
  weight: food.weight,
});

export const toFoods = (pack: PackDto): readonly Food[] => pack.foods.map(toFood);
