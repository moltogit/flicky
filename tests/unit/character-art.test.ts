import { describe, expect, it } from 'vitest';
import { ART_SIZE, CHARACTER_ART, getCharacterArt } from '../../src/adapters/render/character-art';

const EXPECTED_IDS = [
  'egg-01',
  'pip',
  'bolo',
  'pepa',
  'tizo',
  'momi',
  'nilo',
  'lumi',
  'tavo',
  'rufo',
  'grin',
  'chopo',
];

describe('arte de personajes', () => {
  it('incluye los 12 personajes del pack', () => {
    expect(Object.keys(CHARACTER_ART).sort()).toEqual([...EXPECTED_IDS].sort());
  });

  it('todas las rejillas son de 16×16 con símbolos válidos', () => {
    for (const [id, art] of Object.entries(CHARACTER_ART)) {
      expect(art, id).toHaveLength(ART_SIZE);
      for (const row of art) {
        expect(row, id).toHaveLength(ART_SIZE);
        expect(row, id).toMatch(/^[.#obe]+$/);
      }
    }
  });

  it('cada personaje tiene dos anclas de ojo, salvo el huevo', () => {
    for (const [id, art] of Object.entries(CHARACTER_ART)) {
      const eyes = art.join('').split('e').length - 1;
      expect(eyes, id).toBe(id === 'egg-01' ? 0 : 2);
    }
  });

  it('devuelve pip como respaldo para ids desconocidos', () => {
    expect(getCharacterArt('desconocido')).toBe(CHARACTER_ART['pip']);
  });
});
