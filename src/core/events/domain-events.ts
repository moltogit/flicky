import type { EpochMs } from '../model/epoch';

export type DomainEventType =
  | 'hatched'
  | 'fed'
  | 'played'
  | 'cleaned'
  | 'lights-toggled'
  | 'slept'
  | 'woke'
  | 'got-sick'
  | 'healed'
  | 'pooped'
  | 'evolved'
  | 'care-mistake'
  | 'scolded'
  | 'attention'
  | 'died'
  | 'new-generation'
  | 'achievement'
  | 'minigame';

export type EventPayloadValue = string | number | boolean;

export type EventPayload = Readonly<Record<string, EventPayloadValue>>;

export interface DomainEvent {
  readonly type: DomainEventType;
  readonly at: EpochMs;
  readonly payload?: EventPayload;
}

export const domainEvent = (
  type: DomainEventType,
  at: EpochMs,
  payload?: EventPayload,
): DomainEvent => (payload === undefined ? { type, at } : { type, at, payload });
