import assert from 'node:assert/strict';
import { chromium } from 'playwright';

const url = process.env.TUTORIAL_URL ?? 'http://127.0.0.1:4187/';
const browser = await chromium.launch();

async function checkStepContrast(number) {
  const { color, backgroundColor, theme } = await number.evaluate(el => {
    const style = getComputedStyle(el);
    return { color: style.color, backgroundColor: style.backgroundColor, theme: document.documentElement.dataset.theme };
  });
  function luminance(rgb) {
    assert.match(rgb, /^rgb\(/);
    const [r, g, b] = rgb.match(/\d+/g).map(channel => {
      const value = Number(channel) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  }
  const [dark, light] = [luminance(color), luminance(backgroundColor)].sort((a, b) => a - b);
  const ratio = (light + 0.05) / (dark + 0.05);
  assert.ok(ratio >= 4.5, `${theme} step number contrast is ${ratio.toFixed(2)}:1`);
  return theme;
}

async function checkLayout(gallery) {
  await gallery.locator('.rm-tutorial-card').first().waitFor();
  await gallery.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))));
  const overflow = await gallery.evaluate(root => [root, ...root.querySelectorAll('.rm-tutorial-card, .rm-tutorials__toolbar')]
    .filter(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1)
    .map(el => [el.className, el.clientWidth, el.scrollWidth, el.clientHeight, el.scrollHeight]));
  assert.deepEqual(overflow, []);
}

try {
  for (const lang of ['es', 'en']) {
    const page = await browser.newPage();
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.goto(url + '?lang=' + lang + '#/tutorials');
    const gallery = page.locator('.tutorial-lab__stage .rm-tutorials');
    const cards = gallery.locator('.rm-tutorial-card');
    const back = gallery.locator('.rm-tutorials__heading button');
    const combos = gallery.getByRole('combobox');
    for (const width of [1340, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 800 });
      await checkLayout(gallery);
      assert.equal(await cards.count(), 8);
    }
    const slider = page.locator('.tutorial-lab__controls input[type=range]');
    await slider.press('Home');
    await checkLayout(gallery);
    assert.equal(await page.locator('.tutorial-lab__stage').evaluate(el => el.offsetWidth), 240);
    await slider.press('End');
    const search = gallery.locator('input').first();
    await search.fill(lang === 'es' ? 'estadisticas' : 'analytics');
    assert.ok(await cards.count() > 0 && await cards.count() < 8);
    await search.fill('zzzzzz');
    assert.equal(await cards.count(), 0);
    await gallery.getByRole('button', { name: lang === 'es' ? 'Limpiar filtros' : 'Clear filters' }).click();
    const feed = gallery.locator('[data-tutorial-id="feed"]');
    await feed.press('Enter');
    assert.equal(await cards.count(), 2);
    await feed.press('Enter');
    const steps = gallery.locator('.rm-tutorial-steps button');
    const preview = gallery.locator('.rm-tutorial-preview');
    const frame = preview.frameLocator('iframe');
    const title = frame.locator('.ui-tour-title');
    const expectCurrent = async step => {
      const label = await step.locator('span').last().textContent();
      try {
        await frame.getByText(label, { exact: true }).and(title).waitFor();
      } catch (cause) {
        const actual = await title.allTextContents().catch(() => []);
        const guide = new URL(await preview.locator('iframe').getAttribute('src')).searchParams.get('tour');
        throw new Error(
          `Tutorial contract mismatch [${lang}/${guide}]: expected ${JSON.stringify(label)}, received ${JSON.stringify(actual)}. ` +
          'Check the deployed RemakeLive Studio demo and refresh demo/tutorials/tours.json with scripts/sync-tutorials.ts.',
          { cause },
        );
      }
    };
    await expectCurrent(steps.first());
    const number = steps.first().locator('span').first();
    const firstTheme = await checkStepContrast(number);
    const toggle = page.locator('.theme-toggle:visible').first();
    await page.setViewportSize({ width: 1340, height: 800 });
    await toggle.click();
    assert.notEqual(await checkStepContrast(number), firstTheme);
    await toggle.click();
    await page.setViewportSize({ width: 320, height: 800 });
    await expectCurrent(steps.first());
    const size = () => preview.locator('iframe').evaluate(el => [el.clientWidth, el.clientHeight]);
    const initial = await size();
    await steps.last().press('Enter');
    await expectCurrent(steps.last());
    assert.deepEqual(await size(), initial);
    await preview.scrollIntoViewIfNeeded();
    await frame.locator('.ui-tour-back').click();
    await page.waitForFunction(() => document.querySelector('.rm-tutorial-steps progress')?.value === 4);
    await preview.locator('button[title]').first().click();
    await page.waitForFunction(() => !!document.fullscreenElement);
    await page.evaluate(() => document.exitFullscreen());
    await preview.locator('button').last().click();
    await expectCurrent(steps.first());
    await back.click();
    assert.ok(await feed.evaluate(el => document.activeElement === el));
    await back.click();
    await combos.first().click();
    await page.getByRole('option', { name: 'Plugins', exact: true }).click();
    assert.equal(await cards.count(), 2);
    await back.click();
    await combos.last().click();
    await page.getByRole('option').last().click();
    assert.equal(await cards.count(), 25);
    if (process.env.ALL_TOURS) {
      await page.setViewportSize({ width: 1340, height: 900 });
      await slider.press('End');
      for (let guide = 0; guide < await cards.count(); guide++) {
        console.log(lang, await cards.nth(guide).getAttribute('data-tutorial-id'));
        await cards.nth(guide).click();
        await expectCurrent(steps.first());
        const dimensions = await size();
        for (let i = 1; i < await steps.count(); i++) {
          await steps.nth(i).click();
          await expectCurrent(steps.nth(i));
          assert.deepEqual(await size(), dimensions);
        }
        await back.click();
      }
    }
    await back.click();
    await page.locator('.tutorial-lab__controls button').last().click();
    const modal = page.locator('.rm-tutorials').last();
    assert.equal(await page.locator('.rm-tutorials').count(), 2);
    await checkLayout(modal);
    await modal.getByRole('combobox').first().click();
    await page.getByRole('option', { name: 'Plugins', exact: true }).click();
    assert.equal(await modal.locator('.rm-tutorial-card').count(), 2);
    await page.keyboard.press('Escape');
    await page.locator('.rm-tutorials').nth(1).waitFor({ state: 'hidden' });
    assert.deepEqual(errors, []);
    console.log(lang, 'tutorials passed');
    await page.close();
  }
} finally {
  await browser.close();
}
