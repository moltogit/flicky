import '../style.css';
import { createContainer } from './container';

const LCD_WIDTH = 64;
const LCD_HEIGHT = 48;

const canvas = document.querySelector<HTMLCanvasElement>('#lcd');
if (!canvas) {
  throw new Error('No se encontró el canvas #lcd');
}

const context = canvas.getContext('2d');
if (!context) {
  throw new Error('Canvas 2D no disponible');
}
context.imageSmoothingEnabled = false;

const container = createContainer();
const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const startedAt = container.clock.now();

const draw = (): void => {
  const elapsed = container.clock.now() - startedAt;
  const bob = reduceMotion ? 0 : Math.round(Math.sin(elapsed / 350));

  context.fillStyle = '#c9d8b6';
  context.fillRect(0, 0, LCD_WIDTH, LCD_HEIGHT);

  context.fillStyle = '#6f8f6a';
  context.fillRect(0, 38, LCD_WIDTH, LCD_HEIGHT - 38);

  const centerX = LCD_WIDTH / 2;
  const centerY = 24 + bob;

  context.fillStyle = '#0f1a12';
  context.beginPath();
  context.ellipse(centerX, centerY, 10, 13, 0, 0, Math.PI * 2);
  context.fill();

  context.fillStyle = '#c9d8b6';
  context.fillRect(centerX - 5, centerY - 4, 3, 3);
  context.fillRect(centerX + 2, centerY + 2, 2, 2);
  context.fillRect(centerX - 2, centerY + 5, 2, 2);
};

const frame = (): void => {
  draw();
  if (!reduceMotion) {
    requestAnimationFrame(frame);
  }
};

frame();
