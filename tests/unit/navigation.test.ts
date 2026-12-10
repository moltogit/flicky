import { describe, expect, it } from 'vitest';
import {
  initialState,
  MENU_ITEMS,
  menuItemAt,
  pressA,
  pressC,
  type UiState,
} from '../../src/ui/navigation';

describe('navegación de la UI', () => {
  it('abre el menú desde la pantalla principal', () => {
    const state = pressA(initialState, 2);

    expect(state.screen).toBe('menu');
    expect(state.menuIndex).toBe(0);
  });

  it('recorre el menú en bucle', () => {
    let state: UiState = { ...initialState, screen: 'menu', menuIndex: 0 };

    for (let index = 0; index < MENU_ITEMS.length; index += 1) {
      expect(menuItemAt(state)).toBe(MENU_ITEMS[index]);
      state = pressA(state, 2);
    }

    expect(state.menuIndex).toBe(0);
  });

  it('vuelve del menú con C', () => {
    const menu = pressA(initialState, 2);

    expect(pressC(menu).screen).toBe('pet');
  });

  it('vuelve de comida al menú con C', () => {
    const food: UiState = { ...initialState, screen: 'food' };

    expect(pressC(food).screen).toBe('menu');
  });

  it('recorre las comidas en bucle', () => {
    const state: UiState = { ...initialState, screen: 'food', foodIndex: 0 };

    expect(pressA(state, 2).foodIndex).toBe(1);
    expect(pressA(pressA(state, 2), 2).foodIndex).toBe(0);
  });

  it('desde estado vuelve a la mascota con A', () => {
    const status: UiState = { ...initialState, screen: 'status' };

    expect(pressA(status, 2).screen).toBe('pet');
  });
});
