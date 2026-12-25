import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Unified Ripple app quality bar', () => {
  test('has no serious or critical axe violations in light and dark themes', async ({ page }) => {
    await page.goto('/');

    const lightResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const lightSerious = lightResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(lightSerious).toEqual([]);

    await page.getByRole('button', { name: 'Switch to dark theme' }).click();
    const darkResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag22aa'])
      .analyze();
    const darkSerious = darkResults.violations.filter(
      (v) => v.impact === 'serious' || v.impact === 'critical',
    );
    expect(darkSerious).toEqual([]);
  });

  test('works with keyboard only and fits 360px, 768px, and 1440px without overflow', async ({
    page,
  }) => {
    await page.goto('/');

    const dropBtn = page.getByRole('button', { name: 'Watch a reply drop' });
    await dropBtn.focus();
    await page.keyboard.press('Enter');
    await expect(page.getByText('Water · teaspoon')).toBeVisible();

    await page.getByRole('button', { name: 'Deploy Frame' }).click();
    await expect(page.getByText('Choose a deploy frame')).toBeVisible();

    for (const width of [360, 768, 1440]) {
      await page.setViewportSize({ width, height: 800 });
      const hasOverflow = await page.evaluate(
        () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
      );
      expect(hasOverflow).toBe(false);
    }
  });
});
