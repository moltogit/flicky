import type { FoodId } from './ids';

export type FoodKind = 'meal' | 'snack';

export interface Food {
  readonly id: FoodId;
  readonly kind: FoodKind;
  readonly hunger: number;
  readonly happiness: number;
  readonly weight: number;
}
