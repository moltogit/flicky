import { describe, expect, it } from 'vitest';
import { domainEvent } from '../../src/core/events/domain-events';
import { epochMs } from '../../src/core/model/epoch';

describe('domainEvent', () => {
  it('omite el payload cuando no hay datos', () => {
    const event = domainEvent('hatched', epochMs(10));

    expect(event).toEqual({ type: 'hatched', at: 10 });
    expect('payload' in event).toBe(false);
  });

  it('incluye el payload cuando hay datos', () => {
    const event = domainEvent('fed', epochMs(20), { foodId: 'meal-basic', hunger: 1 });

    expect(event).toEqual({
      type: 'fed',
      at: 20,
      payload: { foodId: 'meal-basic', hunger: 1 },
    });
  });
});
