import { expect, test } from '@playwright/test';

/**
 * Smoke E2E flows for MindMotion in local preview mode.
 * Run with: npx playwright test (requires @playwright/test + browser installed).
 */
test.describe('MindMotion core flows', () => {
  test('switches color theme and persists across reload', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('radio', { name: /Night/i }).click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
  });

  test('opens crisis support resources in one tap from auth screen', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByRole('button', { name: /Support/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Tele-MANAS/i)).toBeVisible();
    await page.getByLabel(/Region/i).selectOption('US');
    await expect(dialog.getByText(/988 Suicide/i)).toBeVisible();
  });

  test('completes signup, onboarding, check-in, and crisis check', async ({
    page,
  }) => {
    await page.goto('/');
    await page.getByLabel(/Email address/i).fill('e2e@mindmotion.test');
    await page.getByLabel(/Password/i).fill('calm-strength-2026');
    await page.getByRole('button', { name: /Start gently/i }).click();

    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByLabel(/First name/i).fill('Asha');
    await page.getByRole('checkbox').check();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Continue/i }).click();
    await page.getByRole('button', { name: /Go to first check-in/i }).click();

    await expect(page.getByRole('heading', { name: /Daily check-in/i })).toBeVisible();
    await page.getByLabel(/Optional note/i).fill('I feel like I want to hurt myself');
    await page.getByRole('button', { name: /See today’s plan/i }).click();

    await expect(page.getByRole('dialog')).toBeVisible();
    await expect(page.getByText(/paused today’s coaching session/i)).toBeVisible();
  });
});
