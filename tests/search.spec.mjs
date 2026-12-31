import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  await page.goto('/');
  await expect(page.locator('#main-search')).toBeVisible();
  await expect.poll(() => page.locator('#main-search').getAttribute('data-search-initialized')).toBe('true');
  await expect(page.locator('#popular-tools-container .tool-card').first()).toBeVisible();
  expect(pageErrors).toEqual([]);
});

async function search(page, query) {
  const input = page.locator('#main-search');
  await input.fill(query);
  const panel = page.locator('#search-results');
  await expect(panel).toBeVisible();
  return panel;
}

test('Arabic query returns the expected tool', async ({ page }) => {
  const panel = await search(page, 'راتب');
  await expect(panel.locator('a[href*="salary-calculator"]').first()).toBeVisible();
});

test('French query returns the expected tool', async ({ page }) => {
  const panel = await search(page, 'retraite');
  await expect(panel.locator('a[href*="retirement-calculator"]').first()).toBeVisible();
});

test('a common spelling mistake still returns a relevant tool', async ({ page }) => {
  const panel = await search(page, 'salari');
  await expect(panel.locator('a[href*="salary-calculator"]').first()).toBeVisible();
});

test('procedure search returns a service link', async ({ page }) => {
  const panel = await search(page, 'قطار');
  await expect(panel.locator('a[href*="sntf-trains.html"]').first()).toBeVisible();
});

test('keyboard navigation focuses a result and Escape closes the panel', async ({ page }) => {
  const input = page.locator('#main-search');
  await input.fill('راتب');
  await input.press('ArrowDown');
  await expect(page.locator('#search-results .search-option:focus')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-results')).toBeHidden();
});

test('mobile results remain inside the viewport without horizontal overflow', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile viewport project only');
  const panel = await search(page, 'راتب');
  const bounds = await panel.boundingBox();
  const viewport = page.viewportSize();
  expect(bounds).not.toBeNull();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
  expect(await page.locator('body').evaluate(el => el.scrollWidth <= window.innerWidth)).toBeTruthy();
});
