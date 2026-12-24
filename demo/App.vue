<script setup lang="ts">
import AutomationLab from './AutomationLab.vue';
import MotionLab from './MotionLab.vue';
import ScreenLab from './ScreenLab.vue';
import TutorialLab from './TutorialLab.vue';
import HeaderLab from './HeaderLab.vue';
import { computed, defineAsyncComponent, nextTick, onBeforeUnmount, onMounted, provide, reactive, ref, shallowRef, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { routeLocationKey, type RouteLocationNormalizedLoaded } from 'vue-router';
import { Button, Card, CommandPalette, EmptyState, Kbd, NavigationList, SearchInput } from '../src';
import Preview from './Preview.vue';
import { categories, entries } from './catalog';
import { packRows } from './packRows';
import GalleryTools from './GalleryTools.vue';
import IconGrid from '../packages/icons/icons/IconGrid.vue';
import { appearanceTokens, defaultAppearance, parseAppearance, tikToolsAppearance } from './appearance';
import PreviewProperties from './PreviewProperties.vue';
import Playground from './Playground.vue';
import { allowedOverrides, type PropValue } from './previewProps';
import { encodeSharedConfig, parseComponentHash } from './navigation';
import { attachPopupThemes } from './popupThemes';
import type { StudioDraft } from './builder';

const { t, te } = useI18n();
const entryLabel = (entry: { label: string; labelKey?: string }) => entry.labelKey && te(entry.labelKey) ? t(entry.labelKey) : entry.label;
const Builder = defineAsyncComponent(() => import('./Builder.vue'));

const search = ref('');
const category = ref('all');
const page = ref(1);
const sources = [...new Set(entries.map(entry => entry.source))];
const source = ref('all');
const view = ref<'grid' | 'list'>('grid');
const paletteOpen = ref(false);
const paletteMounted = ref(false);
function storedIds(key: string): string[] {
  try { const value: unknown = JSON.parse(localStorage.getItem(key) ?? '[]'); return Array.isArray(value) ? [...new Set(value.filter((id): id is string => typeof id === 'string' && entries.some(entry => entry.id === id)))].slice(0, 200) : []; }
  catch { return []; }
}
const favorites = ref(storedIds('remake-ui:favorites:v1'));
const recent = ref(storedIds('remake-ui:recent:v1').slice(0, 20));
watch(favorites, value => { try { localStorage.setItem('remake-ui:favorites:v1', JSON.stringify(value)); } catch {} }, { deep: true });
watch(recent, value => { try { localStorage.setItem('remake-ui:recent:v1', JSON.stringify(value)); } catch {} }, { deep: true });
function favorite(id: string) { favorites.value = favorites.value.includes(id) ? favorites.value.filter(item => item !== id) : [...favorites.value, id]; }
const systemTheme = matchMedia('(prefers-color-scheme: dark)');
const systemDark = ref(systemTheme.matches);
const mobileMenu = ref(false);
const isMobile = ref(matchMedia('(max-width: 859px)').matches);
const searchInput = ref<InstanceType<typeof SearchInput> | null>(null);
const menuButton = ref<InstanceType<typeof Button> | null>(null);
const heading = ref<HTMLElement | null>(null);
const content = ref<HTMLElement | null>(null);
const contentWidth = ref(0);
const columns = computed(() => Math.max(1, Math.floor((contentWidth.value + 15) / 285)));
function loadAppearance() {
  try {
    const stored = localStorage.getItem('remake-ui:appearance:v1');
    return stored ? parseAppearance(JSON.parse(stored)) : tikToolsAppearance();
  } catch { return tikToolsAppearance(); }
}
const appearance = ref(loadAppearance());
const linkedAppearance = ref<ReturnType<typeof defaultAppearance> | null>(null);
const activeAppearance = computed({ get: () => linkedAppearance.value ?? appearance.value, set: value => { if (linkedAppearance.value) linkedAppearance.value = value; else appearance.value = value; } });
const theme = computed<'dark' | 'light'>(() => activeAppearance.value.mode === 'system' ? (systemDark.value ? 'dark' : 'light') : activeAppearance.value.mode);
const previewStyle = computed(() => appearanceTokens(activeAppearance.value, theme.value));
let contentObserver: ResizeObserver | undefined;
let popupStyle: HTMLStyleElement | undefined;
let popupRule: CSSStyleRule | undefined;
let stopPopupThemes: (() => void) | undefined;
let rootTokenKeys = new Set<string>();
function mirrorRootTokens(tokens: Record<string, string>) {
  const next = new Set(Object.keys(tokens));
  for (const key of rootTokenKeys) if (!next.has(key)) document.documentElement.style.removeProperty(key);
  for (const [key, value] of Object.entries(tokens)) document.documentElement.style.setProperty(key, value);
  rootTokenKeys = next;
}
function updatePopupTokens(tokens: Record<string, string>) {
  if (!popupRule) return;
  popupRule.style.cssText = '';
  for (const [key, value] of Object.entries(tokens)) popupRule.style.setProperty(key, value);
}
watch(previewStyle, updatePopupTokens);
watch(previewStyle, mirrorRootTokens, { immediate: true });
function currentHash() {
  if (location.hash === '#/component/BaseCompactSelect') history.replaceState(null, '', '#/component/BaseComboBox');
  if (location.hash === '#/component/BaseDisclosure') history.replaceState(null, '', '#/component/Disclosure');
  return location.hash;
}
const hash = ref(currentHash());
const building = computed(() => hash.value === '#/builder');
const showingMotion = computed(() => hash.value === '#/motion');
const showingScreens = computed(() => hash.value === '#/screens');
const showingTutorials = computed(() => hash.value === '#/tutorials');
const showingHeaders = computed(() => hash.value === '#/headers');
const studioDraft = shallowRef<StudioDraft>();
const resetKey = ref(0);
const playgroundWidth = ref<number | null>(null);
const compare = ref(false);
const shareStatus = ref('');
const overrides = ref<Record<string, PropValue>>({});
const previewOverrides = computed(() => allowedOverrides(selectedId.value, overrides.value));
const counts = computed(() => Object.fromEntries(categories.map(item => [item.id, entries.filter(entry => entry.category === item.id).length])));
const navigation = computed(() => [{ id: 'all', label: t('shell.all'), count: entries.length }, { id: 'favorites', label: t('shell.favorites'), count: favorites.value.length }, { id: 'recent', label: t('shell.recent'), count: recent.value.length }, ...categories.map(item => ({ id: item.id, label: t('catalog.categories.' + item.id), count: counts.value[item.id] }))]);
const filtered = computed(() => {
  const query = search.value.trim().toLocaleLowerCase('es');
  const list = entries.filter(entry => (category.value === 'all' || (category.value === 'favorites' ? favorites.value.includes(entry.id) : category.value === 'recent' ? recent.value.includes(entry.id) : entry.category === category.value))
    && (source.value === 'all' || source.value === entry.source)
    && (!query || `${entry.id} ${entryLabel(entry)} ${entry.label} ${entry.id.replace(/^Base/, '')}`.toLocaleLowerCase('es').includes(query)));
  return category.value === 'recent' ? list.sort((a, b) => recent.value.indexOf(a.id) - recent.value.indexOf(b.id)) : list;
});
const pageSize = computed(() => category.value === 'icons' ? 36 : 12);
const pages = computed(() => Math.max(1, Math.ceil(filtered.value.length / pageSize.value)));
watch(pages, total => { if (page.value > total) page.value = total; });
const visibleEntries = computed(() => filtered.value.slice((page.value - 1) * pageSize.value, page.value * pageSize.value));
const iconGrid = computed(() => view.value === 'grid' && visibleEntries.value.length > 0 && visibleEntries.value.every(entry => entry.category === 'icons'));
const packedEntries = computed(() => iconGrid.value || view.value === 'list'
  ? visibleEntries.value.map(entry => ({ entry, span: 1 }))
  : packRows(visibleEntries.value, columns.value));
const selectedId = computed(() => parseComponentHash(hash.value)?.id ?? '');
const selected = computed(() => entries.find(entry => entry.id === selectedId.value));
const neighbours = computed(() => {
  const source = filtered.value;
  const list = Array.from({ length: Math.ceil(source.length / pageSize.value) }, (_, pageIndex) => {
    const slice = source.slice(pageIndex * pageSize.value, (pageIndex + 1) * pageSize.value);
    return view.value === 'list' || slice.every(entry => entry.category === 'icons') ? slice : packRows(slice, columns.value).map(item => item.entry);
  }).flat();
  const index = list.findIndex(entry => entry.id === selectedId.value);
  return index < 0 ? {} : { previous: list[index - 1], next: list[index + 1] };
});
const currentCategory = computed(() => category.value === 'all' ? t('shell.components') : navigation.value.find(item => item.id === category.value)?.label ?? t('shell.components'));
const route = reactive({ fullPath: '' });
provide(routeLocationKey, route as RouteLocationNormalizedLoaded);
watch([hash, category, page, search, resetKey], () => { route.fullPath = `${hash.value}|${category.value}|${page.value}|${search.value}|${resetKey.value}`; }, { immediate: true });

function updateHash() { hash.value = currentHash(); }
function resetPreview() {
  linkedAppearance.value = null; overrides.value = {}; playgroundWidth.value = null; compare.value = false; resetKey.value++;
  if (selectedId.value) { history.replaceState(null, '', `#/component/${encodeURIComponent(selectedId.value)}`); hash.value = location.hash; }
}
async function share() {
  try {
    const path = encodeSharedConfig(selectedId.value, { appearance: activeAppearance.value, width: playgroundWidth.value, compare: compare.value, overrides: previewOverrides.value });
    await navigator.clipboard.writeText(`${location.href.split('#')[0]}${path}`); shareStatus.value = t('shell.linkCopied');
  } catch { shareStatus.value = t('shell.linkCopyFailed'); }
}
function openPalette() { paletteMounted.value = true; paletteOpen.value = true; }
function choosePalette(id: string) { mobileMenu.value = false; location.hash = `#/component/${encodeURIComponent(id)}`; }
async function openMenu() {
  mobileMenu.value = true;
  await nextTick();
  searchInput.value?.focus();
}
function closeMenu() {
  mobileMenu.value = false;
  void nextTick(() => menuButton.value?.$el.focus());
}
async function onKey(event: KeyboardEvent) {
  if (hash.value === "#/motion/automations") return;
  if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && !event.isComposing && event.key.toLowerCase() === 'k') { event.preventDefault(); openPalette(); return; }
  if (event.key === 'Escape' && !event.isComposing && mobileMenu.value) closeMenu();
  const target = event.target;
  if (!building.value && event.key === '/' && !event.ctrlKey && !event.metaKey && !event.altKey && !event.shiftKey && !event.isComposing && !event.defaultPrevented
      && !(target instanceof Element && target.closest('input, textarea, select, [contenteditable]:not([contenteditable="false"])'))) {
    event.preventDefault();
    if (isMobile.value) await openMenu();
    else searchInput.value?.focus();
  }
}
function onResize() {
  const mobile = matchMedia('(max-width: 859px)').matches;
  if (mobile !== isMobile.value) mobileMenu.value = false;
  isMobile.value = mobile;
}
function submitSearch(event: KeyboardEvent) {
  if (isMobile.value && !event.isComposing && event.target instanceof HTMLInputElement) {
    mobileMenu.value = false;
    void nextTick(() => heading.value?.focus());
  }
}
function selectCategory(id: string) {
  category.value = id;
  page.value = 1;
  mobileMenu.value = false;
  if (selectedId.value || building.value || showingMotion.value || showingHeaders.value || showingTutorials.value || showingScreens.value) location.hash = '#componentes';
}
function toggleTheme() { activeAppearance.value.mode = theme.value === 'dark' ? 'light' : 'dark'; }
watch([theme, () => activeAppearance.value.motion], ([value, motion]) => {
  const root = document.documentElement;
  root.classList.add('rm-theme');
  root.dataset.theme = value;
  root.dataset.motion = motion;
}, { immediate: true });
watch(appearance, value => {
  try { localStorage.setItem('remake-ui:appearance:v1', JSON.stringify(parseAppearance(value))); } catch { /* Storage may be unavailable. */ }
}, { deep: true });
function onSystemTheme(event: MediaQueryListEvent) { systemDark.value = event.matches; }
watch(search, () => { page.value = 1; if (selectedId.value || building.value || showingMotion.value || showingHeaders.value || showingTutorials.value || showingScreens.value) location.hash = '#componentes'; });
watch([source, view], () => { page.value = 1; });
function updateOverride(key: string, value: PropValue) {
  overrides.value = allowedOverrides(selectedId.value, { ...overrides.value, [key]: value });
}
watch(selectedId, id => {
  const index = filtered.value.findIndex(entry => entry.id === id);
  if (index >= 0) page.value = Math.floor(index / pageSize.value) + 1;
}, { immediate: true });
watch(hash, value => {
  const route = parseComponentHash(value);
  linkedAppearance.value = route?.config?.appearance ?? null;
  overrides.value = route?.config?.overrides ?? {};
  playgroundWidth.value = route?.config?.width ?? null;
  compare.value = route?.config?.compare ?? false;
  if (route?.id && entries.some(entry => entry.id === route.id)) recent.value = [route.id, ...recent.value.filter(id => id !== route.id)].slice(0, 20);
}, { immediate: true, flush: 'sync' });
onMounted(() => {
  stopPopupThemes = attachPopupThemes(activeAppearance);
  window.addEventListener('hashchange', updateHash); window.addEventListener('keydown', onKey); window.addEventListener('resize', onResize);
  systemTheme.addEventListener('change', onSystemTheme);
  popupStyle = document.createElement('style');
  document.head.append(popupStyle);
  const sheet = popupStyle.sheet;
  if (sheet) {
    const index = sheet.insertRule('body > :is(.popup-list, .base-floating-panel, .base-tooltip) {}');
    popupRule = sheet.cssRules[index] as CSSStyleRule;
    updatePopupTokens(previewStyle.value);
  }
  if (content.value) {
    contentObserver = new ResizeObserver(items => { contentWidth.value = items[0]?.contentRect.width ?? 0; });
    contentObserver.observe(content.value);
  }
});
onBeforeUnmount(() => { window.removeEventListener('hashchange', updateHash); window.removeEventListener('keydown', onKey); window.removeEventListener('resize', onResize); systemTheme.removeEventListener('change', onSystemTheme); contentObserver?.disconnect(); popupStyle?.remove(); stopPopupThemes?.(); });
</script>

<template>
  <div v-if="hash === '#/motion/automations'" class="rm-theme" :data-theme="theme"><AutomationLab standalone /></div>
  <div v-else class="rm-theme explorer" :data-theme="theme" :data-motion="activeAppearance.motion" :style="previewStyle">
    <aside v-if="!building" class="rail" :class="{ 'rail--open': mobileMenu }" :inert="isMobile && !mobileMenu" :aria-label="$t('shell.navigation')">
      <div class="rail__brand">
        <a href="#componentes" class="brand" :aria-label="$t('shell.home')">
          <svg viewBox="0 0 32 32" fill="none" aria-hidden="true"><path d="M3 4h11l3 5 3-5h9v24h-9V16l-4 6-4-6v12H3V4Z" fill="currentColor" /><path d="M14 4h6l-3 5-3-5Z" fill="var(--color-text-on-accent)" /></svg>
          <span>remake<span>ui</span></span>
        </a>
        <Button class="rail__close" variant="ghost" :aria-label="$t('shell.closeNavigation')" @click="closeMenu"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" aria-hidden="true"><path d="m5 5 10 10M15 5 5 15" /></svg></template></Button>
      </div>
      <SearchInput ref="searchInput" v-model="search" class="rail__search" :label="$t('shell.searchComponent')" :clear-label="$t('shell.clearSearch')" :placeholder="$t('shell.searchComponentPlaceholder')" shortcut="/" @keydown.enter="submitSearch" />
      <NavigationList :model-value="showingMotion || showingHeaders || showingTutorials || showingScreens ? '' : category" class="rail__nav" :items="navigation" :label="$t('shell.categories')" @select="selectCategory" />
      <a href="#/motion" :aria-current="showingMotion ? 'page' : undefined" class="rail__builder" @click="mobileMenu = false">Motion lab</a>
      <a href="#/headers" :aria-current="showingHeaders ? 'page' : undefined" class="rail__builder" @click="mobileMenu = false">{{ $t('headerLab.title') }}</a>
      <a href="#/screens" :aria-current="showingScreens ? 'page' : undefined" class="rail__builder" @click="mobileMenu = false">{{ $t('workspace.title') }}</a>
      <a href="#/tutorials" :aria-current="showingTutorials ? 'page' : undefined" class="rail__builder" @click="mobileMenu = false">{{ $t('tutorials.title') }}</a>
      <a href="#/builder" class="rail__builder" @click="mobileMenu = false"><IconGrid />{{ $t('shell.builder') }}</a>
    </aside>
    <button v-if="!building && mobileMenu" class="rail-backdrop" type="button" :aria-label="$t('shell.closeNavigation')" @click="closeMenu"></button>

    <div class="catalog-workspace" :class="{ 'catalog-workspace--studio': building }">
      <header v-if="!building" class="topbar">
        <div class="topbar__title">
          <Button ref="menuButton" class="mobile-menu" variant="ghost" :aria-label="$t('shell.openNavigation')" @click="openMenu"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><path d="M3 5h14M3 10h14M3 15h14" /></svg></template></Button>
          <h1 v-if="showingScreens">{{ $t('workspace.title') }}</h1>
          <h1 v-else-if="showingTutorials">{{ $t('tutorials.title') }}</h1>
          <h1 v-else-if="!selected && !selectedId" ref="heading" tabindex="-1">{{ currentCategory }}</h1><span v-else>{{ currentCategory }}</span>
          <span v-if="!selectedId && !showingTutorials && !showingScreens" class="topbar__count">{{ filtered.length }}</span>
        </div>
        <div class="topbar__right">
          <GalleryTools v-model="activeAppearance" :theme="theme" @toggle-theme="toggleTheme">
          <Button class="palette-trigger" size="sm" :aria-label="$t('shell.searchCommands')" @click="openPalette"><span class="palette-trigger__label">{{ $t('shell.search') }}</span><svg class="palette-trigger__icon" viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="8.5" cy="8.5" r="5.5" /><path d="m13 13 4 4" /></svg><Kbd>⌘ K</Kbd></Button>
          </GalleryTools>
        </div>
      </header>

      <main ref="content" class="content" :class="{ 'content--studio': building }">
        <Builder v-if="building" :draft="studioDraft" :appearance="activeAppearance" :theme="theme" @cache-draft="studioDraft = $event"><template #tools><GalleryTools v-model="activeAppearance" :theme="theme" @toggle-theme="toggleTheme" /></template></Builder>
        <MotionLab v-else-if="showingMotion" />
        <HeaderLab v-else-if="showingHeaders" />
        <ScreenLab v-else-if="showingScreens" :theme="theme" />
        <TutorialLab v-else-if="showingTutorials" />
        <template v-else-if="selected">
          <a class="back-link" href="#componentes">← &nbsp; {{ $t('shell.backToComponents') }}</a>
          <div class="detail-heading">
            <div><h1>{{ entryLabel(selected) }}</h1>
              <p><code>{{ selected.id }}</code> <span v-if="activeAppearance.source" class="source-pill" :class="{ 'source-pill--remake': selected.source === 'Remake UI' }">{{ selected.source }}</span></p>
            </div>
            <Button size="sm" :aria-label="favorites.includes(selected.id) ? $t('shell.removeFromFavorites') : $t('shell.addToFavorites')" :aria-pressed="favorites.includes(selected.id)" @click="favorite(selected.id)">★</Button>
            <Button size="sm" @click="share">{{ $t('shell.copyLink') }}</Button>
            <Button class="quiet-button" size="sm" @click="resetPreview">{{ $t('shell.resetPreview') }}</Button>
          </div>
          <span role="status">{{ shareStatus }}</span>
          <Card as="section" flush class="detail-card" :aria-label="$t('shell.componentPreview')">
            <Playground :key="`${selected.id}-${resetKey}`" v-model:width="playgroundWidth" v-model:compare="compare" :entry="selected" :overrides="previewOverrides" :appearance="activeAppearance" :theme="theme" />
          </Card>
          <PreviewProperties v-if="!selected.exampleSource" :id="selected.id" :values="previewOverrides" @update="updateOverride" />
          <div class="detail-nav">
            <a v-if="neighbours.previous" :href="`#/component/${neighbours.previous.id}`">← &nbsp; {{ entryLabel(neighbours.previous) }}</a><span v-else></span>
            <a v-if="neighbours.next" :href="`#/component/${neighbours.next.id}`">{{ entryLabel(neighbours.next) }} &nbsp; →</a>
          </div>
        </template>
        <template v-else-if="selectedId">
          <h1>{{ $t('shell.componentNotFound') }}</h1>
          <a class="back-link" href="#componentes">← {{ $t('shell.backToComponents') }}</a>
        </template>
        <template v-else>
          <div class="catalog-filters">
            <label v-if="sources.length > 1">{{ $t('shell.source') }}
              <select v-model="source">
                <option value="all">{{ $t('shell.all') }}</option>
                <option v-for="item in sources" :key="item" :value="item">{{ item === 'Propuesta' ? $t('shell.proposal') : item }}</option>
              </select>
            </label>
            <Button size="sm" :pressed="view === 'grid'" @click="view = 'grid'">{{ $t('shell.grid') }}</Button>
            <Button size="sm" :pressed="view === 'list'" @click="view = 'list'">{{ $t('shell.list') }}</Button>
          </div>
          <div v-if="visibleEntries.length" class="cards" :class="{ 'cards--icons': iconGrid }" :style="iconGrid ? undefined : { gridTemplateColumns: `repeat(${view === 'list' ? 1 : columns}, minmax(0, 1fr))` }">
            <Card v-for="{ entry, span } in packedEntries" :key="entry.id" flush class="card" :data-size="entry.size" :style="iconGrid || view === 'list' ? undefined : { gridColumn: `span ${span}` }">
              <div v-if="view === 'grid'" class="card-stage" :data-dots="activeAppearance.dots"><Preview :entry="entry" /></div>
              <template #footer>
                <div class="card-footer">
                <a :href="`#/component/${entry.id}`" :data-entry="entry.id" :aria-label="$t('shell.viewComponent', { label: entryLabel(entry) })" class="card-link">
                  <span class="card-link__copy"><strong>{{ entryLabel(entry) }}</strong><small>{{ entry.id }}</small></span>
                  <span v-if="activeAppearance.source" class="card-source" :class="{ 'card-source--remake': entry.source === 'Remake UI' }">{{ entry.source }}</span>
                  <svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 15 15 5M7 5h8v8" /></svg>
                </a>
                <Button size="sm" :aria-label="favorites.includes(entry.id) ? $t('shell.removeFavorite', { label: entryLabel(entry) }) : $t('shell.addFavorite', { label: entryLabel(entry) })" :aria-pressed="favorites.includes(entry.id)" @click="favorite(entry.id)">★</Button>
                </div>
              </template>
            </Card>
          </div>
          <EmptyState v-else class="no-results" :title="$t('shell.noResults')" :description="$t('shell.noResultsFor', { query: search })" />
          <div class="pagination"><span>{{ $t('shell.showing', { shown: visibleEntries.length, total: filtered.length }) }}</span><div>
            <Button size="sm" :disabled="page <= 1" :aria-label="$t('shell.previousPage')" @click="page--"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m12 5-5 5 5 5" /></svg></template></Button>
            <span>{{ page }} / {{ pages }}</span>
            <Button size="sm" :disabled="page >= pages" :aria-label="$t('shell.nextPage')" @click="page++"><template #icon><svg viewBox="0 0 20 20" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m8 5 5 5-5 5" /></svg></template></Button>
          </div></div>
        </template>
      </main>
    </div>
    <CommandPalette v-if="paletteMounted" v-model="paletteOpen" :label="$t('shell.searchComponent')"
      :close-label="$t('common.close')" :clear-label="$t('shell.clearSearch')" :empty-label="$t('shell.noResults')"
      :items="categories.flatMap(category => entries.filter(entry => entry.category === category.id).map(entry => ({
        id: entry.id, label: `${entryLabel(entry)} · ${entry.id}`, group: $t('catalog.categories.' + category.id)
      })))" @select="choosePalette" />
  </div>
</template>
