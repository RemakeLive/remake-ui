import { describe, expect, test } from 'bun:test';
import { appearanceTokens, appearancePreset, appearancePresetIds, appearanceAccentColors, defaultAppearance, exportAppearanceCss, importAppearanceCss, parseAppearance, tikToolsAppearance } from '../packages/themes';

type RGB = [number, number, number];
function channels(hex: string): RGB {
  return [1, 3, 5].map(index => Number.parseInt(hex.slice(index, index + 2), 16)) as RGB;
}
function luminance(color: string): number {
  const linear = channels(color).map(channel => {
    const value = channel / 255;
    return value <= .04045 ? value / 12.92 : ((value + .055) / 1.055) ** 2.4;
  });
  return .2126 * linear[0] + .7152 * linear[1] + .0722 * linear[2];
}
function contrast(a: string, b: string): number {
  const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (values[0] + .05) / (values[1] + .05);
}
const foregroundFor = (background: string) => luminance(background) < .18 ? '#ffffff' : '#000000';

describe('accent application across interactive states', () => {
  const accents = ['#6d8cf0', '#7c3aed', '#eab308', '#10b981', '#e45565', '#c2410c', '#000000', '#ffffff'];
  for (const theme of ['dark', 'light'] as const) {
    test(`derives accent, selection, focus and profile tokens in ${theme} theme`, () => {
      for (const accent of accents) {
        const tokens = appearanceTokens({ ...defaultAppearance(), accent }, theme);
        expect(tokens['--color-accent']).toBe(accent);
        expect(tokens['--color-bg-selected']).toBe(accent);
        expect(tokens['--color-border-selected']).toBe(accent);
        expect(tokens['--color-bg-selected-hover']).toBe(tokens['--color-accent-hover']);
        expect(tokens['--color-border-focus']).toBe(tokens['--color-text-accent']);
        expect(tokens['--focus-ring']).toContain('--color-border-focus');
        expect(tokens['--color-profile-active-border']).toBe(accent);
        expect(tokens['--color-profile-active-bg']).toBeTruthy();
        expect(contrast(tokens['--color-profile-active-muted'], tokens['--color-profile-active-bg'])).toBeGreaterThanOrEqual(4.5);
        const foreground = tokens['--color-text-on-accent'];
        expect(tokens['--color-text-on-selection']).toBe(foreground);
        const base = contrast(accent, foreground);
        expect(base).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-accent-hover'], foreground)).toBeGreaterThanOrEqual(base);
        expect(contrast(tokens['--color-accent-active'], foreground)).toBeGreaterThanOrEqual(base);
        expect(contrast(tokens['--color-text-accent'], theme === 'dark' ? '#24272e' : '#ffffff')).toBeGreaterThanOrEqual(4.5);
      }
    });
  }

  test('keeps semantic status colours independent from the accent', () => {
    const tokens = appearanceTokens({
      ...defaultAppearance(), accent: '#e45565',
      surfaces: { app: '#12201c', panel: '#16261f', card: '#1d3329', control: '#243d31' },
      borderColor: '#3c6b58', borderOpacity: 80,
    }, 'dark');
    for (const token of [
      '--color-danger', '--color-danger-hover', '--color-warning', '--color-success',
      '--color-text-danger', '--color-text-warning', '--color-text-success',
    ]) expect(tokens[token], token).toBeUndefined();
  });
});

describe('surface and border appearance tokens', () => {
  test('panel surfaces derive readable text hierarchy and secondary surfaces', () => {
    for (const panel of ['#16261f', '#25272f', '#fffaf3', '#ffffff', '#777777']) {
      const tokens = appearanceTokens({ ...defaultAppearance(), surfaces: { panel } }, luminance(panel) < .18 ? 'dark' : 'light');
      const foreground = foregroundFor(panel);
      expect(tokens['--color-bg-panel']).toBe(panel);
      expect(tokens['--color-text']).toBe(foreground);
      expect(tokens['--heading']).toBe(foreground);
      expect(tokens['--color-bg-panel-header']).toBeTruthy();
      expect(tokens['--color-bg-panel-header']).not.toBe(panel);
      expect(tokens['--color-bg-hover']).toBeTruthy();
      expect(tokens['--color-bg-overlay']).toBe(tokens['--color-bg-card']);
      expect(tokens['--muted']).toBe(tokens['--color-text-muted']);
      for (const surfaceToken of ['--color-bg-panel', '--color-bg-card', '--color-bg-control']) {
        const surface = tokens[surfaceToken];
        expect(surface, surfaceToken).toBeTruthy();
        expect(contrast(tokens['--color-text'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-text-muted'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-text-subtle'], surface)).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-text-disabled'], surface)).toBeGreaterThanOrEqual(3);
      }
      expect(tokens['--rail']).toBe(panel);
      expect(tokens['--stage']).toBe(panel);
    }
  });

  test('card and control surfaces derive elevated, hover and active tokens', () => {
    const dark = appearanceTokens({
      ...defaultAppearance(),
      surfaces: { app: '#0f1c17', card: '#1d3329', control: '#243d31' },
    }, 'dark');
    expect(dark['--color-bg-app']).toBe('#0f1c17');
    expect(dark['--shell']).toBe('#0f1c17');
    expect(dark['--color-bg-raised']).toBe('#1d3329');
    expect(dark['--color-bg-card']).toBe('#1d3329');
    expect(dark['--surface']).toBe('#1d3329');
    expect(dark['--color-bg-overlay']).toBe('#1d3329');
    expect(dark['--color-bg-control']).toBe('#243d31');
    expect(dark['--color-bg-field']).toBe('#243d31');
    expect(dark['--color-bg-control-hover']).not.toBe('#243d31');
    expect(dark['--color-bg-control-active']).not.toBe('#243d31');
    expect(dark['--color-bg-control-hover']).not.toBe(dark['--color-bg-control-active']);
    expect(luminance(dark['--color-bg-control-hover'])).toBeGreaterThan(luminance('#243d31'));
    expect(luminance(dark['--color-bg-control-active'])).toBeLessThan(luminance('#243d31'));

    const light = appearanceTokens({
      ...defaultAppearance(), mode: 'light',
      surfaces: { card: '#ffffff', control: '#fff5e8' },
    }, 'light');
    expect(light['--color-bg-overlay']).toBe('#ffffff');
    expect(light['--color-bg-control-hover']).not.toBe('#fff5e8');
    expect(light['--color-bg-control-active']).not.toBe('#fff5e8');
    expect(light['--color-bg-control-hover']).not.toBe(light['--color-bg-control-active']);
  });

  test('derives a coherent surface scale and rejects incompatible explicit surfaces', () => {
    const derived = appearanceTokens(parseAppearance({ surfaces: { card: '#ffffff' } }), 'dark');
    for (const surfaceToken of ['--color-bg-panel', '--color-bg-card', '--color-bg-control']) {
      expect(derived[surfaceToken], surfaceToken).toBeTruthy();
      expect(contrast(derived['--color-text'], derived[surfaceToken])).toBeGreaterThanOrEqual(4.5);
      expect(contrast(derived['--color-text-muted'], derived[surfaceToken])).toBeGreaterThanOrEqual(4.5);
    }

    const incompatible = { ...defaultAppearance(), surfaces: { panel: '#000000', card: '#ffffff' } };
    expect(() => parseAppearance({ surfaces: { panel: '#000000', card: '#ffffff' } })).toThrow('Superficies incompatibles');
    expect(() => appearanceTokens(incompatible, 'dark')).toThrow('Superficies incompatibles');
  });

  test('RemakeLive Studio presets use brand surfaces with readable text and distinct controls', () => {
    for (const mode of ['dark', 'light'] as const) {
      const settings = tikToolsAppearance(mode);
      expect(parseAppearance(settings)).toEqual(settings);
      const tokens = appearanceTokens(settings, mode);
      expect(tokens['--color-accent']).toBe('#d81b3c');
      expect(tokens['--color-bg-app']).toBe(settings.surfaces.app);
      expect(tokens['--color-bg-panel']).toBe(settings.surfaces.panel);
      expect(tokens['--color-bg-card']).toBe(settings.surfaces.card);
      expect(tokens['--color-bg-control']).toBe(settings.surfaces.control);
      expect(settings.font).toBe('brand');
      expect(tokens['--font-family']).toContain('Public Sans');
      expect(tokens['--button-depth']).toBe('3px');
      expect(tokens['--button-depth-active']).toBe('1px');
      expect(tokens['--button-highlight']).toBeTruthy();
      expect(tokens['--color-bg-control-hover']).not.toBe(tokens['--color-bg-control-active']);
      for (const surfaceToken of ['--color-bg-panel', '--color-bg-card', '--color-bg-control']) {
        expect(contrast(tokens['--color-text'], tokens[surfaceToken])).toBeGreaterThanOrEqual(4.5);
        expect(contrast(tokens['--color-text-muted'], tokens[surfaceToken])).toBeGreaterThanOrEqual(4.5);
      }
    }
  });

  test('custom border settings derive strong and subtle borders with opacity', () => {
    const defaults = appearanceTokens(defaultAppearance(), 'dark');
    expect(defaults['--color-border-strong']).toBeUndefined();
    expect(defaults['--color-border-subtle']).toBeUndefined();
    for (const theme of ['dark', 'light'] as const) {
      const tokens = appearanceTokens({ ...defaultAppearance(), borderColor: '#3c6b58', borderOpacity: 80 }, theme);
      expect(tokens['--color-border']).toContain('color-mix');
      expect(tokens['--color-border-strong']).toContain('color-mix');
      expect(tokens['--color-border-strong']).toContain('80%');
      expect(tokens['--color-border-subtle']).toContain('color-mix');
      expect(tokens['--color-border-subtle']).toContain('80%');
      expect(tokens['--color-border-strong']).not.toBe(tokens['--color-border']);
      expect(tokens['--color-border-subtle']).not.toBe(tokens['--color-border']);
    }
  });
});

describe('appearance CSS compatibility', () => {
  test('round trips derived surface tokens and accepts legacy exports', () => {
    const settings = parseAppearance({
      mode: 'system', density: 'custom', height: 47, radius: 24, accent: '#7c3aed',
      surfaces: { app: '#12201c', panel: '#16261f', card: '#1d3329', control: '#243d31' },
      borderColor: '#3c6b58', borderOpacity: 80, shadow: 'soft',
    });
    const css = exportAppearanceCss(settings, 'dark');
    expect(importAppearanceCss(css)).toEqual(settings);
    expect(css).toContain('--color-bg-panel-header:');
    expect(css).toContain('--color-bg-control-hover:');
    expect(css).toContain('--color-profile-active-border:');
    expect(css).toContain('--color-border-strong:');

    const derived = [
      '--color-profile-active-bg', '--color-profile-active-border', '--color-profile-active-bar', '--color-profile-active-muted',
      '--color-border-strong', '--color-border-subtle',
      '--color-bg-panel-header', '--color-bg-hover', '--color-bg-overlay',
      '--color-bg-control-hover', '--color-bg-control-active',
      '--color-text-subtle', '--color-text-disabled',
    ];
    const foreground = foregroundFor(settings.surfaces.panel!);
    const legacy = css.split('\n')
      .filter(line => !derived.some(token => line.startsWith(token + ':')))
      .map(line => {
        for (const token of ['--color-text-muted', '--heading', '--muted']) {
          if (line.startsWith(token + ':')) return `${token}: ${foreground};`;
        }
        return line;
      })
      .join('\n');
    expect(importAppearanceCss(legacy)).toEqual(settings);
    const withoutSelection = legacy.split('\n').filter(line => !line.startsWith('--color-text-on-selection:')).join('\n');
    expect(importAppearanceCss(withoutSelection)).toEqual(settings);
  });
});


test('shared appearance catalog exposes every validated preset and accent', () => {
  expect(appearancePresetIds).toHaveLength(24);
  expect(appearanceAccentColors).toHaveLength(7);
  for (const id of appearancePresetIds) {
    const settings = parseAppearance(appearancePreset(id));
    expect(appearanceTokens(settings, settings.mode === 'light' ? 'light' : 'dark')['--color-accent']).toBe(settings.accent);
    for (const accent of new Set([settings.accent, ...appearanceAccentColors])) {
      const variant = parseAppearance({ ...settings, accent });
      const tokens = appearanceTokens(variant, variant.mode === 'light' ? 'light' : 'dark');
      expect(variant.accent).toBe(accent);
      for (const surface of ['--color-bg-app', '--color-bg-panel', '--color-bg-card', '--color-bg-control']) {
        if (tokens[surface]) expect(contrast(tokens['--color-text-accent'], tokens[surface]), `${id} ${accent} ${surface}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
  const first = appearancePreset('emerald');
  first.surfaces.app = '#000000';
  expect(appearancePreset('emerald').surfaces.app).toBe('#0f1c17');
});

test('accent contrast covers derived surfaces while importing previous exact exports', () => {
  const settings = parseAppearance(tikToolsAppearance('dark'));
  const tokens = appearanceTokens(settings, 'dark');
  for (const surface of ['--color-bg-app', '--color-bg-panel', '--color-bg-card', '--color-bg-control']) {
    expect(contrast(tokens['--color-text-accent'], tokens[surface])).toBeGreaterThanOrEqual(4.5);
  }
  const css = exportAppearanceCss(settings, 'dark');
  // Previous generator checked the panel only; the original value was #e04963.
  const oldCss = css.replace(/^--color-(text-accent|border-focus): .*;$/gm, '--color-$1: #e04963;');
  expect(importAppearanceCss(oldCss)).toEqual(settings);
  expect(() => importAppearanceCss(oldCss.replace('#e04963', '#eeeeee'))).toThrow();
});
