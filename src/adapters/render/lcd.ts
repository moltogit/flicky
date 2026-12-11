import type { Save } from '../../core/model/save';
import { toViewModel } from '../../application/view-model';
import { ACHIEVEMENT_IDS } from '../../core/rules/achievements';
import { careScorePercent } from '../../core/rules/scoring';
import { ART_SIZE, getCharacterArt } from './character-art';
import { bobY, isBlinking, walkAmplitude, wanderX, type Mood } from './motion';

export const LCD_WIDTH = 64;
export const LCD_HEIGHT = 48;

export interface LcdPalette {
  readonly background: string;
  readonly ink: string;
  readonly mid: string;
  readonly light: string;
}

export type MinigamePhase = 'intro' | 'play' | 'reveal' | 'result';

export interface MinigameView {
  readonly id: 'guess' | 'catch';
  readonly phase: MinigamePhase;
  readonly round: number;
  readonly rounds: number;
  readonly wins: number;
  readonly choice?: 'left' | 'right' | undefined;
  readonly correct?: 'left' | 'right' | undefined;
  readonly marker?: number | undefined;
  readonly lastWin?: boolean | undefined;
}

export type LcdScreen =
  | { readonly kind: 'pet' }
  | { readonly kind: 'menu'; readonly index: number; readonly lightsOff: boolean }
  | { readonly kind: 'food'; readonly index: number; readonly count: number }
  | { readonly kind: 'records'; readonly page: number }
  | { readonly kind: 'play'; readonly index: number }
  | { readonly kind: 'settings'; readonly index: number }
  | {
      readonly kind: 'connection';
      readonly ownCharacter: string;
      readonly partnerCharacter: string | null;
      readonly ready: boolean;
    }
  | { readonly kind: 'minigame'; readonly view: MinigameView }
  | { readonly kind: 'evolving'; readonly characterId: string }
  | { readonly kind: 'dead' };

export interface LcdState {
  readonly save: Save;
  readonly screen: LcdScreen;
  readonly frame: number;
  readonly palette: LcdPalette;
  readonly characters: readonly string[];
  readonly reducedMotion: boolean;
  readonly scale: number;
}

type Ctx = CanvasRenderingContext2D;

const rect = (ctx: Ctx, x: number, y: number, w: number, h: number, color: string): void => {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
};

const drawMap = (
  ctx: Ctx,
  map: readonly string[],
  x: number,
  y: number,
  color: string,
  scale = 1,
): void => {
  for (let row = 0; row < map.length; row += 1) {
    const line = map[row] ?? '';
    for (let column = 0; column < line.length; column += 1) {
      if (line[column] === '#') {
        rect(ctx, x + column * scale, y + row * scale, scale, scale, color);
      }
    }
  }
};

const ICONS = {
  heartFull: ['.#.#.', '#####', '#####', '.###.', '..#..'],
  heartEmpty: ['.#.#.', '#.#.#', '#...#', '.#.#.', '..#..'],
  poop: ['..#..', '.###.', '#####', '#####', '.###.'],
  alert: ['..#..', '..#..', '..#..', '.....', '..#..'],
  skull: ['.###.', '#.#.#', '#####', '#.#.#', '.###.'],
  sleep: ['####.', '..#..', '.#...', '####.', '.....'],
  scale: ['..#..', '.###.', '##.##', '.###.', '..#..'],
  egg: ['..#..', '.###.', '#####', '#####', '.###.'],
  bowl: ['.......', '.#...#.', '.#####.', '#######', '.#####.', '..###..', '.......'],
  candy: ['.......', '#.....#', '##.#.##', '.#####.', '##.#.##', '#.....#', '.......'],
  bulb: ['...#...', '..###..', '.#####.', '..###..', '...#...', '..#.#..', '.......'],
  ball: ['..###..', '.#...#.', '#..#..#', '#.#.#.#', '#..#..#', '.#...#.', '..###..'],
  cross: ['...#...', '...#...', '.#####.', '.#####.', '...#...', '...#...', '.......'],
  broom: ['.....#.', '....#..', '...#...', '..##...', '.#####.', '#######', '.#####.'],
  shout: ['#####..', '#...#..', '#.#.#..', '#...#..', '##.##..', '.......', '.......'],
  gear: ['..#.#..', '.#####.', '##...##', '#..#..#', '##...##', '.#####.', '..#.#..'],
  star: ['...#...', '..###..', '#######', '.#####.', '..###..', '.#.#.#.', '.......'],
  trophy: ['#######', '#.....#', '.#####.', '..###..', '..###..', '.#####.', '.......'],
  arrowLeft: ['...#...', '..##...', '.#####.', '#######', '.#####.', '..##...', '...#...'],
  arrowRight: ['...#...', '...##..', '.#####.', '#######', '.#####.', '...##..', '...#...'],
  speaker: ['...#...', '..##...', '.####..', '.#####.', '.####..', '..##...', '...#...'],
  download: ['...#...', '...#...', '...#...', '.#####.', '..###..', '...#...', '.......'],
  upload: ['...#...', '..###..', '.#####.', '...#...', '...#...', '...#...', '.......'],
  globe: ['..###..', '.#...#.', '#..#..#', '#######', '#..#..#', '.#...#.', '..###..'],
  bell: ['..###..', '.#####.', '#######', '#######', '.#####.', '...#...', '..###..'],
  moon: ['..###', '.##..', '##...', '##...', '.###.'],
  link: ['.##.##.', '#..#..#', '#..#..#', '#..#..#', '.##.##.', '.......', '.......'],
} as const;

const MENU_ICONS = [
  ICONS.bowl,
  ICONS.bulb,
  ICONS.ball,
  ICONS.cross,
  ICONS.broom,
  ICONS.shout,
  ICONS.heartFull,
  ICONS.gear,
  ICONS.link,
] as const;

const DIGITS: readonly (readonly string[])[] = [
  ['###', '#.#', '#.#', '#.#', '###'],
  ['..#', '..#', '..#', '..#', '..#'],
  ['###', '..#', '###', '#..', '###'],
  ['###', '..#', '###', '..#', '###'],
  ['#.#', '#.#', '###', '..#', '..#'],
  ['###', '#..', '###', '..#', '###'],
  ['###', '#..', '###', '#.#', '###'],
  ['###', '..#', '..#', '..#', '..#'],
  ['###', '#.#', '###', '#.#', '###'],
  ['###', '#.#', '###', '..#', '###'],
];

const drawNumber = (
  ctx: Ctx,
  value: number,
  x: number,
  y: number,
  digits: number,
  color: string,
): void => {
  const text = Math.max(0, Math.floor(value)).toString().padStart(digits, '0').slice(-digits);
  for (let index = 0; index < text.length; index += 1) {
    const digit = Number(text[index] ?? '0');
    const map = DIGITS[digit];
    if (map !== undefined) {
      drawMap(ctx, map, x + index * 4, y, color);
    }
  }
};

const drawEye = (
  ctx: Ctx,
  x: number,
  y: number,
  mood: Mood,
  blink: boolean,
  palette: LcdPalette,
): void => {
  const white = palette.background;

  if (mood === 'sick' || mood === 'dead') {
    rect(ctx, x - 1, y, 1, 1, white);
    rect(ctx, x + 1, y, 1, 1, white);
    rect(ctx, x, y + 1, 1, 1, white);
    rect(ctx, x - 1, y + 2, 1, 1, white);
    rect(ctx, x + 1, y + 2, 1, 1, white);
    return;
  }

  if (blink || mood === 'sleep') {
    rect(ctx, x - 1, y + 1, 3, 1, white);
    return;
  }

  if (mood === 'happy') {
    rect(ctx, x - 1, y, 1, 1, white);
    rect(ctx, x, y + 1, 1, 1, white);
    rect(ctx, x + 1, y, 1, 1, white);
    return;
  }

  rect(ctx, x - 1, y, 2, 2, white);
  rect(ctx, x, y + 1, 1, 1, palette.ink);
};

const drawFace = (
  ctx: Ctx,
  eyes: readonly { readonly x: number; readonly y: number }[],
  mood: Mood,
  frame: number,
  palette: LcdPalette,
): void => {
  const blink = isBlinking(frame, mood);

  for (const eye of eyes) {
    drawEye(ctx, eye.x, eye.y, mood, blink, palette);
  }

  if (eyes.length < 2 || mood === 'sick' || mood === 'dead') {
    return;
  }

  const left = eyes[0];
  const right = eyes[1];
  if (left === undefined || right === undefined) {
    return;
  }

  const center = Math.round((left.x + right.x) / 2);
  const mouthY = left.y + 4;
  const white = palette.background;

  if (mood === 'happy') {
    rect(ctx, center - 2, mouthY, 1, 1, white);
    rect(ctx, center - 1, mouthY + 1, 3, 1, white);
    rect(ctx, center + 2, mouthY, 1, 1, white);
    return;
  }

  if (mood === 'sad') {
    rect(ctx, center - 2, mouthY + 1, 1, 1, white);
    rect(ctx, center - 1, mouthY, 3, 1, white);
    rect(ctx, center + 2, mouthY + 1, 1, 1, white);
    return;
  }

  rect(ctx, center - 1, mouthY + 1, 3, 1, white);
};

const drawCharacter = (
  ctx: Ctx,
  characterId: string,
  mood: Mood,
  frame: number,
  x: number,
  y: number,
  palette: LcdPalette,
): void => {
  const art = getCharacterArt(characterId);
  if (art.length === 0) {
    return;
  }

  const bob = bobY(frame, mood);
  const top = y + bob;
  const eyes: { x: number; y: number }[] = [];

  for (let row = 0; row < art.length; row += 1) {
    const line = art[row] ?? '';
    for (let column = 0; column < Math.min(line.length, ART_SIZE); column += 1) {
      const cell = line[column];
      if (cell === '#') {
        rect(ctx, x + column, top + row, 1, 1, palette.ink);
      } else if (cell === 'o') {
        rect(ctx, x + column, top + row, 1, 1, palette.mid);
      } else if (cell === 'b') {
        rect(ctx, x + column, top + row, 1, 1, palette.light);
      } else if (cell === 'e') {
        eyes.push({ x: x + column, y: top + row });
      }
    }
  }

  drawFace(ctx, eyes, mood, frame, palette);

  if (mood === 'sick') {
    rect(ctx, x + 13, top + 1, 1, 2, palette.light);
  }

  if (mood === 'sleep') {
    const drift = frame % 32 < 16 ? 0 : -1;
    drawMap(ctx, ICONS.sleep, x + 13, top - 6 + drift, palette.mid);
  }
};

const drawStatusBar = (ctx: Ctx, save: Save, palette: LcdPalette): void => {
  const vm = toViewModel(save.pet);

  for (let index = 0; index < vm.hungerMax; index += 1) {
    drawMap(
      ctx,
      index < vm.hunger ? ICONS.heartFull : ICONS.heartEmpty,
      2 + index * 6,
      1,
      palette.ink,
    );
  }
  for (let index = 0; index < vm.happinessMax; index += 1) {
    drawMap(
      ctx,
      index < vm.happiness ? ICONS.heartFull : ICONS.heartEmpty,
      33 + index * 6,
      1,
      palette.ink,
    );
  }
};

const drawSelection = (
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  palette: LcdPalette,
  frame: number,
): void => {
  if (frame % 32 < 22) {
    rect(ctx, x, y, w, 1, palette.mid);
    rect(ctx, x, y + h - 1, w, 1, palette.mid);
    rect(ctx, x, y, 1, h, palette.mid);
    rect(ctx, x + w - 1, y, 1, h, palette.mid);
  }
};

const drawBlockCircle = (
  ctx: Ctx,
  centerX: number,
  centerY: number,
  radius: number,
  color: string,
): void => {
  for (let dy = -radius; dy <= radius; dy += 1) {
    const width = Math.round(2 * Math.sqrt(Math.max(0, radius * radius - dy * dy)));
    if (width > 0) {
      rect(ctx, centerX - Math.round(width / 2), centerY + dy, width, 1, color);
    }
  }
};

const drawSceneBackground = (
  ctx: Ctx,
  scale: number,
  palette: LcdPalette,
  lightsOff: boolean,
): void => {
  switch (scale) {
    case 0:
      drawBlockCircle(ctx, 12, 12, 9, palette.mid);
      drawBlockCircle(ctx, 52, 10, 7, palette.mid);
      drawBlockCircle(ctx, 50, 40, 10, palette.mid);
      drawBlockCircle(ctx, 12, 12, 5, palette.light);
      drawBlockCircle(ctx, 51, 40, 5, palette.light);
      break;
    case 2:
      rect(ctx, 0, 28, 14, 14, palette.mid);
      rect(ctx, 16, 22, 10, 20, palette.mid);
      rect(ctx, 48, 26, 16, 16, palette.mid);
      rect(ctx, 2, 30, 2, 2, palette.light);
      rect(ctx, 7, 30, 2, 2, palette.light);
      rect(ctx, 19, 25, 2, 2, palette.light);
      rect(ctx, 22, 30, 2, 2, palette.light);
      rect(ctx, 51, 29, 2, 2, palette.light);
      rect(ctx, 56, 29, 2, 2, palette.light);
      break;
    case 3: {
      const stars = [
        [4, 6],
        [10, 14],
        [18, 4],
        [26, 10],
        [38, 5],
        [46, 12],
        [58, 8],
        [14, 24],
        [50, 20],
      ] as const;
      for (const [x, y] of stars) {
        rect(ctx, x, y, 1, 1, palette.light);
      }
      drawBlockCircle(ctx, 54, 47, 19, palette.mid);
      rect(ctx, 24, 34, 34, 1, palette.light);
      break;
    }
    case 1:
    default: {
      const frame = lightsOff ? palette.ink : palette.mid;
      const pane = lightsOff ? palette.mid : palette.light;
      rect(ctx, 6, 8, 15, 10, pane);
      rect(ctx, 6, 8, 15, 1, frame);
      rect(ctx, 6, 17, 15, 1, frame);
      rect(ctx, 6, 8, 1, 10, frame);
      rect(ctx, 20, 8, 1, 10, frame);
      rect(ctx, 13, 8, 1, 10, frame);
      rect(ctx, 6, 13, 15, 1, frame);
      rect(ctx, 50, 36, 8, 4, palette.mid);
      rect(ctx, 52, 30, 2, 6, palette.mid);
      rect(ctx, 49, 28, 5, 3, palette.mid);
      rect(ctx, 54, 26, 4, 3, palette.mid);
      break;
    }
  }
};

const renderPet = (
  ctx: Ctx,
  save: Save,
  frame: number,
  palette: LcdPalette,
  scale: number,
): void => {
  const pet = save.pet;
  const vm = toViewModel(pet);

  drawSceneBackground(ctx, scale, palette, pet.lightsOff);

  if (pet.lightsOff) {
    ctx.save();
    ctx.globalAlpha = 0.22;
    rect(ctx, 0, 0, LCD_WIDTH, LCD_HEIGHT, palette.ink);
    ctx.restore();
  }

  drawStatusBar(ctx, save, palette);

  if (pet.lightsOff) {
    drawMap(ctx, ICONS.moon, 58, 1, palette.ink);
  }

  if (scale !== 3) {
    rect(ctx, 0, 41, LCD_WIDTH, 1, palette.mid);
  }

  const mood: 'idle' | 'happy' | 'sad' | 'sleep' | 'sick' | 'dead' =
    pet.stage === 'dead'
      ? 'dead'
      : pet.activity === 'sleeping'
        ? 'sleep'
        : pet.sick
          ? 'sick'
          : pet.happiness <= 1 || pet.hunger === 0
            ? 'sad'
            : pet.happiness >= 3
              ? 'happy'
              : 'idle';

  const walk = wanderX(frame, walkAmplitude(scale, mood));

  if (scale === 0) {
    ctx.save();
    ctx.translate(16 + walk, 8);
    ctx.scale(2, 2);
    drawCharacter(ctx, pet.characterId, mood, frame, 0, 0, palette);
    ctx.restore();
  } else {
    const position =
      scale === 2 ? { x: 42, y: 24 } : scale === 3 ? { x: 30, y: 24 } : { x: 24, y: 24 };
    drawCharacter(ctx, pet.characterId, mood, frame, position.x + walk, position.y, palette);
  }

  for (let index = 0; index < pet.poop; index += 1) {
    drawMap(ctx, ICONS.poop, 3 + index * 6, 42, palette.ink);
  }

  if (vm.needsAttention && pet.stage !== 'dead' && frame % 32 < 20) {
    drawMap(ctx, ICONS.alert, 56, 42, palette.ink);
  }

  if (pet.sick && pet.stage !== 'dead') {
    drawMap(ctx, ICONS.skull, 57, 8, palette.ink);
  }
};

const renderMenu = (
  ctx: Ctx,
  screen: { kind: 'menu'; index: number; lightsOff: boolean },
  frame: number,
  palette: LcdPalette,
): void => {
  for (let index = 0; index < MENU_ICONS.length; index += 1) {
    const column = index % 3;
    const row = Math.floor(index / 3);
    const cellX = column * 21 + 1;
    const cellY = row * 16;
    const color = index === 1 && screen.lightsOff ? palette.mid : palette.ink;

    drawMap(ctx, MENU_ICONS[index] ?? ICONS.bowl, cellX + 3, cellY + 1, color, 2);
    if (index === screen.index) {
      drawSelection(ctx, cellX, cellY, 20, 16, palette, frame);
    }
  }
};

const renderFood = (
  ctx: Ctx,
  screen: { kind: 'food'; index: number; count: number },
  frame: number,
  palette: LcdPalette,
): void => {
  const icons = [ICONS.bowl, ICONS.candy] as const;

  for (let index = 0; index < Math.min(2, screen.count); index += 1) {
    const x = 10 + index * 26;
    drawMap(ctx, icons[index] ?? ICONS.bowl, x, 14, palette.ink, 2);
    if (index === screen.index) {
      drawSelection(ctx, x - 3, 10, 20, 22, palette, frame);
    }
  }

  rect(ctx, 16, 38, 32, 1, palette.mid);
};

const renderStatusPage = (ctx: Ctx, save: Save, palette: LcdPalette): void => {
  const pet = save.pet;
  const days = Math.floor(pet.ageMinutes / (24 * 60));

  drawMap(ctx, ICONS.heartFull, 6, 5, palette.ink);
  drawNumber(ctx, days, 16, 5, 2, palette.ink);

  drawMap(ctx, ICONS.scale, 6, 15, palette.ink);
  drawNumber(ctx, pet.weight, 16, 15, 2, palette.ink);

  const segments = 12;
  const filled = Math.round((pet.discipline / 100) * segments);
  for (let index = 0; index < segments; index += 1) {
    rect(ctx, 6 + index * 4, 26, 3, 4, index < filled ? palette.ink : palette.mid);
  }

  drawMap(ctx, ICONS.egg, 6, 36, palette.ink);
  drawNumber(ctx, pet.generation, 16, 36, 2, palette.ink);
};

const renderHistoryPage = (ctx: Ctx, save: Save, palette: LcdPalette): void => {
  const record = save.history[save.history.length - 1];

  if (record === undefined) {
    drawMap(ctx, ICONS.egg, 27, 16, palette.mid, 2);
    return;
  }

  drawCharacter(ctx, record.characterId, 'idle', 0, 2, 6, palette);

  drawMap(ctx, ICONS.egg, 22, 8, palette.ink);
  drawNumber(ctx, record.generation, 30, 8, 2, palette.ink);

  drawMap(ctx, ICONS.heartFull, 22, 18, palette.ink);
  drawNumber(ctx, record.careScore, 30, 18, 3, palette.ink);

  const causeIcon =
    record.cause === 'sickness'
      ? ICONS.skull
      : record.cause === 'neglect'
        ? ICONS.alert
        : ICONS.heartFull;
  drawMap(ctx, causeIcon, 48, 14, palette.ink);
};

const drawSilhouette = (
  ctx: Ctx,
  characterId: string,
  x: number,
  y: number,
  color: string,
): void => {
  const art = getCharacterArt(characterId);

  for (let row = 0; row < art.length; row += 1) {
    const line = art[row] ?? '';
    for (let column = 0; column < Math.min(line.length, ART_SIZE); column += 1) {
      const cell = line[column];
      if (cell === '#' || cell === 'o' || cell === 'b' || cell === 'e') {
        rect(ctx, x + column, y + row, 1, 1, color);
      }
    }
  }
};

const renderEncyclopediaPage = (
  ctx: Ctx,
  save: Save,
  characters: readonly string[],
  palette: LcdPalette,
): void => {
  const visible = characters.slice(0, 12);

  for (let index = 0; index < visible.length; index += 1) {
    const character = visible[index];
    if (character === undefined) {
      continue;
    }

    const column = index % 4;
    const row = Math.floor(index / 4);
    const x = column * 16;
    const y = row * 16;

    if (save.unlocked.some((id) => id === character)) {
      drawCharacter(ctx, character, 'idle', 0, x, y, palette);
    } else {
      drawSilhouette(ctx, character, x, y, palette.mid);
    }
  }
};

const renderAchievementsPage = (ctx: Ctx, save: Save, palette: LcdPalette): void => {
  for (let index = 0; index < ACHIEVEMENT_IDS.length; index += 1) {
    const id = ACHIEVEMENT_IDS[index];
    if (id === undefined) {
      continue;
    }

    const column = index % 4;
    const row = Math.floor(index / 4);
    const x = 4 + column * 15;
    const y = 6 + row * 22;
    const earned = save.achievements.includes(id);

    drawMap(ctx, ICONS.trophy, x, y, earned ? palette.ink : palette.mid);
  }
};

const renderRecords = (
  ctx: Ctx,
  save: Save,
  page: number,
  characters: readonly string[],
  palette: LcdPalette,
): void => {
  switch (page) {
    case 1:
      renderHistoryPage(ctx, save, palette);
      break;
    case 2:
      renderEncyclopediaPage(ctx, save, characters, palette);
      break;
    case 3:
      renderAchievementsPage(ctx, save, palette);
      break;
    case 0:
    default:
      renderStatusPage(ctx, save, palette);
      break;
  }
};

const renderDead = (ctx: Ctx, save: Save, palette: LcdPalette): void => {
  const ageDays = Math.floor(save.pet.ageMinutes / (24 * 60));
  const care = careScorePercent(save.pet);

  drawMap(ctx, ICONS.skull, 27, 2, palette.ink, 2);
  drawCharacter(ctx, save.pet.characterId, 'dead', 0, 24, 14, palette);

  drawMap(ctx, ICONS.egg, 4, 34, palette.ink);
  drawNumber(ctx, ageDays, 12, 34, 2, palette.ink);

  drawMap(ctx, ICONS.heartFull, 32, 34, palette.ink);
  drawNumber(ctx, care, 40, 34, 3, palette.ink);
};

const renderEvolving = (
  ctx: Ctx,
  characterId: string,
  frame: number,
  palette: LcdPalette,
): void => {
  if (frame % 16 < 10) {
    drawMap(ctx, ICONS.star, 4, 4, palette.mid);
    drawMap(ctx, ICONS.star, 53, 4, palette.mid);
    drawMap(ctx, ICONS.star, 4, 36, palette.mid);
    drawMap(ctx, ICONS.star, 53, 36, palette.mid);
  }

  drawCharacter(ctx, characterId, 'happy', frame, 24, 18, palette);
};

const renderPlaySelect = (ctx: Ctx, index: number, palette: LcdPalette, frame: number): void => {
  const icons = [ICONS.ball, ICONS.candy] as const;

  for (let game = 0; game < icons.length; game += 1) {
    const x = 10 + game * 26;
    drawMap(ctx, icons[game] ?? ICONS.ball, x, 14, palette.ink, 2);
    if (game === index) {
      drawSelection(ctx, x - 3, 10, 20, 22, palette, frame);
    }
  }

  rect(ctx, 16, 38, 32, 1, palette.mid);
};

const renderMinigame = (ctx: Ctx, view: MinigameView, palette: LcdPalette): void => {
  if (view.phase === 'result') {
    drawMap(ctx, ICONS.trophy, 27, 10, palette.ink, 2);
    drawNumber(ctx, view.wins, 24, 32, 1, palette.ink);
    rect(ctx, 31, 32, 1, 5, palette.mid);
    drawNumber(ctx, view.rounds, 34, 32, 1, palette.ink);
    return;
  }

  drawMap(ctx, ICONS.trophy, 2, 2, palette.ink);
  drawNumber(ctx, view.wins, 10, 2, 2, palette.ink);

  const dots = Math.min(view.rounds, 8);
  for (let dot = 0; dot < dots; dot += 1) {
    rect(ctx, 46 + dot * 2, 3, 1, 3, dot < view.round - 1 ? palette.ink : palette.mid);
  }

  if (view.id === 'guess') {
    const boxes: readonly { x: number; side: 'left' | 'right'; icon: readonly string[] }[] = [
      { x: 8, side: 'left', icon: ICONS.arrowLeft },
      { x: 40, side: 'right', icon: ICONS.arrowRight },
    ];

    for (const box of boxes) {
      const selected = view.choice === box.side;
      if (selected) {
        rect(ctx, box.x, 14, 16, 18, palette.mid);
      }
      rect(ctx, box.x, 14, 16, 1, palette.mid);
      rect(ctx, box.x, 31, 16, 1, palette.mid);
      rect(ctx, box.x, 14, 1, 18, palette.mid);
      rect(ctx, box.x + 15, 14, 1, 18, palette.mid);
      drawMap(ctx, box.icon, box.x + 4, 19, selected ? palette.background : palette.ink);

      if (view.phase === 'reveal') {
        if (view.correct === box.side) {
          drawMap(ctx, ICONS.star, box.x + 4, 6, palette.ink);
        } else if (view.choice === box.side) {
          drawMap(ctx, ICONS.alert, box.x + 5, 6, palette.ink);
        }
      }
    }
    return;
  }

  const barX = 6;
  const barY = 28;
  const barW = 52;
  const barH = 6;
  const targetX = barX + Math.round(barW * 0.38);
  const targetW = Math.round(barW * 0.24);
  const marker = Math.max(0, Math.min(100, view.marker ?? 0));
  const markerX = barX + Math.round((barW * marker) / 100);

  rect(ctx, barX, barY, barW, barH, palette.mid);
  rect(ctx, targetX, barY, targetW, barH, palette.ink);
  rect(ctx, markerX - 1, barY - 6, 2, barH + 12, palette.ink);
  drawMap(ctx, ICONS.candy, markerX - 3, 12, palette.ink);

  if (view.phase === 'reveal') {
    drawMap(ctx, view.lastWin === true ? ICONS.star : ICONS.alert, 29, 4, palette.ink);
  }
};

const renderSettings = (ctx: Ctx, index: number, palette: LcdPalette, frame: number): void => {
  const icons = [ICONS.speaker, ICONS.download, ICONS.upload, ICONS.globe, ICONS.bell] as const;

  for (let item = 0; item < icons.length; item += 1) {
    const column = item % 3;
    const row = Math.floor(item / 3);
    const x = 4 + column * 20;
    const y = 6 + row * 22;
    drawMap(ctx, icons[item] ?? ICONS.speaker, x + 1, y + 1, palette.ink, 2);
    if (item === index) {
      drawSelection(ctx, x - 1, y - 1, 18, 18, palette, frame);
    }
  }
};

const renderConnection = (
  ctx: Ctx,
  screen: {
    readonly kind: 'connection';
    readonly ownCharacter: string;
    readonly partnerCharacter: string | null;
    readonly ready: boolean;
  },
  palette: LcdPalette,
): void => {
  drawCharacter(ctx, screen.ownCharacter, 'idle', 0, 4, 16, palette);

  if (screen.partnerCharacter === null) {
    drawSilhouette(ctx, 'pip', 46, 16, palette.mid);
  } else {
    drawCharacter(ctx, screen.partnerCharacter, 'idle', 0, 46, 16, palette);
  }

  drawMap(ctx, ICONS.heartFull, 29, 20, screen.ready ? palette.ink : palette.mid);
  drawMap(ctx, ICONS.link, 2, 2, palette.mid);

  if (!screen.ready) {
    drawMap(ctx, ICONS.alert, 30, 5, palette.mid);
  }
};

export const renderLcd = (ctx: Ctx, state: LcdState): void => {
  ctx.clearRect(0, 0, LCD_WIDTH, LCD_HEIGHT);
  rect(ctx, 0, 0, LCD_WIDTH, LCD_HEIGHT, state.palette.background);
  ctx.imageSmoothingEnabled = false;
  const frame = state.reducedMotion ? 0 : state.frame;

  switch (state.screen.kind) {
    case 'pet':
      renderPet(ctx, state.save, frame, state.palette, state.scale);
      break;
    case 'menu':
      renderMenu(ctx, state.screen, frame, state.palette);
      break;
    case 'food':
      renderFood(ctx, state.screen, frame, state.palette);
      break;
    case 'records':
      renderRecords(ctx, state.save, state.screen.page, state.characters, state.palette);
      break;
    case 'play':
      renderPlaySelect(ctx, state.screen.index, state.palette, frame);
      break;
    case 'settings':
      renderSettings(ctx, state.screen.index, state.palette, frame);
      break;
    case 'connection':
      renderConnection(ctx, state.screen, state.palette);
      break;
    case 'minigame':
      renderMinigame(ctx, state.screen.view, state.palette);
      break;
    case 'evolving':
      renderEvolving(ctx, state.screen.characterId, frame, state.palette);
      break;
    case 'dead':
      renderDead(ctx, state.save, state.palette);
      break;
  }
};
