import { describe, expect, it } from 'vitest';
import en from '../../content/packs/default/i18n/en.json';
import es from '../../content/packs/default/i18n/es.json';

const ERROR_CODES = [
  'INVALID_VALUE',
  'INVALID_SAVE',
  'INVALID_PACK',
  'PET_NOT_HATCHED',
  'PET_ASLEEP',
  'PET_NOT_ADULT',
  'PARTNER_NOT_ADULT',
  'TOO_FULL',
  'TOO_HAPPY',
  'MINIGAME_CAP',
  'NO_POOP',
  'NOT_SICK',
  'INVALID_ACTION',
  'LOCKED',
  'STORAGE_UNAVAILABLE',
  'STORAGE_CORRUPT',
  'STORAGE_QUOTA',
  'STORAGE_UNKNOWN',
] as const;

const catalogs = { es: es as Record<string, string>, en: en as Record<string, string> };

describe('catálogos i18n', () => {
  it('es y en tienen exactamente las mismas claves', () => {
    expect(Object.keys(catalogs.en).sort()).toEqual(Object.keys(catalogs.es).sort());
  });

  it('ninguna traducción está vacía', () => {
    for (const [locale, catalog] of Object.entries(catalogs)) {
      for (const [key, value] of Object.entries(catalog)) {
        expect(value.trim(), `${locale}:${key}`).not.toBe('');
      }
    }
  });

  it('todos los códigos de error tienen traducción', () => {
    for (const code of ERROR_CODES) {
      expect(catalogs.es).toHaveProperty(`error.${code}`);
      expect(catalogs.en).toHaveProperty(`error.${code}`);
    }
  });

  it('las claves de UI principales existen en ambos idiomas', () => {
    const keys = [
      'ui.hintPet',
      'ui.hintMenu',
      'ui.hintFood',
      'ui.hintStatus',
      'ui.hintPlay',
      'ui.hintSettings',
      'ui.readOnly',
      'ui.clockWarning',
      'ui.memorial',
      'ui.evolving',
      'settings.sound',
      'settings.export',
      'settings.import',
      'settings.language',
      'settings.notifications',
      'ui.connectionEmpty',
      'ui.connectionPartner',
      'ui.hintConnection',
      'ui.breed',
      'dial.cell',
      'dial.home',
      'dial.street',
      'dial.planet',
      'minigame.guess',
      'minigame.catch',
    ];

    for (const key of keys) {
      expect(catalogs.es).toHaveProperty(key);
      expect(catalogs.en).toHaveProperty(key);
    }
  });
});
