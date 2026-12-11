export const MENU_ITEMS = [
  'food',
  'lights',
  'play',
  'medicine',
  'clean',
  'scold',
  'status',
  'settings',
] as const;

export type MenuItem = (typeof MENU_ITEMS)[number];

export type ScreenKind = 'pet' | 'menu' | 'food' | 'status' | 'dead' | 'play' | 'minigame';

export interface UiState {
  readonly screen: ScreenKind;
  readonly menuIndex: number;
  readonly foodIndex: number;
  readonly recordsPage: number;
  readonly gameIndex: number;
}

export const initialState: UiState = {
  screen: 'pet',
  menuIndex: 0,
  foodIndex: 0,
  recordsPage: 0,
  gameIndex: 0,
};

export const RECORD_PAGES = 4;

const wrap = (index: number, delta: number, length: number): number =>
  (index + delta + length) % length;

export const menuItemAt = (state: UiState): MenuItem => MENU_ITEMS[state.menuIndex] ?? 'food';

/** Botón A: abrir menú, moverse o volver al estado. */
export const pressA = (state: UiState, foodCount: number): UiState => {
  switch (state.screen) {
    case 'pet':
      return { ...state, screen: 'menu', menuIndex: 0 };
    case 'menu':
      return { ...state, menuIndex: wrap(state.menuIndex, 1, MENU_ITEMS.length) };
    case 'food':
      return { ...state, foodIndex: wrap(state.foodIndex, 1, Math.max(1, foodCount)) };
    case 'status':
      return { ...state, recordsPage: (state.recordsPage + 1) % RECORD_PAGES };
    case 'play':
      return { ...state, gameIndex: wrap(state.gameIndex, 1, 2) };
    case 'minigame':
      return state;
    case 'dead':
      return state;
  }
};

/** Botón C: cancelar y volver. */
export const pressC = (state: UiState): UiState => {
  switch (state.screen) {
    case 'menu':
      return { ...state, screen: 'pet' };
    case 'food':
      return { ...state, screen: 'menu' };
    case 'status':
      return { ...state, screen: 'pet' };
    case 'play':
      return { ...state, screen: 'menu' };
    case 'minigame':
      return state;
    case 'pet':
    case 'dead':
      return state;
  }
};
