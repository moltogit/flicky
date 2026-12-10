import type { EventLog } from '../../application/ports/event-log';
import type { DomainEvent } from '../../core/events/domain-events';

export class MemoryEventLog implements EventLog {
  #events: DomainEvent[] = [];

  append(event: DomainEvent): void {
    this.#events.push(event);
  }

  recent(limit = 50): readonly DomainEvent[] {
    if (limit <= 0) {
      return [];
    }
    return this.#events.slice(-limit);
  }

  clear(): void {
    this.#events = [];
  }
}
