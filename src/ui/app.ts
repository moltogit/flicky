import { LCD_HEIGHT, LCD_WIDTH, renderLcd, type LcdScreen } from '../adapters/render/lcd';
import { advanceTimeUseCase } from '../application/use-cases/advance-time';
import { cleanPoop } from '../application/use-cases/clean';
import { debugAdvance } from '../application/use-cases/debug-advance';
import { feedPet } from '../application/use-cases/feed-pet';
import { giveMedicine } from '../application/use-cases/give-medicine';
import { startNewGeneration } from '../application/use-cases/new-generation';
import { playWithPet } from '../application/use-cases/play';
import { scoldPet } from '../application/use-cases/scold';
import { toggleLights } from '../application/use-cases/toggle-lights';
import { createContainer } from '../composition/container';
import type { Save } from '../core/model/save';
import { ACHIEVEMENT_IDS } from '../core/rules/achievements';
import { careScorePercent } from '../core/rules/scoring';
import type { DomainError, Result } from '../core/result';
import { initialState, menuItemAt, pressA, pressC, type UiState } from './navigation';

type Key = 'A' | 'B' | 'C';

const KEY_MAP: Readonly<Record<string, Key>> = {
  a: 'A',
  b: 'B',
  c: 'C',
  s: 'B',
  d: 'C',
  ArrowLeft: 'A',
  ArrowDown: 'B',
  ArrowRight: 'C',
  Enter: 'B',
  ' ': 'B',
  Escape: 'C',
};

const must = <T extends Element>(selector: string): T => {
  const element = document.querySelector<T>(selector);
  if (element === null) {
    throw new Error(`No se encontró ${selector}`);
  }
  return element;
};

export const boot = async (): Promise<void> => {
  const canvas = must<HTMLCanvasElement>('#lcd');
  const context = canvas.getContext('2d');
  if (context === null) {
    throw new Error('Canvas 2D no disponible');
  }
  context.imageSmoothingEnabled = false;

  const hint = must<HTMLParagraphElement>('#hint');
  const debugPanel = must<HTMLElement>('#debug');
  const debugState = must<HTMLPreElement>('#debug-state');

  const container = createContainer();
  const deps = container.deps;
  const t = container.translator.t.bind(container.translator);

  let save: Save | null = null;
  let state: UiState = initialState;
  let frame = 0;
  let message = '';
  let muted = container.audio.isMuted();
  let evolvingUntil = 0;
  let evolvingCharacter = '';
  const characters = container.pack.characters.map((character) => character.id);

  const days = (): number => (save === null ? 0 : Math.floor(save.pet.ageMinutes / (24 * 60)));

  const lcdScreen = (): LcdScreen => {
    if (save !== null && save.pet.stage === 'dead') {
      return { kind: 'dead' };
    }
    switch (state.screen) {
      case 'pet':
        return { kind: 'pet' };
      case 'menu':
        return { kind: 'menu', index: state.menuIndex };
      case 'food':
        return { kind: 'food', index: state.foodIndex, count: container.foods.length };
      case 'status':
        return { kind: 'records', page: state.recordsPage };
      case 'dead':
        return { kind: 'dead' };
    }
  };

  const isEvolving = (): boolean => evolvingUntil > Date.now();

  const screenForRender = (): LcdScreen =>
    isEvolving() ? { kind: 'evolving', characterId: evolvingCharacter } : lcdScreen();

  const hintText = (): string => {
    if (save === null) {
      return message;
    }
    if (isEvolving()) {
      return t('ui.evolving', { character: t(`char.${evolvingCharacter}`) });
    }
    if (save.pet.stage === 'dead') {
      const care = careScorePercent(save.pet);
      const cause = t(`death.${save.pet.deathCause ?? 'neglect'}`);
      const memorial = t('ui.memorial', {
        character: t(`char.${save.pet.characterId}`),
        days: days(),
        care,
        cause,
      });
      return message.length > 0 ? message : `${memorial} · ${t('ui.newEgg')}`;
    }
    if (message.length > 0) {
      return message;
    }
    switch (state.screen) {
      case 'pet':
        return save.pet.activity === 'sleeping'
          ? `${t('ui.sleeping')} · ${t('ui.hintPet')}`
          : t('ui.hintPet');
      case 'menu':
        return `${t(`menu.${menuItemAt(state)}`)} · ${t('ui.hintMenu')}`;
      case 'food': {
        const food = container.foods[state.foodIndex];
        return `${food === undefined ? '' : t(`food.${food.id}`)} · ${t('ui.hintFood')}`;
      }
      case 'status':
        return recordsHint();
      case 'dead':
        return t('ui.newEgg');
    }
  };

  const recordsHint = (): string => {
    const page = state.recordsPage;

    if (page === 0) {
      return t('ui.statusLine', {
        age: t('status.days', { days: days() }),
        weight: save?.pet.weight ?? 0,
        discipline: save?.pet.discipline ?? 0,
        generation: save?.pet.generation ?? 1,
      });
    }

    if (page === 1) {
      const record = save?.history[save.history.length - 1];
      if (record === undefined) {
        return t('history.empty');
      }
      return t('history.line', {
        generation: record.generation,
        character: t(`char.${record.characterId}`),
        care: record.careScore,
        cause: t(`death.${record.cause}`),
      });
    }

    if (page === 2) {
      return t('encyclopedia.progress', {
        unlocked: save?.unlocked.length ?? 0,
        total: characters.length,
      });
    }

    return t('achievements.progress', {
      earned: save?.achievements.length ?? 0,
      total: ACHIEVEMENT_IDS.length,
    });
  };

  const render = (): void => {
    if (save === null) {
      context.clearRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
      hint.textContent = message;
      return;
    }

    const screen = screenForRender();

    renderLcd(context, {
      save,
      screen,
      frame,
      palette: container.pack.palette,
      characters,
    });

    hint.textContent = hintText();
    canvas.setAttribute(
      'aria-label',
      `${save.pet.characterId}, ${t('status.age')} ${days()}, ${t('status.weight')} ${save.pet.weight}`,
    );

    const body = document.body;
    body.dataset['screen'] = screen.kind;
    body.dataset['stage'] = save.pet.stage;
    body.dataset['character'] = save.pet.characterId;
    body.dataset['page'] = String(state.recordsPage);

    if (!debugPanel.hidden) {
      debugState.textContent = JSON.stringify(
        {
          screen: screen.kind,
          page: state.recordsPage,
          lastTick: save.lastTick,
          pet: save.pet,
          unlocked: save.unlocked,
          achievements: save.achievements,
          events: deps.log.recent(8),
        },
        null,
        2,
      );
    }
  };

  const errorText = (error: DomainError): string => {
    const key = `error.${error.code}`;
    const translated = t(key);
    return translated === key ? error.message : translated;
  };

  const applySave = (next: Save): void => {
    const previousStage = save?.pet.stage ?? null;
    save = next;

    if (
      previousStage !== null &&
      previousStage !== 'dead' &&
      next.pet.stage !== 'dead' &&
      previousStage !== next.pet.stage
    ) {
      evolvingCharacter = next.pet.characterId;
      evolvingUntil = Date.now() + 1600;
    }
  };

  const execute = async (command: Promise<Result<Save, DomainError>>): Promise<void> => {
    const result = await command;
    if (result.ok) {
      applySave(result.value);
      message = '';
    } else {
      message = errorText(result.error);
    }
    state = { ...state, screen: 'pet' };
    render();
  };

  const selectMenu = async (): Promise<void> => {
    const item = menuItemAt(state);

    if (item === 'food') {
      state = { ...state, screen: 'food' };
      render();
      return;
    }
    if (item === 'status') {
      state = { ...state, screen: 'status' };
      render();
      return;
    }
    if (item === 'settings') {
      muted = !muted;
      container.audio.setMuted(muted);
      message = t(muted ? 'ui.soundOff' : 'ui.soundOn');
      state = { ...state, screen: 'pet' };
      render();
      return;
    }

    switch (item) {
      case 'lights':
        await execute(toggleLights(deps)());
        break;
      case 'play':
        await execute(playWithPet(deps)());
        break;
      case 'medicine':
        await execute(giveMedicine(deps)());
        break;
      case 'clean':
        await execute(cleanPoop(deps)());
        break;
      case 'scold':
        await execute(scoldPet(deps)());
        break;
    }
  };

  const eat = async (): Promise<void> => {
    const food = container.foods[state.foodIndex];
    if (food === undefined) {
      return;
    }
    await execute(feedPet(deps)(food));
  };

  const handleKey = async (key: Key): Promise<void> => {
    message = '';

    if (save !== null && save.pet.stage === 'dead') {
      if (key === 'B') {
        const result = await startNewGeneration(deps)();
        if (result.ok) {
          applySave(result.value);
          state = initialState;
          deps.log.clear();
        } else {
          message = errorText(result.error);
        }
        render();
      }
      return;
    }

    if (key === 'A') {
      state = pressA(state, container.foods.length);
      render();
      return;
    }
    if (key === 'C') {
      state = pressC(state);
      render();
      return;
    }

    switch (state.screen) {
      case 'menu':
        await selectMenu();
        break;
      case 'food':
        await eat();
        break;
      case 'status':
        state = pressC(state);
        render();
        break;
      case 'pet':
      case 'dead':
        break;
    }
  };

  const refresh = async (): Promise<void> => {
    if (save === null || save.pet.stage === 'dead' || document.hidden) {
      return;
    }
    const result = await advanceTimeUseCase(deps)();
    if (result.ok) {
      applySave(result.value);
    }
    render();
  };

  const wireKey = (key: Key): void => {
    void handleKey(key);
  };

  window.addEventListener('keydown', (event) => {
    const key = KEY_MAP[event.key];
    if (key !== undefined) {
      event.preventDefault();
      wireKey(key);
    }
  });

  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-key]')) {
    button.addEventListener('click', () => {
      const key = button.dataset['key'];
      if (key === 'A' || key === 'B' || key === 'C') {
        wireKey(key);
      }
    });
  }

  const loaded = await deps.repository.load();
  if (!loaded.ok) {
    message = errorText({ code: 'STORAGE_UNAVAILABLE', message: loaded.error.message });
  } else if (loaded.value === null) {
    const created = await container.newGame();
    if (created.ok) {
      save = created.value;
    } else {
      message = errorText(created.error);
    }
  } else {
    const advanced = await advanceTimeUseCase(deps)();
    save = advanced.ok ? advanced.value : loaded.value;
  }

  if (new URLSearchParams(window.location.search).get('debug') === '1') {
    debugPanel.hidden = false;
    for (const button of debugPanel.querySelectorAll<HTMLButtonElement>('[data-hours]')) {
      button.addEventListener('click', () => {
        const hours = Number(button.dataset['hours'] ?? '1');
        void debugAdvance(deps)(hours).then((result) => {
          if (result.ok) {
            applySave(result.value);
            message = '';
          } else {
            message = errorText(result.error);
          }
          render();
        });
      });
    }
  }

  window.setInterval(() => {
    void refresh();
  }, 10_000);

  document.addEventListener('visibilitychange', () => {
    void refresh();
  });
  window.addEventListener('pagehide', () => {
    void refresh();
  });

  const loop = (): void => {
    frame += 1;
    render();
    window.requestAnimationFrame(loop);
  };

  render();
  window.requestAnimationFrame(loop);
};
