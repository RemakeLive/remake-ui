import { editableJsonText, linesText, tokenizeJson } from '../json/json-tokens';

export const logLevels = ['error', 'warning', 'success', 'info', 'debug'] as const;
export type LogLevel = typeof logLevels[number];
export type LogTimestamp = string | number | Date;

export interface LogEntry {
  /** Unique within this log. */
  id: string | number;
  level: LogLevel;
  source: string;
  message: string;
  /** An ISO date string, Date, or milliseconds since the Unix epoch. */
  timestamp?: LogTimestamp;
  details?: unknown;
  code?: string;
  entityId?: string;
  requestId?: string;
  fields?: readonly { label: string; value: string }[];
  firstSeenAt?: LogTimestamp;
  lastSeenAt?: LogTimestamp;
  repeatCount?: number;
}

export interface LogFilters {
  search?: string;
  level?: LogLevel | '';
  source?: string;
}

/** Bound the cost of rendering or searching an individual structured payload. */
export const detailLimits = { maxChars: 50_000, maxLines: 500 } as const;

function matches(entry: LogEntry, query: string): boolean {
  const contains = (text: string | undefined) => text?.toLowerCase().includes(query) ?? false;
  if ([entry.message, entry.source, entry.code, entry.entityId, entry.requestId, String(entry.id)].some(contains)) return true;
  if (entry.fields?.some(field => contains(field.label) || contains(field.value))) return true;
  if (entry.details === undefined) return false;
  if (typeof entry.details === 'string') return contains(entry.details);
  return contains(linesText(tokenizeJson(entry.details, detailLimits).lines));
}

/** Filters preserve input order, object identity, and additional application-specific fields. */
export function filterLogEntries<T extends LogEntry>(entries: readonly T[], filters: LogFilters = {}): T[] {
  const query = filters.search?.trim().toLowerCase();
  return entries.filter(entry =>
    (!filters.level || filters.level === entry.level)
    && (!filters.source || filters.source === entry.source)
    && (!query || matches(entry, query)),
  );
}

/** Export all matching entries in their original order, independent of the paging and preview limits. */
export function formatLogEntries(entries: readonly LogEntry[]): string {
  return editableJsonText(entries);
}

export function logTime(entry: LogEntry): Date | undefined {
  const value = entry.lastSeenAt ?? entry.timestamp ?? entry.firstSeenAt;
  if (value === undefined) return undefined;
  const date = new Date(value);
  return Number.isFinite(date.getTime()) ? date : undefined;
}

/** Keep an expanded entry visible when new records arrive, but never override active filters. */
export function logPage<T extends LogEntry>(entries: readonly T[], pageSize: number, pages: number, selectedId?: LogEntry['id'] | null) {
  const size = Number.isFinite(pageSize) ? Math.min(500, Math.max(1, Math.floor(pageSize))) : 100;
  const limit = size * pages;
  const rows = entries.slice(-limit).reverse();
  if (selectedId != null && !rows.some(row => row.id === selectedId)) {
    const pinned = entries.find(row => row.id === selectedId);
    if (pinned) rows.unshift(pinned);
  }
  return rows;
}
