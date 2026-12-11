import { describe, expect, it } from 'vitest';
import { exportSaveCode, importSaveCode } from '../../src/adapters/persistence/transfer';
import { epochMs } from '../../src/core/model/epoch';
import { characterId, petId } from '../../src/core/model/ids';
import { createPet } from '../../src/core/model/pet';
import { createSave, type Save } from '../../src/core/model/save';
import { DEFAULT_SETTINGS } from '../../src/core/model/settings';
import { Happiness, Hunger, Weight } from '../../src/core/model/values';

const makeSave = (): Save => {
  const pet = createPet({
    id: petId('pet-1'),
    generation: 2,
    characterId: characterId('pip'),
    bornAt: epochMs(1_000),
    hunger: Hunger.of(3),
    happiness: Happiness.of(2),
    weight: Weight.of(5),
  });

  return createSave({
    pet,
    now: epochMs(2_000),
    packId: 'default',
    packVersion: '1.0.0',
    settings: DEFAULT_SETTINGS,
  });
};

describe('código de partida', () => {
  it('hace round-trip con checksum', () => {
    const save = makeSave();
    const code = exportSaveCode(save);

    expect(code.startsWith('FLICKY1.')).toBe(true);

    const imported = importSaveCode(code);
    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.value).toEqual(save);
    }
  });

  it('tolera espacios alrededor del código', () => {
    const code = `  ${exportSaveCode(makeSave())}\n`;

    expect(importSaveCode(code).ok).toBe(true);
  });

  it('rechaza un checksum manipulado', () => {
    const code = exportSaveCode(makeSave());
    const parts = code.split('.');
    const broken = `${parts[0]}.00000000.${parts[2]}`;

    const imported = importSaveCode(broken);

    expect(imported.ok).toBe(false);
    if (!imported.ok) {
      expect(imported.error.message).toContain('checksum');
    }
  });

  it('rechaza formatos desconocidos y códigos vacíos', () => {
    expect(importSaveCode('').ok).toBe(false);
    expect(importSaveCode('NOPE.123.abc').ok).toBe(false);
    expect(importSaveCode('FLICKY1.solo-dos-partes').ok).toBe(false);
  });

  it('rechaza payloads que no son JSON válido', () => {
    const code = `FLICKY1.00000000.${btoa('no-json')}`;

    expect(importSaveCode(code).ok).toBe(false);
  });
});
