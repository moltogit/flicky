import type { CharacterCatalog, EvolutionCriteria } from '../../src/core/model/character';
import type { EvolvableStage } from '../../src/core/model/character';
import { characterId } from '../../src/core/model/ids';

const character = (
  id: string,
  stage: EvolvableStage,
  from: readonly string[],
  criteria?: EvolutionCriteria,
) => ({
  id: characterId(id),
  stage,
  evolution: criteria === undefined ? { from } : { from, criteria },
});

export const testCatalog: CharacterCatalog = [
  character('egg-01', 'egg', []),
  character('pip', 'baby', ['egg-01']),
  character('bolo', 'child', ['pip'], { priority: 0, maxCareMistakes: 2 }),
  character('pepa', 'child', ['pip'], { priority: 1 }),
  character('tizo', 'teen', ['bolo', 'pepa'], { priority: 0, minDiscipline: 50 }),
  character('momi', 'teen', ['bolo', 'pepa'], { priority: 1 }),
  character('nilo', 'adult', ['tizo', 'momi'], {
    priority: 0,
    maxCareMistakes: 1,
    minDiscipline: 90,
    maxWeight: 18,
  }),
  character('lumi', 'adult', ['tizo', 'momi'], {
    priority: 1,
    maxCareMistakes: 1,
    minDiscipline: 80,
    maxWeight: 22,
  }),
  character('tavo', 'adult', ['tizo', 'momi'], {
    priority: 2,
    maxCareMistakes: 3,
    minDiscipline: 50,
    maxWeight: 28,
  }),
  character('rufo', 'adult', ['tizo', 'momi'], {
    priority: 3,
    maxCareMistakes: 5,
    maxWeight: 35,
  }),
  character('grin', 'adult', ['tizo', 'momi'], { priority: 4, maxCareMistakes: 8 }),
  character('chopo', 'adult', ['tizo', 'momi'], { priority: 5 }),
];
