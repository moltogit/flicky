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

  it('desde estado recorre las páginas de registros con A', () => {
    const status: UiState = { ...initialState, screen: 'status', recordsPage: 0 };

    expect(pressA(status, 2).recordsPage).toBe(1);
    expect(pressA(pressA(status, 2), 2).recordsPage).toBe(2);
    expect(pressA(pressA(pressA(pressA(status, 2), 2), 2), 2).recordsPage).toBe(0);
  });

  it('desde estado vuelve a la mascota con C', () => {
    const status: UiState = { ...initialState, screen: 'status', recordsPage: 2 };

    expect(pressC(status).screen).toBe('pet');
  });

  it('abre la selección de minijuegos y cicla', () => {
    const play: UiState = { ...initialState, screen: 'play', gameIndex: 0 };

    expect(pressA(play, 2).gameIndex).toBe(1);
    expect(pressA(pressA(play, 2), 2).gameIndex).toBe(0);
    expect(pressC(play).screen).toBe('menu');
  });

  it('incluye Connection como noveno icono y vuelve con C', () => {
    let state: UiState = { ...initialState, screen: 'menu', menuIndex: 0 };
    for (let index = 0; index < 8; index += 1) {
      state = pressA(state, 2);
    }

    expect(menuItemAt(state)).toBe('connection');
    expect(pressC({ ...initialState, screen: 'connection' }).screen).toBe('menu');
  });

  it('recorre los ajustes y vuelve al menú', () => {
    let settings: UiState = { ...initialState, screen: 'settings', settingsIndex: 0 };

    expect(pressA(settings, 2).settingsIndex).toBe(1);
    for (let index = 0; index < 5; index += 1) {
      settings = pressA(settings, 2);
    }
    expect(settings.settingsIndex).toBe(0);
    expect(pressC({ ...initialState, screen: 'settings' }).screen).toBe('menu');
  });
});
