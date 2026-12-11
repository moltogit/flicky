import { domainEvent } from '../../core/events/domain-events';
import { fail } from '../../core/errors';
import { epochMs } from '../../core/model/epoch';
import { petId } from '../../core/model/ids';
import type { LifeRecord } from '../../core/model/pet';
import { createPet } from '../../core/model/pet';
import { EMPTY_STATS, type Save } from '../../core/model/save';
import { Happiness, Hunger, Weight } from '../../core/model/values';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { careScorePercent } from '../../core/rules/scoring';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';

const nextPoopDelay = (deps: GameDeps): number => {
  const min = deps.balance.poopIntervalMinutesMin;
  const max = deps.balance.poopIntervalMinutesMax;
  if (max <= min) {
    return Math.max(1, Math.round(min));
  }
  return min + Math.floor(deps.random.next() * (max - min + 1));
};

export const startNewGeneration = (deps: GameDeps) => (): Promise<Result<Save, DomainError>> =>
  runCommand(deps, (save, now) => {
    if (save.pet.stage !== 'dead') {
      return err(fail('INVALID_ACTION', 'La mascota sigue viva'));
    }

    const egg = deps.catalog.find((character) => character.stage === 'egg');
    if (egg === undefined) {
      return err(fail('INVALID_ACTION', 'El pack no define ningún huevo'));
    }

    const generation = save.pet.generation + 1;
    const pet = createPet({
      id: petId(`pet-${generation}-${now}`),
      generation,
      characterId: egg.id,
      bornAt: epochMs(now),
      hunger: Hunger.of(deps.balance.initialHunger),
      happiness: Happiness.of(deps.balance.initialHappiness),
      weight: Weight.of(deps.balance.initialWeight),
      poopAfterMinutes: nextPoopDelay(deps),
    });

    const record: LifeRecord = {
      characterId: save.pet.characterId,
      generation: save.pet.generation,
      ageMinutes: save.pet.ageMinutes,
      cause: save.pet.deathCause ?? 'neglect',
      careScore: careScorePercent(save.pet),
      endedAt: now,
    };

    const unlocked = save.unlocked.includes(save.pet.characterId)
      ? save.unlocked
      : [...save.unlocked, save.pet.characterId];

    const partner = save.partner;
    const lineage = partner === null ? [] : [save.pet.characterId, partner.characterId];
    const withPartner =
      partner !== null && !unlocked.includes(partner.characterId)
        ? [...unlocked, partner.characterId]
        : unlocked;

    const next: Save = {
      ...save,
      pet,
      lastTick: now,
      stats: EMPTY_STATS,
      unlocked: withPartner,
      history: [...save.history, record],
      partner: null,
      lineage,
    };

    deps.log.append(
      domainEvent('new-generation', now, {
        generation,
        inheritedFrom: save.pet.characterId,
        partner: partner?.characterId ?? '',
      }),
    );

    return ok(next);
  });
