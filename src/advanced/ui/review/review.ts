import { jsonMemberValue } from '../json/json-children';
import { jsonEqual } from '../json/json-diff';
import { jsonLimit } from '../json/json-limits';
import { tokenizeJson } from '../json/json-tokens';

export type ChangeReviewStatus = 'added' | 'modified' | 'deleted' | 'unchanged';
export type ChangeReviewMode = 'elements' | 'code';
export type ChangeReviewLayout = 'unified' | 'side-by-side';

export interface ChangeReviewItem {
  /** Unique stable key for the card and its expansion state. */
  id: string;
  title: string;
  subtitle?: string;
  /** Override the inferred status for changes outside the JSON payload. */
  status?: ChangeReviewStatus;
  /** Number of records represented by this card. */
  count?: number;
  /** Hide the card while retaining its contribution to totals and its expansion state. */
  hidden?: boolean;
  editable?: boolean;
  alwaysShowFields?: boolean;
  /** Only undefined means the record is absent. Null is a JSON value. */
  before?: unknown;
  after?: unknown;
}

export interface ChangeReviewField {
  /** Dot path with ambiguous property names quoted in brackets. Empty for the document root. */
  key: string;
  before: unknown;
  after: unknown;
  status: ChangeReviewStatus;
}

export interface JsonInspectorRecord {
  id?: string | number;
  label?: string;
  source?: string;
  /** An omitted value displays the missing-data message. */
  value?: unknown;
}

export function reviewStatus(before: unknown, after: unknown): ChangeReviewStatus {
  if (before === undefined && after !== undefined) return 'added';
  if (after === undefined && before !== undefined) return 'deleted';
  return jsonEqual(before, after) ? 'unchanged' : 'modified';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return (proto === Object.prototype || proto === null) && typeof readOwn(value, 'toJSON') !== 'function';
}

function readOwn(record: object | undefined, key: string): unknown {
  if (!record || !Object.hasOwn(record, key)) return undefined;
  try { return Reflect.get(record, key); } catch { return undefined; }
}

function member(record: object | undefined, key: string): unknown {
  if (!record || !Object.prototype.propertyIsEnumerable.call(record, key)) return undefined;
  return jsonMemberValue(readOwn(record, key), key);
}

function fieldPath(path: string, key: string): string {
  if (!/^[\p{L}\p{N}_$-]+$/u.test(key)) return `${path}[${JSON.stringify(key)}]`;
  return path ? `${path}.${key}` : key;
}

const fieldOrder = { modified: 0, added: 1, deleted: 2, unchanged: 3 };
const MAX_DEPTH = 64;

/** Arrays are atomic. Traverse both sides together to avoid conflating a missing key with a null value. */
export function reviewFields(before: unknown, after: unknown, maxFields = 500, showUnchanged = true): {
  fields: ChangeReviewField[];
  truncated: boolean;
} {
  const limit = jsonLimit(maxFields, 500);
  const fields: ChangeReviewField[] = [];
  const oldAncestors = new Set<object>();
  const newAncestors = new Set<object>();
  let truncated = false;
  // Hidden equal fields must not consume the display budget. Bound that extra search separately.
  let remaining = Math.max(10_000, limit);

  function visit(left: unknown, right: unknown, key: string, depth: number): void {
    if (left === undefined && right === undefined) return;
    if (!showUnchanged && left === right) return;
    if (limit === 0 || (showUnchanged && fields.length >= limit)) { truncated = true; return; }
    if ((left === undefined || isRecord(left)) && (right === undefined || isRecord(right))) {
      if (depth >= MAX_DEPTH || (left && oldAncestors.has(left)) || (right && newAncestors.has(right))) {
        truncated = true;
      } else {
        const keys = new Set([...Object.keys(left ?? {}), ...Object.keys(right ?? {})]);
        if (keys.size) {
          if (left) oldAncestors.add(left);
          if (right) newAncestors.add(right);
          let hasMembers = false;
          for (const name of keys) {
            if (--remaining < 0) { truncated = true; break; }
            const previous = member(left, name);
            const next = member(right, name);
            if (previous === undefined && next === undefined) continue;
            hasMembers = true;
            visit(previous, next, fieldPath(key, name), depth + 1);
            if (remaining < 0 || (fields.length >= limit && truncated)) break;
          }
          if (left) oldAncestors.delete(left);
          if (right) newAncestors.delete(right);
          // A record with only omitted properties serializes as an empty object.
          if (hasMembers || remaining < 0) return;
        }
      }
    }
    const status = reviewStatus(left, right);
    if (!showUnchanged && status === 'unchanged') return;
    if (fields.length >= limit) { truncated = true; return; }
    fields.push({ key, before: left, after: right, status });
  }

  visit(before, after, '', 0);
  fields.sort((a, b) => fieldOrder[a.status] - fieldOrder[b.status] || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0));
  return { fields, truncated };
}

/** Use the same escaping and key order as the JSON comparison. */
export function fieldPreview(value: unknown, maxChars: number) {
  const { lines, truncated } = tokenizeJson(value, { maxLines: 50, maxChars, sortKeys: true });
  const text = lines.flat().filter(token => token.kind !== 'ws').map(token => token.text).join('');
  return { text, truncated };
}

/** Drop null and empty descendants without changing the source. Fall back atomically for oversized data. */
export function compactRecord(value: unknown): { value: unknown; skipped: boolean } {
  let remaining = 10_000;
  let skipped = false;

  function visit(node: unknown, depth: number): unknown {
    if (--remaining < 0 || depth > MAX_DEPTH) {
      skipped = true;
      return undefined;
    }
    if (node == null) return undefined;
    if (Array.isArray(node)) {
      const items: unknown[] = [];
      for (let index = 0; index < node.length; index++) {
        const cleaned = visit(readOwn(node, String(index)), depth + 1);
        if (skipped) break;
        if (cleaned !== undefined) items.push(cleaned);
      }
      return items.length || depth === 0 ? items : undefined;
    }
    if (!isRecord(node)) return node;
    const entries: [string, unknown][] = [];
    for (const key of Object.keys(node)) {
      const cleaned = visit(readOwn(node, key), depth + 1);
      if (skipped) break;
      if (cleaned !== undefined) entries.push([key, cleaned]);
    }
    return entries.length || depth === 0 ? Object.fromEntries(entries) : undefined;
  }

  const cleaned = visit(value, 0);
  return { value: skipped ? value : cleaned ?? value, skipped };
}
