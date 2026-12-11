import { SAVE_VERSION } from '../../core/model/save';
import { EMPTY_MINIGAME_PROGRESS } from '../../core/model/minigame';

type UnknownRecord = Record<string, unknown>;

const asRecord = (value: unknown): UnknownRecord | null =>
  typeof value === 'object' && value !== null ? (value as UnknownRecord) : null;

const DEFAULT_POOP_MINUTES = 180;

const migrateV1ToV2 = (raw: UnknownRecord): unknown => {
  const pet = asRecord(raw['pet']);
  if (pet === null) {
    return raw;
  }

  return {
    ...raw,
    version: 2,
    pet: {
      ...pet,
      deathCause: null,
      timers: {
        hungerCarryMinutes: 0,
        happinessCarryMinutes: 0,
        minutesUntilPoop: DEFAULT_POOP_MINUTES,
        sickMinutes: 0,
        neglectMinutes: 0,
        lastScoldedCycle: null,
      },
    },
  };
};

/**
 * Encadena migraciones puras hasta la versión actual.
 * Un payload desconocido se devuelve intacto para que el codec lo rechace.
 */
export const migrateSave = (raw: unknown): unknown => {
  const record = asRecord(raw);
  if (record === null) {
    return raw;
  }

  let current: unknown = raw;

  if (record['version'] === 1) {
    current = migrateV1ToV2(record);
  }

  const v2 = asRecord(current);
  if (v2 !== null && v2['version'] === 2) {
    current = {
      ...v2,
      version: 3,
      minigames: { ...EMPTY_MINIGAME_PROGRESS, plays: { ...EMPTY_MINIGAME_PROGRESS.plays } },
    };
  }

  const v3 = asRecord(current);
  if (v3 !== null && v3['version'] === 3) {
    current = { ...v3, version: 4, partner: null, lineage: [] };
  }

  const migrated = asRecord(current);
  if (migrated !== null && migrated['version'] === SAVE_VERSION) {
    return migrated;
  }

  return current;
};
