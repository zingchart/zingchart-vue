import { test, expect } from '@playwright/test';

const views = [
  { name: 'simple', button: 'Simple', chart: 'zingchart-vue-0' },
  { name: 'dynamic', button: 'Dynamic Config', chart: 'zingchart-vue-1' },
  { name: 'methods', button: 'Methods', chart: 'zingchart-vue-2' },
  { name: 'events', button: 'Events', chart: 'zingchart-vue-3' },
  { name: 'modules', button: 'Modules', chart: 'zingchart-vue-5' },
];

test.beforeEach(async ({ page }) => {
  // The playground uses random data; make it deterministic for screenshots.
  await page.addInitScript(() => {
    let seed = 42;
    Math.random = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
  });
  await page.goto('/');
  await page.waitForSelector('#zingchart-vue-0 svg');
});

for (const view of views) {
  test(`${view.name} view matches screenshot`, async ({ page }) => {
    await page.getByRole('link', { name: view.button, exact: true }).click();
    const chart = page.locator(`#${view.chart}`);
    await expect(chart).toBeVisible();
    await expect(chart.locator('svg').first()).toBeVisible();
    await page.waitForTimeout(1500); // let chart animations settle
    await expect(chart).toHaveScreenshot(`${view.name}.png`, { animations: 'disabled' });
  });
}

test('methods view: clicking "Add a plot" adds a second series', async ({ page }) => {
  await page.getByRole('link', { name: 'Methods', exact: true }).click();
  const chart = page.locator('#zingchart-vue-2');
  await page.waitForTimeout(1500);
  await page.getByRole('button', { name: 'Add a plot' }).click();
  await page.waitForTimeout(1500);
  await expect(chart).toHaveScreenshot('methods-add-plot.png', { animations: 'disabled' });
});

test('events view: complete event is reported', async ({ page }) => {
  await page.getByRole('link', { name: 'Events', exact: true }).click();
  await expect(page.locator('textarea').first()).toHaveValue(/Event "Complete"/);
});
