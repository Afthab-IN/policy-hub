import { test, type Page } from '@playwright/test';

// Writes the README screenshots. Run with `pnpm screenshots`.
const out = (name: string) => `docs/screenshots/${name}.png`;

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

async function settle(page: Page) {
  await page.locator('main h1').first().waitFor();
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
}

async function scrollTo(page: Page, selector: string, offset = 16) {
  await page
    .locator(selector)
    .first()
    .evaluate((el, o) => window.scrollTo(0, el.getBoundingClientRect().top + window.scrollY - o), offset);
  await page.waitForTimeout(200);
}

test('register', async ({ page }) => {
  await page.goto('/');
  await settle(page);
  await page.getByRole('button', { name: 'Got it, hide this' }).click();
  await page.waitForTimeout(200);
  await page.screenshot({ path: out('register') });
});

test('policy with margin notes', async ({ page }) => {
  await page.goto('/policies/POL-03');
  await settle(page);
  await scrollTo(page, '.tabs');
  await page.screenshot({ path: out('policy-margin-notes') });
});

test('redline between versions', async ({ page }) => {
  await page.goto('/policies/POL-03/history');
  await settle(page);
  await page.getByLabel('Changes only').check();
  await scrollTo(page, '#compare', 24);
  await page.screenshot({ path: out('redline') });
});

test('drafting a revision', async ({ page }) => {
  await page.goto('/policies/POL-07/revise');
  await settle(page);
  await page.getByRole('button', { name: 'Add an obligation' }).click();
  await page
    .getByLabel('One-line summary for the history')
    .fill('Managers confirm once a year that their team has read it');
  await page.waitForTimeout(300);
  await scrollTo(page, '.tabs');
  await page.screenshot({ path: out('revision') });
});
