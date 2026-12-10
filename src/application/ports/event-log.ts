import type { DomainEvent } from '../../core/events/domain-events';

/** Registro rodante de eventos de dominio para UI, depuración y auditoría. */
export interface EventLog {
  append(event: DomainEvent): void;
  recent(limit?: number): readonly DomainEvent[];
  clear(): void;
}
