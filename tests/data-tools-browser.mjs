import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();
try {
  for (const locale of ['es', 'en']) {
    const page = await browser.newPage({ viewport: { width: 1380, height: 900 } });
    page.setDefaultTimeout(7000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const open = id => page.goto(url + '?lang=' + locale + '#/component/' + id);
    const stage = page.locator('.detail-stage').first();

    await open('AdaptiveDataTable');
    const table = stage.locator('.rm-adaptive-data-table');
    const rows = table.locator('tbody tr');
    const width = stage.getByRole('slider');
    await width.press('Home');
    await table.locator('xpath=self::*[@data-density="compact"]').waitFor();
    assert.equal(await table.locator('th').count(), 4);
    assert.equal(await rows.count(), 3);
    const scroll = table.locator('.base-table');
    assert.ok(await scroll.evaluate(el => el.scrollWidth > el.clientWidth));
    // Keep a native run and exercise DOM implementations such as happy-dom
    // where a table section exposes children but no rows collection.
    if (locale === 'en') {
      await scroll.evaluate(viewport => {
        const body = viewport.querySelector('tbody');
        Object.defineProperty(body, 'rows', { value: undefined });
      });
    }
    await scroll.focus();
    await page.keyboard.press('ArrowDown');
    assert.equal(await rows.first().getAttribute('aria-selected'), 'true');
    await scroll.evaluate(el => {
      const heading = el.querySelector('thead').offsetHeight;
      const row = el.querySelector('tbody tr').offsetHeight;
      el.style.maxHeight = (heading + row * 1.5) + 'px';
    });
    await page.keyboard.press('End');
    assert.equal(await rows.last().getAttribute('aria-selected'), 'true');
    assert.ok(await scroll.evaluate(el => el.scrollTop > 0));
    await page.keyboard.press('Home');
    assert.equal(await rows.first().getAttribute('aria-selected'), 'true');
    assert.ok(await scroll.evaluate(el => el.scrollTop < 2));
    await rows.nth(1).getByRole('button').focus();
    await page.keyboard.press('Enter');
    assert.equal(await rows.nth(1).getAttribute('aria-selected'), 'true');
    await width.press('End');
    await table.locator('xpath=self::*[@data-density="comfortable"]').waitFor();
    await table.locator('th').nth(2).getByRole('button').press('Enter');
    assert.equal(await table.locator('th').nth(2).getAttribute('aria-sort'), 'ascending');

    await open('MetricStrip');
    const metric = stage.locator('button.rm-metrics__card').first();
    await metric.hover();
    await stage.locator('button.rm-metrics__card[aria-expanded="true"]').waitFor();
    await page.keyboard.press('Escape');
    assert.equal(await metric.getAttribute('aria-expanded'), 'false');

    await open('DataFilterBar');
    const filters = stage.locator('.rm-data-filter-bar');
    await filters.locator('input[type=search]').fill('luna');
    assert.equal(await stage.locator('li').count(), 1);
    await filters.getByRole('button', { name: locale === 'es' ? 'Limpiar filtros' : 'Clear filters' }).click();
    assert.equal(await stage.locator('li').count(), 3);

    await open('DateRangePresets');
    const range = stage.locator('.rm-date-range-presets');
    await range.getByRole('radio').last().click();
    const dialog = range.getByRole('dialog');
    await dialog.waitFor();
    const start = dialog.locator('input[type=date]').first();
    await start.fill('2026-12-02');
    await start.focus();
    await page.keyboard.press('Escape');
    await dialog.waitFor({ state: 'hidden' });
    assert.equal(await range.locator('.rm-date-range-presets__trigger').evaluate(el => document.activeElement === el), true);
    await stage.getByRole('slider').press('Home');
    await range.getByRole('combobox').waitFor();
    await range.locator('.rm-date-range-presets__trigger').click();
    assert.equal(await dialog.locator('input[type=date]').first().inputValue(), '2026-12-02');
    assert.deepEqual(errors, []);
    await page.close();
    console.log(locale, 'data tools passed');
  }
} finally {
  await browser.close();
}
