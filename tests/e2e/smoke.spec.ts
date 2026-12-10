import { expect, test } from '@playwright/test';

test('arranca y muestra la pantalla LCD', async ({ page }) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Flicky/);
  await expect(page.locator('canvas#lcd')).toBeVisible();
});
