import type { Component } from 'vue';

export interface TutorialCategory {
  id: string;
  label: string;
  icon?: Component;
  color?: string;
}

export interface TutorialEntry {
  id: string;
  category: string;
  title: string;
  description: string;
  steps: readonly string[];
  tags?: readonly string[];
  completed?: boolean;
  /** Explain why the host cannot launch this guide. Its steps remain readable. */
  requirement?: string;
}

export interface TutorialLabels {
  title: string;
  search: string;
  clear: string;
  category: string;
  all: string;
  sort: string;
  recommended: string;
  alphabetical: string;
  shortest: string;
  empty: string;
  reset: string;
  back: string;
  start: string;
  completed: string;
  guides: (count: number) => string;
  steps: (count: number) => string;
}

export type TutorialSort = 'recommended' | 'alphabetical' | 'shortest';

function normalize(value: string, locale?: string) {
  return value.toLocaleLowerCase(locale).normalize('NFD').replace(/\p{M}/gu, '');
}

export function filterTutorials(items: readonly TutorialEntry[], groups: readonly TutorialCategory[],
  category: string, query: string, sort: TutorialSort, locale?: string) {
  const labels = new Map(groups.map(group => [group.id, group.label]));
  const words = normalize(query.trim(), locale).split(/\s+/);
  const results = items.filter(item => {
    if (category && category !== item.category) return false;
    const index = normalize([item.title, item.description, labels.get(item.category), ...(item.tags ?? [])].join(' '), locale);
    return words.every(word => index.includes(word));
  });
  if (sort === 'shortest') results.sort((a, b) => a.steps.length - b.steps.length);
  if (sort === 'alphabetical') results.sort((a, b) => a.title.localeCompare(b.title, locale));
  return results;
}

/** A read-only illustration. Values are text, never HTML, form models or URLs to visit. */
export interface TutorialSceneRow {
  kind: 'field' | 'search' | 'select' | 'toggle' | 'check' | 'button' | 'code' | 'metric' | 'chart' | 'success';
  label?: string;
  value: string;
  active?: boolean;
}
