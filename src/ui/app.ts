import {
  LCD_HEIGHT,
  LCD_WIDTH,
  renderLcd,
  type LcdScreen,
  type MinigameView,
} from '../adapters/render/lcd';
import { exportSaveCode, importSaveCode } from '../adapters/persistence/transfer';
import { registerSW } from 'virtual:pwa-register';
import { advanceTimeUseCase } from '../application/use-cases/advance-time';
import { cleanPoop } from '../application/use-cases/clean';
import { connectPartner } from '../application/use-cases/connect-partner';
import { debugAdvance } from '../application/use-cases/debug-advance';
import { feedPet } from '../application/use-cases/feed-pet';
import { giveMedicine } from '../application/use-cases/give-medicine';
import { startNewGeneration } from '../application/use-cases/new-generation';
import { playWithPet } from '../application/use-cases/play';
import { finishMinigame } from '../application/use-cases/play-minigame';
import { scoldPet } from '../application/use-cases/scold';
import { toggleLights } from '../application/use-cases/toggle-lights';
import { exportSaveUseCase, importSaveUseCase } from '../application/use-cases/transfer-save';
import { createContainer } from '../composition/container';
import type { MinigameId } from '../core/model/minigame';
import type { Save } from '../core/model/save';
import type { SoundId } from '../application/ports/audio';
import { ACHIEVEMENT_IDS } from '../core/rules/achievements';
import { isClockBehind } from '../core/rules/clock';
import { needsAttention } from '../core/rules/needs-attention';
import { careScorePercent } from '../core/rules/scoring';
import type { DomainError, Result } from '../core/result';
import { initialState, menuItemAt, pressA, pressC, type UiState } from './navigation';

type Key = 'A' | 'B' | 'C';

const NOTIFICATIONS_KEY = 'flicky:notifications';
const DIAL_KEY = 'flicky:dial';
const SCALE_NAMES = ['cell', 'home', 'street', 'planet'] as const;

const readScale = (): number => {
  try {
    const stored = localStorage.getItem(DIAL_KEY);
    if (stored === null) {
      return 1;
    }
    const raw = Number(stored);
    return Number.isInteger(raw) && raw >= 0 && raw <= 3 ? raw : 1;
  } catch {
    return 1;
  }
};

const persistScale = (scale: number): void => {
  try {
    localStorage.setItem(DIAL_KEY, String(scale));
  } catch {
    // sin almacenamiento: la escala dura solo esta sesión
  }
};

const readNotifications = (): boolean => {
  try {
    return localStorage.getItem(NOTIFICATIONS_KEY) === '1';
  } catch {
    return false;
  }
};

const persistNotifications = (enabled: boolean): void => {
  try {
    localStorage.setItem(NOTIFICATIONS_KEY, enabled ? '1' : '0');
  } catch {
    // sin almacenamiento: el aviso dura solo esta sesión
  }
};

interface MinigameRuntime {
  readonly id: MinigameId;
  phase: 'intro' | 'play' | 'reveal' | 'result';
  round: number;
  wins: number;
  choice: 'left' | 'right' | null;
  correct: 'left' | 'right' | null;
  lastWin: boolean | null;
  startedAt: number;
  revealUntil: number;
}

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
  const versionLabel = must<HTMLParagraphElement>('#version');
  const updateBanner = must<HTMLElement>('#update-banner');
  const updateText = must<HTMLElement>('#update-text');
  const updateButton = must<HTMLButtonElement>('#update-button');
  const dialInput = must<HTMLInputElement>('#dial');
  const dialTicks = Array.from(document.querySelectorAll<HTMLElement>('[data-tick]'));
  const debugPanel = must<HTMLElement>('#debug');
  const debugState = must<HTMLPreElement>('#debug-state');

  const container = createContainer();
  const deps = container.deps;
  const t = container.translator.t.bind(container.translator);
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  versionLabel.textContent = `v${__APP_VERSION__}`;
  updateText.textContent = t('ui.updateAvailable');
  updateButton.textContent = t('ui.updateNow');

  let notificationsEnabled = readNotifications();
  let lastNotificationAt = 0;
  let scale = readScale();

  const updateDialUi = (): void => {
    const name = SCALE_NAMES[scale] ?? 'home';
    dialInput.value = String(scale);
    dialInput.setAttribute('aria-valuetext', t(`dial.${name}`));
    for (const tick of dialTicks) {
      const tickScale = Number(tick.dataset['tick'] ?? '-1');
      tick.dataset['active'] = String(tickScale === scale);
      const tickName = SCALE_NAMES[tickScale];
      if (tickName !== undefined) {
        tick.textContent = t(`dial.${tickName}`);
      }
    }
  };

  updateDialUi();
  dialInput.addEventListener('input', () => {
    scale = Number(dialInput.value);
    persistScale(scale);
    updateDialUi();
    render();
  });

  const notifyAttention = (): void => {
    if (!notificationsEnabled) {
      return;
    }
    if (Date.now() - lastNotificationAt < 30 * 60_000) {
      return;
    }
    lastNotificationAt = Date.now();
    container.notifier.notify(t('ui.notificationTitle'), t('ui.notificationBody'));
  };

  const updateServiceWorker = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateText.textContent = t('ui.updateAvailable');
      updateButton.textContent = t('ui.updateNow');
      updateBanner.hidden = false;
    },
  });

  updateButton.addEventListener('click', () => {
    void updateServiceWorker(true);
  });

  let save: Save | null = null;
  let state: UiState = initialState;
  let frame = 0;
  let message = '';
  let muted = container.audio.isMuted();
  let evolvingUntil = 0;
  let evolvingCharacter = '';
  let minigame: MinigameRuntime | null = null;
  let readOnly = false;
  let releaseLock: (() => void) | null = null;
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
        return { kind: 'menu', index: state.menuIndex, lightsOff: save?.pet.lightsOff ?? false };
      case 'food':
        return { kind: 'food', index: state.foodIndex, count: container.foods.length };
      case 'status':
        return { kind: 'records', page: state.recordsPage };
      case 'play':
        return { kind: 'play', index: state.gameIndex };
      case 'settings':
        return { kind: 'settings', index: state.settingsIndex };
      case 'connection':
        return {
          kind: 'connection',
          ownCharacter: save?.pet.characterId ?? 'egg-01',
          partnerCharacter: save?.partner?.characterId ?? null,
          ready: save?.pet.stage === 'adult',
        };
      case 'minigame':
        return minigame === null
          ? { kind: 'play', index: state.gameIndex }
          : { kind: 'minigame', view: minigameView() };
      case 'dead':
        return { kind: 'dead' };
    }
  };

  const isEvolving = (): boolean => evolvingUntil > Date.now();

  const screenForRender = (): LcdScreen =>
    isEvolving() ? { kind: 'evolving', characterId: evolvingCharacter } : lcdScreen();

  const gameConfig = (id: MinigameId) =>
    deps.minigames.find((minigameConfig) => minigameConfig.id === id);

  const currentGameConfig = () => deps.minigames[state.gameIndex] ?? deps.minigames[0];

  const markerPosition = (runtime: MinigameRuntime): number => {
    const elapsed = Date.now() - runtime.startedAt;
    const cycle = (elapsed / 12) % 200;
    return 100 - Math.abs(cycle - 100);
  };

  const minigameView = (): MinigameView => {
    const runtime = minigame;
    if (runtime === null) {
      return { id: 'guess', phase: 'intro', round: 1, rounds: 5, wins: 0 };
    }
    const config = gameConfig(runtime.id);
    return {
      id: runtime.id,
      phase: runtime.phase,
      round: runtime.round + 1,
      rounds: config?.rounds ?? 5,
      wins: runtime.wins,
      choice: runtime.choice ?? undefined,
      correct: runtime.correct ?? undefined,
      marker: runtime.id === 'catch' ? markerPosition(runtime) : undefined,
      lastWin: runtime.lastWin ?? undefined,
    };
  };

  const hintText = (): string => {
    if (save === null) {
      return message;
    }
    if (readOnly) {
      return t('ui.readOnly');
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
        if (save.pet.activity === 'sleeping') {
          const label = save.pet.lightsOff ? t('ui.sleepingDark') : t('ui.sleeping');
          return `${label} · ${t('ui.hintPet')}`;
        }
        return save.pet.lightsOff ? `${t('ui.lightsOff')} · ${t('ui.hintPet')}` : t('ui.hintPet');
      case 'menu':
        return `${t(`menu.${menuItemAt(state)}`)} · ${t('ui.hintMenu')}`;
      case 'food': {
        const food = container.foods[state.foodIndex];
        return `${food === undefined ? '' : t(`food.${food.id}`)} · ${t('ui.hintFood')}`;
      }
      case 'status':
        return recordsHint();
      case 'play': {
        const config = currentGameConfig();
        return `${config === undefined ? '' : t(config.nameKey)} · ${t('ui.hintPlay')}`;
      }
      case 'settings': {
        const keys = [
          'settings.sound',
          'settings.export',
          'settings.import',
          'settings.language',
          'settings.notifications',
        ] as const;
        const key = keys[state.settingsIndex] ?? 'settings.sound';
        return `${t(key)} · ${t('ui.hintSettings')}`;
      }
      case 'connection': {
        if (save.pet.stage !== 'adult') {
          return `${t('ui.connectionNotAdult')} · ${t('ui.hintConnection')}`;
        }
        const partner = save.partner;
        return partner === null
          ? `${t('ui.connectionEmpty')} · ${t('ui.hintConnection')}`
          : `${t('ui.connectionPartner', {
              character: t(`char.${partner.characterId}`),
            })} · ${t('ui.hintConnection')}`;
      }
      case 'minigame': {
        if (minigame === null) {
          return t('ui.hintPlay');
        }
        const config = gameConfig(minigame.id);
        const name = config === undefined ? '' : t(config.nameKey);
        if (minigame.phase === 'intro') {
          return `${name} · ${t('minigame.start')}`;
        }
        if (minigame.phase === 'play') {
          return `${name} · ${minigame.id === 'guess' ? t('ui.hintMinigame') : t('ui.hintCatch')}`;
        }
        if (minigame.phase === 'reveal') {
          return `${name} · ${t('minigame.wins', { wins: minigame.wins })}`;
        }
        return `${name} · ${t('minigame.result', {
          wins: minigame.wins,
          rounds: config?.rounds ?? 5,
        })} · ${t('minigame.claim')}`;
      }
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
      reducedMotion,
      scale,
    });

    hint.textContent = hintText();
    const characterName = t(`char.${save.pet.characterId}`);
    const petLabel =
      save.pet.stage === 'egg'
        ? characterName
        : [
            characterName,
            `${t('status.age')} ${t('status.days', { days: days() })}`,
            `${t('status.hunger')} ${save.pet.hunger}/4`,
            `${t('status.happiness')} ${save.pet.happiness}/4`,
            `${t('status.weight')} ${save.pet.weight}`,
            `${t('status.discipline')} ${save.pet.discipline}%`,
            save.pet.sick ? t('ui.sick') : '',
            save.pet.activity === 'sleeping' ? t('ui.sleeping') : '',
          ]
            .filter((part) => part.length > 0)
            .join(', ');
    canvas.setAttribute('aria-label', petLabel);

    const body = document.body;
    body.dataset['screen'] = screen.kind;
    body.dataset['stage'] = save.pet.stage;
    body.dataset['character'] = save.pet.characterId;
    body.dataset['page'] = String(state.recordsPage);
    body.dataset['readonly'] = readOnly ? 'true' : 'false';
    body.dataset['locale'] = container.translator.locale;
    body.dataset['scale'] = String(scale);
    body.dataset['lights'] = save.pet.lightsOff ? 'off' : 'on';
    body.dataset['activity'] = save.pet.activity;

    if (screen.kind === 'minigame') {
      body.dataset['game'] = screen.view.id;
      body.dataset['phase'] = screen.view.phase;
    } else {
      delete body.dataset['game'];
      delete body.dataset['phase'];
    }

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
    const previousNeedsAttention = save !== null && needsAttention(save.pet);
    save = next;

    if (previousStage !== null && previousStage !== next.pet.stage) {
      if (next.pet.stage === 'dead') {
        container.audio.play('death');
      } else {
        evolvingCharacter = next.pet.characterId;
        evolvingUntil = Date.now() + 1600;
        container.audio.play('evolve');
      }
    }

    if (
      notificationsEnabled &&
      !previousNeedsAttention &&
      needsAttention(next.pet) &&
      document.hidden
    ) {
      notifyAttention();
    }
  };

  const execute = async (
    command: Promise<Result<Save, DomainError>>,
    sound: SoundId = 'select',
  ): Promise<void> => {
    const result = await command;
    if (result.ok) {
      applySave(result.value);
      message = '';
      container.audio.play(sound);
    } else {
      message = errorText(result.error);
      container.audio.play('sad');
    }
    state = { ...state, screen: 'pet' };
    render();
  };

  const toggleLightsFlow = async (): Promise<void> => {
    const result = await toggleLights(deps)();
    if (result.ok) {
      applySave(result.value);
      message = t(result.value.pet.lightsOff ? 'ui.lightsOff' : 'ui.lightsOn');
      container.audio.play('select');
    } else {
      message = errorText(result.error);
      container.audio.play('sad');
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
    if (item === 'play') {
      if (container.pack.flags.minigames) {
        state = { ...state, screen: 'play' };
        container.audio.play('select');
        render();
        return;
      }
      await execute(playWithPet(deps)(), 'happy');
      return;
    }
    if (item === 'status') {
      state = { ...state, screen: 'status' };
      render();
      return;
    }
    if (item === 'settings') {
      state = { ...state, screen: 'settings' };
      container.audio.play('select');
      render();
      return;
    }
    if (item === 'connection') {
      state = { ...state, screen: 'connection' };
      container.audio.play('select');
      render();
      return;
    }

    switch (item) {
      case 'lights':
        await toggleLightsFlow();
        break;
      case 'medicine':
        await execute(giveMedicine(deps)(), 'happy');
        break;
      case 'clean':
        await execute(cleanPoop(deps)(), 'poop');
        break;
      case 'scold':
        await execute(scoldPet(deps)(), 'cancel');
        break;
    }
  };

  const eat = async (): Promise<void> => {
    const food = container.foods[state.foodIndex];
    if (food === undefined) {
      return;
    }
    await execute(feedPet(deps)(food), 'eat');
  };

  const startMinigame = (): void => {
    const config = currentGameConfig();
    if (config === undefined || save === null) {
      return;
    }

    const day = Math.floor(save.pet.ageMinutes / (24 * 60));
    const plays = save.minigames.day === day ? save.minigames.plays : { guess: 0, catch: 0 };
    if ((plays[config.id] ?? 0) >= config.dailyCap) {
      message = t('minigame.cap');
      render();
      return;
    }

    minigame = {
      id: config.id,
      phase: 'intro',
      round: 0,
      wins: 0,
      choice: null,
      correct: null,
      lastWin: null,
      startedAt: Date.now(),
      revealUntil: 0,
    };
    state = { ...state, screen: 'minigame' };
    container.audio.play('select');
    render();
  };

  const startRound = (): void => {
    if (minigame === null) {
      return;
    }
    minigame = {
      ...minigame,
      phase: 'play',
      choice: null,
      correct: null,
      lastWin: null,
      startedAt: Date.now(),
    };
    render();
  };

  const advanceMinigame = (rounds: number): void => {
    if (minigame === null || minigame.phase !== 'reveal') {
      return;
    }

    if (minigame.round + 1 >= rounds) {
      minigame = { ...minigame, phase: 'result' };
    } else {
      minigame = {
        ...minigame,
        phase: 'play',
        round: minigame.round + 1,
        choice: null,
        correct: null,
        lastWin: null,
        startedAt: Date.now(),
      };
    }
    render();
  };

  const resolveGuess = (side: 'left' | 'right'): void => {
    if (minigame === null) {
      return;
    }
    const config = gameConfig(minigame.id);
    if (config === undefined) {
      return;
    }

    const correct = deps.random.next() < 0.5 ? 'left' : 'right';
    const won = side === correct;

    minigame = {
      ...minigame,
      phase: 'reveal',
      choice: side,
      correct,
      lastWin: won,
      wins: minigame.wins + (won ? 1 : 0),
      revealUntil: Date.now() + 700,
    };

    container.audio.play(won ? 'happy' : 'sad');
    container.haptics.vibrate(won ? 20 : 40);
    render();
    window.setTimeout(() => advanceMinigame(config.rounds), 750);
  };

  const resolveCatch = (): void => {
    if (minigame === null) {
      return;
    }
    const config = gameConfig(minigame.id);
    if (config === undefined) {
      return;
    }

    const marker = markerPosition(minigame);
    const won = marker >= 38 && marker <= 62;

    minigame = {
      ...minigame,
      phase: 'reveal',
      lastWin: won,
      wins: minigame.wins + (won ? 1 : 0),
      revealUntil: Date.now() + 600,
    };

    container.audio.play(won ? 'happy' : 'sad');
    container.haptics.vibrate(won ? 20 : 40);
    render();
    window.setTimeout(() => advanceMinigame(config.rounds), 650);
  };

  const exitMinigame = (): void => {
    minigame = null;
    state = { ...state, screen: 'play' };
    render();
  };

  const claimMinigame = async (): Promise<void> => {
    if (minigame === null) {
      return;
    }

    const result = await finishMinigame(deps)({ id: minigame.id, wins: minigame.wins });
    if (result.ok) {
      applySave(result.value);
      message = '';
      container.audio.play('happy');
    } else {
      message = errorText(result.error);
      container.audio.play('sad');
    }
    minigame = null;
    state = { ...state, screen: 'pet' };
    render();
  };

  const selectSettings = async (): Promise<void> => {
    if (state.settingsIndex === 0) {
      muted = !muted;
      container.audio.setMuted(muted);
      message = t(muted ? 'ui.soundOff' : 'ui.soundOn');
      render();
      return;
    }

    if (state.settingsIndex === 1) {
      const result = await exportSaveUseCase(deps, exportSaveCode)();
      if (!result.ok) {
        message = errorText(result.error);
        render();
        return;
      }

      try {
        await navigator.clipboard.writeText(result.value);
        message = t('settings.exported');
      } catch {
        window.prompt(t('settings.exportPrompt'), result.value);
        message = '';
      }
      render();
      return;
    }

    if (state.settingsIndex === 2) {
      const code = window.prompt(t('settings.importPrompt'));
      if (code === null || code.trim().length === 0) {
        return;
      }

      const result = await importSaveUseCase(deps, importSaveCode)(code);
      if (result.ok) {
        window.location.reload();
        return;
      }

      message =
        result.error.code === 'INVALID_SAVE' ? t('settings.importError') : errorText(result.error);
      render();
      return;
    }

    if (state.settingsIndex === 3) {
      const nextLocale = container.translator.locale === 'es' ? 'en' : 'es';
      try {
        localStorage.setItem('flicky:locale', nextLocale);
      } catch {
        // sin almacenamiento: el idioma vuelve al del navegador al recargar
      }
      window.location.reload();
      return;
    }

    const permission = container.notifier.permission();
    if (permission === 'granted') {
      notificationsEnabled = !notificationsEnabled;
      persistNotifications(notificationsEnabled);
      message = t(notificationsEnabled ? 'ui.notificationsOn' : 'ui.notificationsOff');
    } else {
      const result = await container.notifier.requestPermission();
      notificationsEnabled = result === 'granted';
      persistNotifications(notificationsEnabled);
      message = t(result === 'granted' ? 'ui.notificationsOn' : 'ui.notificationsDenied');
    }
    render();
  };

  const connectPartnerFlow = async (): Promise<void> => {
    if (save === null) {
      return;
    }
    if (save.pet.stage !== 'adult') {
      message = t('ui.connectionNotAdult');
      render();
      return;
    }

    const code = window.prompt(t('ui.connectionPrompt'));
    if (code === null || code.trim().length === 0) {
      return;
    }

    const result = await connectPartner(deps, importSaveCode)(code);
    if (result.ok) {
      applySave(result.value);
      const partner = result.value.partner;
      message =
        partner === null
          ? ''
          : t('ui.connectionSuccess', { character: t(`char.${partner.characterId}`) });
      container.audio.play('happy');
    } else {
      message = errorText(result.error);
      container.audio.play('sad');
    }
    render();
  };

  const handleKey = async (key: Key): Promise<void> => {
    message = '';

    if (readOnly) {
      return;
    }

    if (save !== null && save.pet.stage === 'dead') {
      if (key === 'B') {
        const result = await startNewGeneration(deps)();
        if (result.ok) {
          applySave(result.value);
          state = initialState;
          deps.log.clear();
          const [first, second] = result.value.lineage;
          message =
            first !== undefined && second !== undefined
              ? t('ui.breed', { a: t(`char.${first}`), b: t(`char.${second}`) })
              : '';
        } else {
          message = errorText(result.error);
        }
        render();
      }
      return;
    }

    if (state.screen === 'minigame') {
      if (minigame === null) {
        state = { ...state, screen: 'play' };
        render();
        return;
      }

      if (minigame.phase === 'intro') {
        if (key === 'B') {
          startRound();
        } else if (key === 'C') {
          exitMinigame();
        }
        return;
      }

      if (minigame.phase === 'play') {
        if (minigame.id === 'guess') {
          if (key === 'A') {
            resolveGuess('left');
          } else if (key === 'C') {
            resolveGuess('right');
          }
        } else if (key === 'B') {
          resolveCatch();
        }
        return;
      }

      if (minigame.phase === 'result') {
        if (key === 'B') {
          await claimMinigame();
        } else if (key === 'C') {
          exitMinigame();
        }
        return;
      }

      return;
    }

    if (key === 'A') {
      container.audio.play('select');
      state = pressA(state, container.foods.length);
      render();
      return;
    }
    if (key === 'C') {
      container.audio.play('cancel');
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
      case 'play':
        startMinigame();
        break;
      case 'settings':
        await selectSettings();
        break;
      case 'connection':
        await connectPartnerFlow();
        break;
      case 'pet':
      case 'dead':
        break;
    }
  };

  const refresh = async (): Promise<void> => {
    if (readOnly || save === null || save.pet.stage === 'dead') {
      return;
    }
    if (document.hidden && !notificationsEnabled) {
      return;
    }

    if (isClockBehind(deps.clock.now(), save.lastTick)) {
      message = t('ui.clockWarning');
      render();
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

  const lock = await container.lock.acquire();
  if (!lock.ok) {
    if (lock.error.code === 'HELD') {
      readOnly = true;
      message = t('ui.readOnly');
    }
  } else {
    releaseLock = lock.value;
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
  } else if (isClockBehind(deps.clock.now(), loaded.value.lastTick)) {
    save = loaded.value;
    message = t('ui.clockWarning');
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
    if (document.hidden && save !== null && notificationsEnabled && needsAttention(save.pet)) {
      notifyAttention();
    }
    void refresh();
  });
  window.addEventListener('pagehide', () => {
    void refresh();
    releaseLock?.();
  });

  const loop = (): void => {
    frame += 1;
    render();
    window.requestAnimationFrame(loop);
  };

  render();
  window.requestAnimationFrame(loop);
};
