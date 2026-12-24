import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(fileURLToPath(new URL('../', import.meta.url)));
const slash = (path: string) => path.replaceAll('\\', '/');

function walk(directory: string, extensions: string[], files: string[] = []): string[] {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', '.git', 'dist', 'dist-demo'].includes(entry.name)) continue;
    const full = resolve(directory, entry.name);
    if (entry.isDirectory()) walk(full, extensions, files);
    else if (extensions.some(extension => entry.name.endsWith(extension))) files.push(full);
  }
  return files;
}

const tokensCss = readFileSync(resolve(root, 'packages/tokens/tokens.css'), 'utf8');
const lightMarker = ".rm-theme[data-theme='light']";
const splitAt = tokensCss.indexOf(lightMarker);
const darkBlock = tokensCss.slice(0, splitAt);
const lightBlock = tokensCss.slice(splitAt);

function tokenNames(block: string): string[] {
  return [...block.matchAll(/(--[a-z0-9-]+)\s*:/gi)].map(match => match[1]);
}

describe('theme token coverage', () => {
  test('every colour token has a dark/light counterpart', () => {
    const dark = new Set(tokenNames(darkBlock));
    const light = new Set(tokenNames(lightBlock));
    const missingLight = [...dark].filter(token => token.startsWith('--color-') && !light.has(token));
    const missingDark = [...light].filter(token => token.startsWith('--color-') && !dark.has(token));
    expect(missingLight).toEqual([]);
    expect(missingDark).toEqual([]);
  });

  test('defines the shared semantic tokens used by stateful components', () => {
    const defined = new Set(tokenNames(tokensCss));
    for (const token of [
      '--color-accent', '--color-accent-hover', '--color-accent-active',
      '--color-bg-selected', '--color-bg-selected-hover', '--color-border-selected', '--color-border-focus',
      '--color-text-on-accent', '--color-text-on-selection', '--color-text-on-danger',
      '--color-profile-active-bg', '--color-profile-active-border', '--color-profile-active-bar', '--color-profile-active-muted',
      '--color-bg-panel-header', '--color-bg-hover', '--color-bg-overlay', '--color-bg-control-hover', '--color-bg-control-active',
      '--color-border-strong', '--color-border-subtle', '--color-bg-card', '--color-scrim', '--color-scrim-strong', '--color-shadow',
      '--color-rank-2', '--color-rank-3', '--radius-lg',
    ]) expect(defined.has(token), token).toBe(true);
  });

  test('component styles only reference defined global theme tokens', () => {
    const themesTs = readFileSync(resolve(root, 'packages/themes/index.ts'), 'utf8');
    const defined = new Set([
      ...tokenNames(tokensCss),
      ...[...themesTs.matchAll(/'(--[a-z0-9-]+)'/gi)].map(match => match[1]),
    ]);
    const files = [
      ...walk(resolve(root, 'src'), ['.css', '.vue']),
      ...walk(resolve(root, 'packages/adaptive-header'), ['.css', '.vue']),
      ...walk(resolve(root, 'packages/devtools'), ['.vue']),
      ...walk(resolve(root, 'demo'), ['.css', '.vue']).filter(file => !file.endsWith('catalog-kit/styles/tokens.css')),
    ];
    const globalToken = /^--(?:color|space|radius|font|line-height|control|chrome|icon|border|focus|shadow|duration|ease|motion|z)-/;
    const missing: string[] = [];
    for (const file of files) {
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/var\(\s*(--[a-z0-9-]+)\s*(?:,[^)]*)?\)/gi)) {
        const token = match[1];
        if (globalToken.test(token) && !defined.has(token)) {
          const line = text.slice(0, match.index).split('\n').length;
          missing.push(`${slash(relative(root, file))}:${line} ${token}`);
        }
      }
    }
    expect(missing).toEqual([]);
  });

  test('library styles and Vue sources have no unapproved literal colours', () => {
    const allowedFiles = new Set([
      'src/components/Landscape.vue',
      'src/components/ColorPicker.vue',
      'src/primitives/ColorField.vue',
      'src/advanced/ui/schema-form/SchemaFieldControl.vue',
    ]);
    const colorLiteral = /(?:#[0-9a-fA-F]{3,8}\b|\b(?:rgba?|hsla?)\([^)]*\))/g;
    const files = [
      ...walk(resolve(root, 'src'), ['.css', '.vue']),
      ...walk(resolve(root, 'packages/adaptive-header'), ['.css', '.vue']),
    ];
    const offenders: string[] = [];
    for (const file of files) {
      const relativePath = slash(relative(root, file));
      if (allowedFiles.has(relativePath)) continue;
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(colorLiteral)) {
        const line = text.slice(0, match.index).split('\n').length;
        offenders.push(`${relativePath}:${line} ${match[0]}`);
      }
    }
    expect(offenders).toEqual([]);
  });

  test('every public component stylesheet is reachable from the public entry points', () => {
    const allStyles = walk(resolve(root, 'src'), ['.css']).map(file => resolve(file));
    const reachable = new Set<string>();
    function visit(file: string) {
      if (reachable.has(file) || !existsSync(file)) return;
      reachable.add(file);
      const text = readFileSync(file, 'utf8');
      for (const match of text.matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
        const imported = resolve(dirname(file), match[1]);
        if (imported.endsWith('.css')) visit(imported);
      }
    }
    for (const entry of ['src/styles.css', 'src/advanced.css', 'src/charts/charts.css', 'src/components.css', 'src/recipes.css', 'src/json-editor.css', 'src/tokens.css']) {
      visit(resolve(root, entry));
    }
    const uncovered = allStyles.filter(file => !reachable.has(file)).map(file => slash(relative(root, file)));
    expect(uncovered).toEqual([]);
  });
});
