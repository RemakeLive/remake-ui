import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.THEME_URL ?? 'http://127.0.0.1:4187/';
const media = process.env.THEME_MEDIA ?? resolve(process.cwd(), 'docs/screenshots');
mkdirSync(media, { recursive: true });

const scenarios = [
  { name: 'gallery-dark-default', mode: 'dark', accent: '#6d8cf0' },
  {
    name: 'gallery-dark-tiktools', mode: 'dark', accent: '#d81b3c', dots: true,
    radius: 12, weight: 500, font: 'brand', finish: 'tactile', borderColor: '#30313c', borderOpacity: 100, shadow: 'medium',
    surfaces: { app: '#0b0c10', panel: '#15161d', card: '#1c1e27', control: '#252834' },
  },
  {
    name: 'gallery-light-tiktools', mode: 'light', accent: '#d81b3c', dots: true,
    radius: 12, weight: 500, font: 'brand', finish: 'tactile', borderColor: '#e0e2e8', borderOpacity: 100, shadow: 'soft',
    surfaces: { app: '#fff7f8', panel: '#ffffff', card: '#ffffff', control: '#fff5f6' },
  },
  {
    name: 'gallery-dark-emerald', mode: 'dark', accent: '#10b981',
    radius: 10, borderColor: '#3c6b58', borderOpacity: 80, shadow: 'soft',
    surfaces: { app: '#0f1c17', panel: '#16261f', card: '#1d3329', control: '#243d31' },
  },
  { name: 'gallery-light-violet', mode: 'light', accent: '#5b52d6' },
  {
    name: 'gallery-light-amber', mode: 'light', accent: '#c2410c',
    radius: 12, borderColor: '#d9c7b2', borderOpacity: 90, shadow: 'soft',
    surfaces: { app: '#f7f1e8', panel: '#fffaf3', card: '#ffffff', control: '#fff5e8' },
  },
];

function rgba(hex) {
  const value = hex.startsWith('#') ? hex : '#000000';
  const channels = [1, 3, 5].map(index => Number.parseInt(value.slice(index, index + 2), 16));
  return `rgb(${channels.join(', ')})`;
}
function normalizeColor(value) {
  const trimmed = value.trim();
  if (/^#[\da-f]{6}$/i.test(trimmed)) return rgba(trimmed);
  return trimmed.replace(/\s+/g, ' ');
}

const browser = await chromium.launch();
try {
  for (const scenario of scenarios) {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.setDefaultTimeout(8000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    const { name: _name, ...appearance } = scenario;
    await page.addInitScript(appearance => {
      localStorage.setItem('remake-ui:appearance:v1', JSON.stringify(appearance));
      localStorage.setItem('remake-ui:locale:v1', 'es');
    }, appearance);

    const token = async (name) => page.evaluate(tokenName =>
      getComputedStyle(document.documentElement).getPropertyValue(tokenName).trim(), name);

    await page.goto(url + '?lang=es#componentes');
    await page.locator('.cards .card').first().waitFor();
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(250);

    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('rm-theme')), true);
    assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), scenario.mode);
    assert.equal(await token('--color-accent'), scenario.accent);
    assert.equal(await token('--color-bg-selected'), scenario.accent);
    assert.equal(await token('--color-border-selected'), scenario.accent);
    assert.equal(await token('--color-border-focus'), await token('--color-text-accent'));
    assert.equal(await page.evaluate(() => getComputedStyle(document.body).getPropertyValue('--color-accent').trim()), scenario.accent);
    if (scenario.font === 'brand') {
      assert.match(await token('--font-family'), /Public Sans/);
    }
    if (scenario.finish === 'tactile') {
      assert.equal(await token('--button-depth'), '3px');
      assert.equal(await token('--button-depth-active'), '1px');
    }

    const surfaces = scenario.surfaces;
    if (surfaces) {
      assert.equal(await token('--color-bg-app'), surfaces.app);
      assert.equal(await token('--color-bg-panel'), surfaces.panel);
      assert.equal(await token('--color-bg-raised'), surfaces.card);
      assert.equal(await token('--color-bg-control'), surfaces.control);
      assert.notEqual(await token('--color-bg-panel-header'), surfaces.panel);
      assert.notEqual(await token('--color-bg-hover'), surfaces.panel);
      assert.notEqual(await token('--color-bg-control-hover'), surfaces.control);
      assert.notEqual(await token('--color-bg-control-active'), surfaces.control);
      assert.notEqual(await token('--color-bg-control-hover'), await token('--color-bg-control-active'));
      assert.equal(await page.evaluate(() => getComputedStyle(document.body).backgroundColor), rgba(surfaces.app));
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.rail')).backgroundColor), rgba(surfaces.panel));
      assert.equal(await page.evaluate(() => getComputedStyle(document.querySelector('.cards .card')).backgroundColor), rgba(surfaces.card));
      const borderStrong = await token('--color-border-strong');
      assert.match(borderStrong, /color-mix/);
      assert.match(borderStrong, new RegExp(`${scenario.borderOpacity}%`));
    }

    await page.screenshot({ path: resolve(media, `${scenario.name}.png`) });

    // Primary action: normal, hover, active and focus states follow the accent.
    await page.goto(url + `?lang=es#/component/BaseButton`);
    const primary = page.locator('.playground__pane .base-button--primary').first();
    await primary.waitFor();
    assert.equal(await primary.evaluate(element => getComputedStyle(element).backgroundColor), rgba(scenario.accent));
    await primary.hover();
    await page.waitForTimeout(220);
    assert.equal(await primary.evaluate(element => getComputedStyle(element).backgroundColor), rgba(await token('--color-accent-hover')));
    await page.mouse.down();
    await page.waitForTimeout(220);
    assert.equal(await primary.evaluate(element => getComputedStyle(element).backgroundColor), rgba(await token('--color-accent-active')));
    await page.mouse.up();
    await page.keyboard.press('Tab');
    await primary.evaluate(element => element.focus());
    await page.waitForTimeout(50);
    const focused = await primary.evaluate(element => ({
      border: getComputedStyle(element).borderColor,
      shadow: getComputedStyle(element).boxShadow,
    }));
    assert.equal(focused.border, rgba(await token('--color-border-focus')));
    assert.notEqual(focused.shadow, 'none');

    // Selected, checked, slider and status states in the customization example.
    await page.goto(url + `?lang=es#/component/ThemeCustomization`);
    const sample = page.locator('.theme-sample--default');
    await sample.waitFor();
    const sampleInfo = await sample.evaluate((root, accent) => {
      const css = element => getComputedStyle(element);
      const primary = root.querySelector('.base-button--primary');
      const pressed = root.querySelector('.base-button[aria-pressed="true"]');
      const danger = root.querySelector('.base-button--danger');
      const disabled = root.querySelector('.base-button:disabled');
      const switchTrack = root.querySelector('.base-switch__track');
      const checkbox = root.querySelector('.base-checkbox__input');
      const slider = root.querySelector('.base-slider');
      const okBadge = root.querySelector('.rm-badge--ok');
      return {
        accent,
        primary: css(primary).backgroundColor,
        pressed: css(pressed).backgroundColor,
        pressedText: css(pressed).color,
        danger: css(danger).backgroundColor,
        disabledText: css(disabled).color,
        switchTrack: css(switchTrack).backgroundColor,
        checkbox: css(checkbox).backgroundColor,
        slider: css(slider).getPropertyValue('--slider-progress').trim(),
        okBadge: css(okBadge).color,
      };
    }, scenario.accent);
    const onSelection = rgba(await token('--color-text-on-selection'));
    const disabledToken = rgba(await token('--color-text-disabled'));
    const dangerToken = rgba(await token('--color-danger'));
    const okToken = rgba(await token('--color-text-success'));
    assert.equal(sampleInfo.primary, rgba(scenario.accent));
    assert.equal(sampleInfo.pressed, rgba(scenario.accent));
    assert.equal(sampleInfo.pressedText, onSelection);
    assert.equal(sampleInfo.danger, dangerToken);
    assert.equal(sampleInfo.disabledText, disabledToken);
    assert.equal(sampleInfo.switchTrack, rgba(scenario.accent));
    assert.equal(sampleInfo.checkbox, rgba(scenario.accent));
    assert.equal(normalizeColor(sampleInfo.slider), rgba(scenario.accent));
    assert.equal(sampleInfo.okBadge, okToken);

    const customInfo = await page.locator('.theme-sample--custom').evaluate(root => {
      const css = element => getComputedStyle(element);
      const primary = root.querySelector('.base-button--primary');
      const switchTrack = root.querySelector('.base-switch__track');
      return {
        accent: css(root).getPropertyValue('--color-accent').trim(),
        primary: css(primary).backgroundColor,
        radius: css(primary).borderRadius,
        height: css(primary).height,
        font: css(root).fontFamily,
        switchTrack: css(switchTrack).backgroundColor,
      };
    });
    assert.equal(normalizeColor(customInfo.accent), 'rgb(15, 118, 110)');
    assert.equal(customInfo.primary, 'rgb(15, 118, 110)');
    assert.equal(customInfo.radius, '12px');
    assert.equal(customInfo.height, '38px');
    assert.match(customInfo.font, /Georgia/);
    assert.equal(customInfo.switchTrack, 'rgb(15, 118, 110)');

    // Segmented selection, table selection and a teleported popup inherit the accent.
    await page.goto(url + `?lang=es#/component/BaseSegmented`);
    const selected = page.locator('.playground__pane .base-segmented__option[aria-checked="true"]');
    await selected.waitFor();
    await page.waitForTimeout(220);
    const indicator = page.locator('.playground__pane .base-segmented__indicator');
    if (await indicator.count()) {
      assert.equal(await indicator.evaluate(element => getComputedStyle(element).backgroundColor), rgba(scenario.accent));
    } else {
      assert.equal(await selected.evaluate(element => getComputedStyle(element).backgroundColor), rgba(scenario.accent));
    }

    await page.goto(url + `?lang=es#/component/BaseTable`);
    const row = page.locator('.playground__pane .base-table__row').first();
    await row.waitFor();
    await row.click();
    await page.waitForTimeout(120);
    assert.equal(await row.getAttribute('aria-selected'), 'true');
    assert.equal(await row.evaluate(element => getComputedStyle(element).backgroundColor), rgba(await token('--color-bg-selected-hover')));
    assert.equal(await row.evaluate(element => getComputedStyle(element).color), onSelection);
    await page.mouse.move(5, 5);
    await page.waitForTimeout(120);
    assert.equal(await row.evaluate(element => getComputedStyle(element).backgroundColor), rgba(scenario.accent));

    await page.goto(url + `?lang=es#/component/BaseComboBox`);
    await page.locator('.playground__pane .base-combo-box__trigger').first().click();
    const popup = page.locator('.popup-list').first();
    await popup.waitFor();
    assert.equal(await popup.evaluate(element => getComputedStyle(element).getPropertyValue('--color-accent').trim()), scenario.accent);

    assert.deepEqual(errors, []);
    await page.close();
  }
} finally {
  await browser.close();
}

console.log(`Theme browser checks passed; screenshots saved to ${media}`);
