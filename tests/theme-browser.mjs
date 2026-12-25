import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { chromium } from 'playwright';

const url = process.env.THEME_URL ?? 'http://127.0.0.1:4187/';
const media = process.env.THEME_MEDIA ?? resolve(process.cwd(), 'docs/screenshots');
mkdirSync(media, { recursive: true });

const scenarios = [
  { name: 'gallery-dark-default', mode: 'dark', accent: '#6d8cf0' },
  { name: 'gallery-compact', mode: 'dark', accent: '#6d8cf0', density: 'compact' },
  { name: 'gallery-highContrast', mode: 'dark', accent: '#facc15', radius: 2, borderWidth: 2, borderColor: '#ffffff', borderOpacity: 70, shadow: 'none', weight: 500 },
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
  {"name": "gallery-midnight", "mode": "dark", "accent": "#7dd3fc", "surfaces": {"app": "#090f1b", "panel": "#111b2d", "card": "#19273b", "control": "#23334b"}, "borderColor": "#405778", "borderOpacity": 100, "density": "normal", "radius": 8, "shadow": "medium", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-graphite", "mode": "dark", "accent": "#a3a3a3", "surfaces": {"app": "#111111", "panel": "#1d1d1d", "card": "#252525", "control": "#303030"}, "borderColor": "#505050", "borderOpacity": 100, "density": "compact", "radius": 4, "shadow": "none", "font": "sans", "finish": "flat", "motion": "fast"},
  {"name": "gallery-ocean", "mode": "dark", "accent": "#22d3ee", "surfaces": {"app": "#071b23", "panel": "#0e2b36", "card": "#153d4a", "control": "#20515d"}, "borderColor": "#326b78", "borderOpacity": 100, "density": "normal", "radius": 10, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-violetNight", "mode": "dark", "accent": "#c4b5fd", "surfaces": {"app": "#180e26", "panel": "#251937", "card": "#322344", "control": "#403054"}, "borderColor": "#654c82", "borderOpacity": 100, "density": "normal", "radius": 12, "shadow": "medium", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-rosewood", "mode": "dark", "accent": "#f9a8d4", "surfaces": {"app": "#210f17", "panel": "#301a24", "card": "#412431", "control": "#503040"}, "borderColor": "#784955", "borderOpacity": 100, "density": "normal", "radius": 9, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-forest", "mode": "dark", "accent": "#bef264", "surfaces": {"app": "#111b10", "panel": "#202d1c", "card": "#293b24", "control": "#354b2e"}, "borderColor": "#506b43", "borderOpacity": 100, "density": "compact", "radius": 5, "shadow": "none", "font": "sans", "finish": "flat", "motion": "fast"},
  {"name": "gallery-ember", "mode": "dark", "accent": "#fb923c", "surfaces": {"app": "#21130c", "panel": "#302016", "card": "#402c20", "control": "#503a2a"}, "borderColor": "#7c5336", "borderOpacity": 100, "density": "normal", "radius": 8, "shadow": "soft", "font": "sans", "finish": "tactile", "motion": "normal"},
  {"name": "gallery-terminal", "mode": "dark", "accent": "#4ade80", "surfaces": {"app": "#080d0a", "panel": "#101a13", "card": "#16241b", "control": "#1c2e23"}, "borderColor": "#365b42", "borderOpacity": 100, "density": "compact", "radius": 1, "shadow": "none", "font": "mono", "finish": "flat", "motion": "none"},
  {"name": "gallery-paper", "mode": "light", "accent": "#315c94", "surfaces": {"app": "#f1f1ed", "panel": "#fafaf7", "card": "#ffffff", "control": "#eeefea"}, "borderColor": "#c2c4b9", "borderOpacity": 100, "density": "normal", "radius": 3, "shadow": "none", "font": "serif", "finish": "flat", "motion": "fast"},
  {"name": "gallery-porcelain", "mode": "light", "accent": "#146aa3", "surfaces": {"app": "#eef5f9", "panel": "#f8fcff", "card": "#ffffff", "control": "#e7f0f6"}, "borderColor": "#b6cbd9", "borderOpacity": 100, "density": "spacious", "radius": 12, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-mint", "mode": "light", "accent": "#047857", "surfaces": {"app": "#eaf5ef", "panel": "#f4fcf7", "card": "#ffffff", "control": "#e4f1e9"}, "borderColor": "#a5cdb7", "borderOpacity": 100, "density": "normal", "radius": 10, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-lavender", "mode": "light", "accent": "#6d28d9", "surfaces": {"app": "#f1edf9", "panel": "#faf7ff", "card": "#ffffff", "control": "#ede5f7"}, "borderColor": "#c5b8dc", "borderOpacity": 100, "density": "normal", "radius": 12, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-roseQuartz", "mode": "light", "accent": "#be185d", "surfaces": {"app": "#f9edf0", "panel": "#fff8fa", "card": "#ffffff", "control": "#f5e4ea"}, "borderColor": "#ddbbc8", "borderOpacity": 100, "density": "spacious", "radius": 14, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "normal"},
  {"name": "gallery-sandstone", "mode": "light", "accent": "#92400e", "surfaces": {"app": "#f4e9d6", "panel": "#fcf4e5", "card": "#fffaf0", "control": "#efe2cd"}, "borderColor": "#c7b18e", "borderOpacity": 100, "density": "normal", "radius": 5, "shadow": "none", "font": "serif", "finish": "flat", "motion": "fast"},
  {"name": "gallery-steel", "mode": "light", "accent": "#334e68", "surfaces": {"app": "#e7edf0", "panel": "#f3f6f8", "card": "#ffffff", "control": "#e0e8ed"}, "borderColor": "#a7b8c4", "borderOpacity": 100, "density": "compact", "radius": 3, "shadow": "soft", "font": "sans", "finish": "flat", "motion": "fast"},
  {"name": "gallery-highContrastLight", "mode": "light", "accent": "#1d4ed8", "surfaces": {"app": "#ffffff", "panel": "#ffffff", "card": "#ffffff", "control": "#f5f5f5"}, "borderColor": "#000000", "borderOpacity": 100, "density": "normal", "radius": 2, "shadow": "none", "font": "sans", "finish": "flat", "motion": "none", "borderWidth": 2, "weight": 500},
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
