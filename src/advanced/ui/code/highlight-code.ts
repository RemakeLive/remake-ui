import { highlightJson, type JsonEditorToken } from '../../../jsonTokens';

export type CodeEditorLanguage = 'template' | 'json' | 'text';

/** One-based positions, in UTF-16 units matching textarea selection offsets. */
export interface CodeEditorDiagnostic {
  line: number;
  column: number;
  message?: string;
}

/** Token kinds are CSS suffixes for rm-json-token--*. Text is rendered verbatim. */
export interface CodeEditorToken {
  kind: string | null;
  text: string;
}
export type CodeEditorTokenizer = (text: string) => readonly CodeEditorToken[] | null;

function customTokens(text: string, tokenize: CodeEditorTokenizer): CodeEditorToken[] | null {
  const tokens = tokenize(text);
  // A partial overlay would obscure the actual input and misalign selections.
  if (!tokens || tokens.length > 4000 || tokens.map(token => token.text).join('') !== text) return null;
  return tokens.slice();
}

function templateTokens(text: string): JsonEditorToken[] | null {
  // Keep literal template text intact. Only highlight expressions inside {{ }} or {% %}.
  const tokens: JsonEditorToken[] = [];
  const opener = /\{\{|\{%/g;
  const expression = /\}\}|%\}|\s+|"(?:[^"\\\n]|\\.)*"?|'(?:[^'\\\n]|\\.)*'?|[\w$]+|./gyu;
  let index = 0;
  let close = '';
  while (index < text.length) {
    if (tokens.length >= 4000) return null;
    if (!close) {
      opener.lastIndex = index;
      const match = opener.exec(text);
      const end = match?.index ?? text.length;
      if (end > index) tokens.push({ kind: 'plain', text: text.slice(index, end) });
      if (!match) break;
      if (tokens.length >= 4000) return null;
      tokens.push({ kind: 'punct', text: match[0] });
      close = match[0] === '{{' ? '}}' : '%}';
      index = opener.lastIndex;
      continue;
    }
    expression.lastIndex = index;
    const part = expression.exec(text)?.[0];
    if (!part) return null;
    index = expression.lastIndex;
    if (part === close) close = '';
    const kind = /^\s/.test(part) ? 'plain'
      : /^["']/.test(part) ? 'string'
      : /^\d+$/.test(part) ? 'number'
      : part === 'true' || part === 'false' ? 'boolean'
      : part === 'null' ? 'null'
      : /^[\w$]/.test(part) ? 'key' : 'punct';
    tokens.push({ kind, text: part });
  }
  return tokens;
}

function markOffset(text: string, mark: CodeEditorDiagnostic): number | undefined {
  const { line, column } = mark;
  if (!Number.isInteger(line) || !Number.isInteger(column) || line < 1 || column < 1) return;
  let start = 0;
  for (let i = 1; i < line; i++) {
    const newline = text.indexOf('\n', start);
    if (newline === -1) return;
    start = newline + 1;
  }
  const end = text.indexOf('\n', start);
  let index = Math.min(start + column - 1, end < 0 ? text.length : end);
  if (index > start && /[\uDC00-\uDFFF]/.test(text[index]) && /[\uD800-\uDBFF]/.test(text[index - 1])) index--;
  return index;
}

/** Tokens are always plain text. On large inputs the native editor stays visible. */
export function highlightCode(
  source: string, language: CodeEditorLanguage, mark?: CodeEditorDiagnostic | null, tokenize?: CodeEditorTokenizer,
): CodeEditorToken[] | null {
  if (source.length > 32_000) return null;
  const text = source.replace(/\r\n?/g, '\n');
  const tokens: CodeEditorToken[] | null = tokenize ? customTokens(text, tokenize)
    : language === 'json' ? highlightJson(text)
    : language === 'template' ? templateTokens(text) : [{ kind: 'plain', text }];
  if (!tokens) return null;
  const offset = mark && markOffset(text, mark);
  if (offset == null) return (!tokenize && language === 'text') || !text ? null : tokens;

  let start = 0;
  for (const [index, token] of tokens.entries()) {
    if (start + token.text.length > offset) {
      const local = offset - start;
      const match = /^[\w$]+|^./u.exec(token.text.slice(local));
      const error = match?.[0] ?? '';
      tokens.splice(index, 1,
        { kind: token.kind, text: token.text.slice(0, local) },
        { kind: 'error', text: error },
        { kind: token.kind, text: token.text.slice(local + error.length) },
      );
      return tokens;
    }
    start += token.text.length;
  }
  // An insertion point at the end of the document has no underlying character.
  tokens.push({ kind: 'error', text: '' });
  return tokens;
}
