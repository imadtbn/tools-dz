import { test, expect } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    // Keep browser-managed PWA lifecycle out of search interaction tests.
    // A first Service Worker controller can reload the page mid-test and clear the typed query.
    Object.defineProperty(navigator, 'serviceWorker', {
      configurable: true,
      value: {
        controller: null,
        register: async () => ({ waiting: null, addEventListener() {} }),
        addEventListener() {}
      }
    });
    window.__searchDebug = [];
    const record = (type, detail = {}) => {
      window.__searchDebug.push({
        type,
        time: Math.round(performance.now()),
        active: document.activeElement?.id || document.activeElement?.tagName || null,
        ...detail
      });
    };
    for (const type of ['pointerdown', 'focusin', 'focusout', 'input', 'keydown']) {
      document.addEventListener(type, event => record(type, {
        target: event.target?.id || event.target?.tagName || null,
        related: event.relatedTarget?.id || event.relatedTarget?.tagName || null,
        value: event.target?.id === 'main-search' ? event.target.value : undefined,
        key: event.key
      }), true);
    }
    const originalAdd = DOMTokenList.prototype.add;
    const originalRemove = DOMTokenList.prototype.remove;
    DOMTokenList.prototype.add = function (...tokens) {
      const panel = document.getElementById('search-results');
      if (panel && this === panel.classList && tokens.includes('hidden')) {
        record('panel-hidden-added', { stack: new Error().stack });
      }
      return originalAdd.apply(this, tokens);
    };
    DOMTokenList.prototype.remove = function (...tokens) {
      const panel = document.getElementById('search-results');
      if (panel && this === panel.classList && tokens.includes('hidden')) {
        record('panel-hidden-removed', { stack: new Error().stack });
      }
      return originalRemove.apply(this, tokens);
    };
  });
  const pageErrors = [];
  const consoleErrors = [];
  page.on('pageerror', error => pageErrors.push(error.stack || error.message));
  page.on('console', message => {
    if (message.type() === 'error') consoleErrors.push(message.text());
  });
  await page.goto('/');
  await expect(page.locator('#main-search')).toBeVisible();
  await expect.poll(() => page.locator('#main-search').getAttribute('data-search-initialized')).toBe('true');
  await expect(page.locator('#popular-tools-container .tool-card').first()).toBeVisible();
  expect(pageErrors, 'Browser page errors').toEqual([]);
  expect(consoleErrors, 'Browser console errors').toEqual([]);
});

test.afterEach(async ({ page }, testInfo) => {
  if (testInfo.status === testInfo.expectedStatus) return;
  const diagnostics = await page.evaluate(() => ({
    events: window.__searchDebug || [],
    inputValue: document.querySelector('#main-search')?.value,
    expanded: document.querySelector('#main-search')?.getAttribute('aria-expanded'),
    panelClass: document.querySelector('#search-results')?.className,
    panelParent: document.querySelector('#search-results')?.parentElement?.tagName
  })).catch(error => ({ captureError: error.message }));
  await testInfo.attach('search-event-diagnostics', {
    body: Buffer.from(JSON.stringify(diagnostics, null, 2)),
    contentType: 'application/json'
  });
  console.error('SEARCH_EVENT_DIAGNOSTICS ' + JSON.stringify(diagnostics));
});

async function search(page, query) {
  const input = page.locator('#main-search');
  await input.fill(query);
  const panel = page.locator('#search-results');
  await expect(panel).toBeVisible();
  await expect(input).toHaveAttribute('aria-expanded', 'true');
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
  const focusedOption = page.locator('#search-results .search-option:focus');
  await expect(focusedOption).toBeVisible();
  await expect(page.locator('#search-results')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.locator('#search-results')).toBeHidden();
  await expect(input).toBeFocused();
  await input.fill('راتب');
  await expect(page.locator('#search-results')).toBeVisible();
  await page.locator('body').click({ position: { x: 8, y: 8 } });
  await expect(page.locator('#search-results')).toBeHidden();
});

test('search remains open when interacting inside its decorated input region', async ({ page }) => {
  const input = page.locator('#main-search');
  const panel = await search(page, 'راتب');
  // The magnifier is decorative and sits beneath the full-width input.
  // Click the input's icon coordinate without asking Playwright to hit-test
  // the decorative icon as a separate interactive target.
  const iconBounds = await page.locator('.search-box i').first().boundingBox();
  expect(iconBounds).not.toBeNull();
  await page.mouse.click(iconBounds.x + iconBounds.width / 2, iconBounds.y + iconBounds.height / 2);
  await expect(panel).toBeVisible();
  await expect(input).toBeFocused();
  await page.locator('#theme-toggle').focus();
  await expect(panel).toBeHidden();
});

test('mobile results remain inside the viewport without horizontal overflow', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'Mobile viewport project only');
  const panel = await search(page, 'راتب');
  const bounds = await panel.boundingBox();
  const viewport = page.viewportSize();
  expect(bounds).not.toBeNull();
  expect(bounds.x).toBeGreaterThanOrEqual(0);
  expect(bounds.x + bounds.width).toBeLessThanOrEqual(viewport.width + 1);
  const overflow = await page.evaluate(() => {
    const viewportWidth = document.documentElement.clientWidth;
    return [...document.querySelectorAll('body *')]
      .filter(element => {
        const style = getComputedStyle(element);
        if (style.display === 'none' || style.visibility === 'hidden') return false;
        const rect = element.getBoundingClientRect();
        return rect.width > 0 && (rect.left < -1 || rect.right > viewportWidth + 1);
      })
      .map(element => ({
        tag: element.tagName,
        id: element.id,
        className: typeof element.className === 'string' ? element.className : '',
        left: Math.round(element.getBoundingClientRect().left),
        right: Math.round(element.getBoundingClientRect().right),
        width: Math.round(element.getBoundingClientRect().width)
      }));
  });
  expect(overflow, JSON.stringify(overflow, null, 2)).toEqual([]);
  expect(await page.evaluate(() =>
    document.documentElement.scrollWidth <= document.documentElement.clientWidth
  )).toBeTruthy();
});
