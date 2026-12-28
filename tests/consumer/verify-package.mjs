import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as root from '@remakelive/ui';
import * as advanced from '@remakelive/ui/advanced';
import * as charts from '@remakelive/ui/charts';
import * as icons from '@remakelive/ui/icons';
import * as themes from '@remakelive/ui/themes';
import * as devtools from '@remakelive/ui/devtools';

for (const name of ['SettingsSection', 'SettingsRow', 'AccountForm', 'EntityList', 'EditorActions', 'RankList', 'MetricGroup', 'DetailMetrics', 'AdaptiveDataTable', 'DataFilterBar', 'DateRangePresets', 'ActivityFeed', 'EventCard', 'InspectorPanel', 'ProfileHeader', 'WorkspaceLayout', 'WorkspaceNavigation', 'StatusBar', 'ConnectionStatus', 'AdaptiveSegmented', 'CatalogRow', 'TaskProgress', 'Avatar', 'TutorialGallery', 'TutorialCard', 'TutorialDetail', 'TutorialSteps', 'TutorialPreview', 'TutorialScene', 'TutorialFrame', 'AdaptiveHeader', 'useAdaptiveHeader', 'Button', 'Radio', 'ComboBox', 'List', 'DateRange', 'useSharedNavigation', 'useNavigationMotion', 'useComponentMotion']) {
  assert.ok(root[name], `Missing root export ${name}`);
}
assert.equal(themes.appearancePresetIds.length, 24);
assert.equal(themes.appearanceAccentColors.length, 7);
for (const id of themes.appearancePresetIds) {
  const preset = themes.parseAppearance(themes.appearancePreset(id));
  assert.equal(themes.appearanceTokens(preset, preset.mode === 'light' ? 'light' : 'dark')['--color-accent'], preset.accent);
}
const components = [
  'BackButton', 'IconButton', 'DateText', 'ConfirmDialog', 'Dialog', 'DialogRefreshBar', 'Disclosure',
  'EditorDocumentBar', 'EditorHistoryControls', 'FileDrop', 'FileUpload', 'FloatingPanel', 'ImportDialog',
  'JsonDiff', 'JsonEditor', 'JsonView', 'JsonDiffRows', 'JsonTreeView', 'KeyValueEditor', 'MasterDetailLayout',
  'Markdown', 'MarkdownSpan', 'ContextMenu', 'IconSelect', 'Menu', 'MenuBar', 'MenuList', 'Notification',
  'Panel', 'SchemaForm', 'SchemaFieldControl', 'SchemaFieldRows', 'SchemaMediaControl', 'SchemaOptionControl',
  'SchemaTextControl', 'TemplateEditor', 'SearchSelect', 'Segmented', 'SettingsDisclosure', 'SpinBox', 'Status', 'Table',
  'Tabs', 'TagsInput', 'PasswordField', 'vTooltip', 'uiLocaleKey', 'useUiLocale',
  'SchemaRenderer', 'isRendererSchema', 'ConditionBuilder', 'SchemaSettingsEditor',
  'ChangeReview', 'JsonRecordInspector', 'CodeEditor', 'LogViewer', 'LanguageSwitcher',
  'SessionRecoveryDialog', 'StatusAction', 'ProgressToast', 'vSpotlight',
];
for (const name of components) assert.ok(advanced[name], `Missing advanced export ${name}`);
for (const name of ['DailyChart', 'SlotChart', 'ChartHoverTooltip', 'MetricStrip']) {
  assert.ok(charts[name], `Missing chart export ${name}`);
}
assert.ok(icons.BaseIcon);
assert.ok(icons.IconClose);
assert.equal(Object.keys(icons).filter(name => name.startsWith('Icon')).length, 106);
const inspectorComponents = [
  'DesignDevtools', 'DesignChanges', 'DesignEditor', 'DesignFinder', 'DesignPropsEditor',
  'DesignResizeHandles', 'DesignStyles', 'DesignValueEditor',
];
for (const name of [...inspectorComponents, 'designAdapterKey', 'designFields', 'useDesignProps', 'designProperties', 'designTargets', 'useDesignHistory']) {
  assert.ok(devtools[name], `Missing devtools export ${name}`);
}

const require = createRequire(import.meta.url);
const cssRoots = ['@remakelive/ui/adaptive-header.css', '@remakelive/ui/styles.css', '@remakelive/ui/advanced.css', '@remakelive/ui/charts.css', '@remakelive/ui/devtools.css'];
const seen = new Set();
function checkCss(file) {
  if (seen.has(file)) return;
  seen.add(file);
  assert.ok(existsSync(file), `Missing stylesheet ${file}`);
  const css = readFileSync(file, 'utf8');
  for (const match of css.matchAll(/@import\s+['"]([^'"]+)['"]/g)) {
    assert.ok(match[1].startsWith('.'), `Unexpected external stylesheet ${match[1]}`);
    checkCss(resolve(dirname(file), match[1]));
  }
}
for (const path of cssRoots) checkCss(require.resolve(path));
assert.ok(seen.size >= 45);
const controls = require.resolve('@remakelive/ui/base-controls.css');
assert.ok(seen.has(controls), 'The main stylesheet must include base controls');
const controlCss = readFileSync(controls, 'utf8');
assert.doesNotMatch(controlCss, /@import/);
for (const selector of ['.base-button', '.base-alert', '.base-empty-state']) {
  assert.ok(controlCss.includes(selector + ' {'), `Missing ${selector}`);
}
assert.doesNotMatch(readFileSync(require.resolve('@remakelive/ui/devtools.css'), 'utf8'), /@import|url\s*\(/i);

const dist = dirname(fileURLToPath(import.meta.resolve('@remakelive/ui/advanced')));
const packageRoot = dirname(dist);
for (const name of inspectorComponents) {
  assert.ok(existsSync(resolve(packageRoot, 'packages/devtools', `${name}.vue`)), `Missing inspector source ${name}`);
}
assert.ok(existsSync(resolve(packageRoot, 'packages/devtools/LICENSE')));
const rootEntry = readFileSync(fileURLToPath(import.meta.resolve('@remakelive/ui')), 'utf8');
assert.doesNotMatch(rootEntry, /from\s*['"]\.\/(?:advanced|icons)\.js['"]/);
for (const entry of readdirSync(dist, { withFileTypes: true })) {
  if (!entry.isFile() || !entry.name.endsWith('.js')) continue;
  const source = readFileSync(resolve(dist, entry.name), 'utf8');
  assert.doesNotMatch(source, /vue-i18n|demo\/catalog-kit|@\/shared/);
}

function staticGraph(entry) {
  const visited = new Set();
  function visit(file) {
    if (visited.has(file)) return;
    visited.add(file);
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/\b(?:import|export)\s+(?:[^'";]*?\sfrom\s*)?['"]([^'"]+)['"]/g)) {
      const dependency = match[1];
      if (dependency.startsWith('.')) visit(resolve(dirname(file), dependency));
      else assert.equal(dependency, 'vue', `Unexpected runtime dependency ${dependency}`);
    }
  }
  visit(entry);
  return visited;
}
const inspectorEntry = fileURLToPath(import.meta.resolve('@remakelive/ui/devtools'));
const inspectorGraph = staticGraph(inspectorEntry);
assert.ok([...inspectorGraph].some(file => readFileSync(file, 'utf8').includes('remake-design-adapter')));
for (const entry of ['@remakelive/ui', '@remakelive/ui/advanced', '@remakelive/ui/charts', '@remakelive/ui/icons']) {
  const graph = staticGraph(fileURLToPath(import.meta.resolve(entry)));
  for (const optional of ['@remakelive/ui/advanced', '@remakelive/ui/charts']) {
    if (entry !== optional) assert.ok(!graph.has(fileURLToPath(import.meta.resolve(optional))), `${entry} statically imports ${optional}`);
  }
  assert.ok(!graph.has(inspectorEntry), `${entry} statically imports devtools`);
  for (const file of graph) {
    assert.doesNotMatch(readFileSync(file, 'utf8'), /remake-design-adapter|data-design-devtools/, `${entry} includes inspector code`);
  }
}

function checkDeclarations(directory) {
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const file = resolve(directory, entry.name);
    if (entry.isDirectory()) {
      checkDeclarations(file);
      continue;
    }
    if (!entry.name.endsWith('.d.ts')) continue;
    const source = readFileSync(file, 'utf8');
    for (const match of source.matchAll(/(?:from\s*|import\s*\(\s*)['"]([^'"]+)['"]/g)) {
      const dependency = match[1];
      if (!dependency.startsWith('.')) {
        assert.equal(dependency, 'vue', `Unexpected declaration dependency ${dependency}`);
        continue;
      }
      assert.ok(dependency.endsWith('.js'), `Declaration import lacks .js: ${dependency} from ${file}`);
      const target = resolve(dirname(file), dependency.slice(0, -3));
      assert.ok(existsSync(`${target}.d.ts`), `Missing declaration ${dependency} from ${file}`);
    }
  }
}
checkDeclarations(dist);
console.log(`Verified ${components.length} advanced exports, 106 icons, ${inspectorComponents.length} inspector components, and ${seen.size} stylesheets.`);
