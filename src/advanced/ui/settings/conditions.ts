import type { SelectOption } from '../../../fields/types';

export type ConditionMatchMode = 'and' | 'or';

export interface ConditionRule {
  field: string;
  operator: string;
  /** Preserve editable numeric strings. No operand for unary operators. */
  value?: string | string[];
}

export interface ConditionOperator {
  value: string;
  label: string;
  input?: 'single' | 'list' | 'none';
}

const operators = {
  eq: 'single', neq: 'single', contains: 'single', startsWith: 'single',
  gt: 'single', gte: 'single', lt: 'single', lte: 'single', in: 'list',
  isTrue: 'none', isFalse: 'none', isEmpty: 'none', isNotEmpty: 'none',
} as const;
export type ConditionOperatorId = keyof typeof operators;

export interface ConditionField {
  value: string;
  label: string;
  kind?: 'text' | 'number' | 'boolean';
  /** Render a host-provided single-value picker through the value slot. */
  customValue?: boolean;
  options?: readonly SelectOption<string>[];
  operators?: readonly (ConditionOperatorId | ConditionOperator)[];
}

const defaults: Record<NonNullable<ConditionField['kind']> | 'choice', ConditionOperatorId[]> = {
  text: ['eq', 'neq', 'contains', 'startsWith', 'in', 'isEmpty', 'isNotEmpty'],
  number: ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in'],
  boolean: ['isTrue', 'isFalse'],
  choice: ['eq', 'neq'],
};

export function conditionOperators(field: ConditionField, t: (key: string) => string): ConditionOperator[] {
  const choices = field.operators ?? defaults[field.options ? 'choice' : field.kind ?? 'text'];
  if (!Array.isArray(choices)) return [];
  const result = new Map<string, ConditionOperator>();
  for (const item of choices) {
    if (typeof item === 'string' && !Object.hasOwn(operators, item)) continue;
    const operator = typeof item === 'string'
      ? { value: item, label: t(`conditionBuilder.operators.${item}`), input: operators[item as ConditionOperatorId] }
      : item;
    if (!operator || typeof operator.value !== 'string' || typeof operator.label !== 'string') continue;
    if (operator.input !== undefined && !['single', 'list', 'none'].includes(operator.input)) continue;
    if (!result.has(operator.value)) result.set(operator.value, operator);
  }
  return [...result.values()];
}

export function conditionRule(field: ConditionField, operator: ConditionOperator, previous?: ConditionRule): ConditionRule {
  const next: ConditionRule = { field: field.value, operator: operator.value };
  if (operator.input === 'none') return next;
  const before = previous?.field === field.value ? previous.value : undefined;
  const list = Array.isArray(before) ? before.filter(item => typeof item === 'string')
    : typeof before === 'string' && before ? [before] : [];
  next.value = operator.input === 'list'
    ? [...list]
    : list[0] ?? field.options?.find(option => !option.disabled)?.value ?? '';
  return next;
}

export function conditionIssue(rule: ConditionRule, field?: ConditionField, operator?: ConditionOperator) {
  if (!field || !operator) return 'unavailable';
  if (operator.input === 'none') return;
  if (rule.value === undefined) return 'missing';
  const values = Array.isArray(rule.value) ? rule.value : [rule.value];
  if (Array.isArray(rule.value) !== (operator.input === 'list') || !values.length) return 'missing';
  for (const value of values) {
    if (typeof value !== 'string') return field.kind === 'number' ? 'invalidNumber' : 'missing';
    if (field.options && !field.options.some(option => option.value === value && !option.disabled)) return 'invalidOption';
    if (!field.options && !value.trim()) return 'missing';
    if (field.kind === 'number' && (!value.trim() || !Number.isFinite(Number(value)))) return 'invalidNumber';
  }
}
