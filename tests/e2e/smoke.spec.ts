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
