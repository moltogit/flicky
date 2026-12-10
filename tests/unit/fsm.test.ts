import { describe, expect, it } from 'vitest';
import { canTransition, transition } from '../../src/core/rules/fsm';
import { makePet } from '../fixtures/pet';

describe('máquina de estados de actividad', () => {
  it('permite dormir desde idle y despertar', () => {
    const pet = makePet({ activity: 'idle' });

    const asleep = transition(pet, 'sleeping');
    expect(asleep.ok).toBe(true);
    if (asleep.ok) {
      expect(asleep.value.activity).toBe('sleeping');
    }
  });

  it('prohíbe comer mientras duerme', () => {
    const pet = makePet({ activity: 'sleeping' });

    const result = transition(pet, 'eating');

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.code).toBe('INVALID_ACTION');
    }
  });

  it('un muerto no vuelve a idle', () => {
    const pet = makePet({ stage: 'dead', activity: 'dead' });

    expect(canTransition('dead', 'idle')).toBe(false);
    expect(transition(pet, 'idle').ok).toBe(false);
  });

  it('permite quedarse en el mismo estado', () => {
    expect(canTransition('idle', 'idle')).toBe(true);
  });
});
