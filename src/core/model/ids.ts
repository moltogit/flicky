import type { Brand } from './values';

export type PetId = Brand<string, 'PetId'>;
export type CharacterId = Brand<string, 'CharacterId'>;
export type FoodId = Brand<string, 'FoodId'>;

const ID_PATTERN = /^[a-z0-9][a-z0-9-]{0,63}$/;

const identifier = <B extends string>(name: string) => {
  return (value: string): Brand<string, B> => {
    if (!ID_PATTERN.test(value)) {
      throw new RangeError(
        `${name} debe ser un identificador en minúsculas (a-z, 0-9, guion) de 1 a 64 caracteres; recibido "${value}"`,
      );
    }
    return value as Brand<string, B>;
  };
};

export const petId = identifier<'PetId'>('PetId');
export const characterId = identifier<'CharacterId'>('CharacterId');
export const foodId = identifier<'FoodId'>('FoodId');
