const segmenter = typeof Intl.Segmenter === 'function'
  ? new Intl.Segmenter(undefined, { granularity: 'grapheme' })
  : undefined;

function prefix(text: string, count: number) {
  if (!segmenter) return Array.from(text).slice(0, count).join('');
  let result = '';
  for (const { segment } of segmenter.segment(text)) {
    result += segment;
    if (--count === 0) break;
  }
  return result;
}

export function avatarInitials(name: string, handle: boolean) {
  const text = name.trim();
  const initials = handle
    ? prefix(text.replace(/^@+/, ''), 2)
    : text.split(/\s+/, 2).map(part => prefix(part, 1)).join('');
  return prefix(initials.toLocaleUpperCase(), 2) || '•';
}

// Preserve the palette assignment of existing RemakeLive Studio viewer handles.
export function avatarColor(name: string) {
  let hash = 0;
  for (let index = 0; index < name.length; index++) {
    hash = name.charCodeAt(index) + ((hash << 5) - hash);
  }
  return `var(--color-chart-${Math.abs(hash) % 5 + 1})`;
}
