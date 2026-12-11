import { fail } from '../../core/errors';
import { epochMs } from '../../core/model/epoch';
import type { PartnerSnapshot } from '../../core/model/partner';
import type { Save } from '../../core/model/save';
import { err, ok, type DomainError, type Result } from '../../core/result';
import { careScorePercent } from '../../core/rules/scoring';
import type { GameDeps } from '../game-context';
import { runCommand } from './run-command';
import type { SaveDecoder } from './transfer-save';

/**
 * Forma pareja a partir del código exportado por otra mascota adulta.
 * Solo se guarda una instantánea; no hay sincronización bidireccional.
 */
export const connectPartner =
  (deps: GameDeps, decode: SaveDecoder) =>
  (code: string): Promise<Result<Save, DomainError>> =>
    runCommand(deps, (save, now) => {
      if (save.pet.stage !== 'adult') {
        return err(fail('PET_NOT_ADULT', 'Tu mascota debe ser adulta para formar pareja'));
      }
      if (save.pet.sick) {
        return err(fail('INVALID_ACTION', 'Tu mascota está enferma; cuídala antes de la cita'));
      }

      const decoded = decode(code.trim());
      if (!decoded.ok) {
        return decoded;
      }

      const partnerPet = decoded.value.pet;
      if (partnerPet.stage !== 'adult' || partnerPet.sick) {
        return err(fail('PARTNER_NOT_ADULT', 'El código debe contener una mascota adulta y sana'));
      }

      const partner: PartnerSnapshot = {
        characterId: partnerPet.characterId,
        generation: partnerPet.generation,
        careScore: careScorePercent(partnerPet),
        metAt: epochMs(now),
      };

      return ok({ ...save, partner });
    });
