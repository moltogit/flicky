import { expect, test } from '@playwright/test';

test('arranca con un huevo y responde a los botones', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Flicky/);
  await expect(page.locator('canvas#lcd')).toBeVisible();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'egg');

  await page.keyboard.press('a');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'menu');

  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'food');

  await page.keyboard.press('c');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'menu');

  await page.keyboard.press('c');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet');
});

test('con debug eclosiona y se puede alimentar', async ({ page }) => {
  await page.goto('/?debug=1');

  await expect(page.locator('#debug')).toBeVisible();
  await page.locator('[data-hours="1"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'baby');

  await page.keyboard.press('a');
  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'food');

  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet');

  const hunger = await page.evaluate(() => {
    const raw = window.localStorage.getItem('flicky:save:v1');
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as { pet?: { hunger?: number; stage?: string } };
    return parsed.pet?.hunger ?? null;
  });

  expect(hunger).not.toBeNull();
});

test('recorre las páginas de registros', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/?debug=1');
  await page.locator('[data-hours="1"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'baby', { timeout: 10_000 });
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet', { timeout: 10_000 });

  await page.keyboard.press('a');
  for (let index = 0; index < 6; index += 1) {
    await page.keyboard.press('a');
  }
  await page.keyboard.press('b');

  await expect(page.locator('body')).toHaveAttribute('data-screen', 'records');
  await expect(page.locator('body')).toHaveAttribute('data-page', '0');

  await page.keyboard.press('a');
  await expect(page.locator('body')).toHaveAttribute('data-page', '1');

  await page.keyboard.press('a');
  await expect(page.locator('body')).toHaveAttribute('data-page', '2');

  await page.keyboard.press('a');
  await expect(page.locator('body')).toHaveAttribute('data-page', '3');

  await page.keyboard.press('a');
  await expect(page.locator('body')).toHaveAttribute('data-page', '0');

  await page.keyboard.press('c');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet');
});

test('juega un minijuego completo y cobra la recompensa', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/?debug=1');
  await page.locator('[data-hours="1"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'baby', { timeout: 10_000 });
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet', { timeout: 10_000 });

  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'play');

  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'minigame');
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'intro');

  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-phase', 'play');

  for (let round = 0; round < 5; round += 1) {
    await expect(page.locator('body')).toHaveAttribute('data-phase', 'play');
    await page.keyboard.press('a');
    await expect(page.locator('body')).toHaveAttribute('data-phase', 'reveal');
  }

  await expect(page.locator('body')).toHaveAttribute('data-phase', 'result', { timeout: 5_000 });
  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet');

  const progress = await page.evaluate(() => {
    const raw = window.localStorage.getItem('flicky:save:v1');
    if (raw === null) return null;
    const parsed = JSON.parse(raw) as {
      stats?: { games?: number };
      minigames?: { plays?: { guess?: number } };
    };
    return { games: parsed.stats?.games ?? 0, guess: parsed.minigames?.plays?.guess ?? 0 };
  });

  expect(progress).not.toBeNull();
  expect(progress?.games).toBe(1);
  expect(progress?.guess).toBe(1);
});

test('la segunda pestaña entra en modo solo lectura', async ({ page, context }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-readonly', 'false', {
    timeout: 10_000,
  });

  const second = await context.newPage();
  await second.goto('/');
  await expect(second.locator('body')).toHaveAttribute('data-readonly', 'true', {
    timeout: 10_000,
  });

  await second.close();
});

test('funciona offline tras registrar el service worker', async ({ page, context }) => {
  await page.goto('/');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  await page.reload();
  await expect(page.locator('canvas#lcd')).toBeVisible();

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('canvas#lcd')).toBeVisible();

  await context.setOffline(false);
});

test('cambia el idioma desde ajustes', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-locale', 'en');

  await page.keyboard.press('a');
  for (let index = 0; index < 7; index += 1) {
    await page.keyboard.press('a');
  }
  await page.keyboard.press('b');
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'settings');

  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('b');

  await expect(page.locator('body')).toHaveAttribute('data-locale', 'es', { timeout: 10_000 });
  await expect(page.locator('#hint')).toContainText('A: menú');
});

test('abre Connection y explica que hace falta ser adulto', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/');

  await page.keyboard.press('a');
  for (let index = 0; index < 8; index += 1) {
    await page.keyboard.press('a');
  }
  await page.keyboard.press('b');

  await expect(page.locator('body')).toHaveAttribute('data-screen', 'connection');
  await expect(page.locator('#hint')).toContainText(/adulta|adult/i);
});

test('el dial cambia de escala y persiste', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('body')).toHaveAttribute('data-scale', '1');

  await page.locator('#dial').evaluate((element) => {
    const input = element as HTMLInputElement;
    input.value = '0';
    input.dispatchEvent(new Event('input', { bubbles: true }));
  });

  await expect(page.locator('body')).toHaveAttribute('data-scale', '0');
  await page.reload();
  await expect(page.locator('body')).toHaveAttribute('data-scale', '0');
});

test('carga con CSP y sin errores de consola', async ({ page }) => {
  const errors: string[] = [];
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text());
  });
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/');
  await expect(page.locator('canvas#lcd')).toBeVisible();
  await expect(page.locator('#version')).toHaveText('v1.5.1');

  const policy = await page
    .locator('meta[http-equiv="Content-Security-Policy"]')
    .getAttribute('content');
  expect(policy).toContain("default-src 'self'");

  await page.waitForTimeout(500);
  expect(errors).toEqual([]);
});

test('la mascota se mueve en pantalla', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/?debug=1');
  await page.locator('[data-hours="1"]').click();

  await expect(page.locator('body')).toHaveAttribute('data-stage', 'baby', { timeout: 10_000 });
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet', { timeout: 10_000 });

  const first = await page
    .locator('#lcd')
    .evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL());

  await expect
    .poll(
      async () =>
        page.locator('#lcd').evaluate((canvas) => (canvas as HTMLCanvasElement).toDataURL()),
      { timeout: 5_000 },
    )
    .not.toBe(first);
});

test('la luz apaga la pantalla y duerme a la mascota', async ({ page }) => {
  await page.clock.install({ time: new Date(2026, 0, 1, 12, 0, 0) });
  await page.goto('/?debug=1');
  await page.locator('[data-hours="1"]').click();
  await expect(page.locator('body')).toHaveAttribute('data-stage', 'baby', { timeout: 10_000 });
  await expect(page.locator('body')).toHaveAttribute('data-screen', 'pet', { timeout: 10_000 });

  await expect(page.locator('body')).toHaveAttribute('data-lights', 'on');
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'idle');

  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('b');

  await expect(page.locator('body')).toHaveAttribute('data-lights', 'off');
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'sleeping');
  await expect(page.locator('#hint')).toContainText(/Lights off|Luz apagada/);

  await page.keyboard.press('a');
  await page.keyboard.press('a');
  await page.keyboard.press('b');

  await expect(page.locator('body')).toHaveAttribute('data-lights', 'on');
  await expect(page.locator('body')).toHaveAttribute('data-activity', 'idle');
  await expect(page.locator('#hint')).toContainText(/Lights on|Luz encendida/);
});
