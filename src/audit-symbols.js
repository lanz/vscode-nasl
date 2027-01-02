'use strict';

/**
 * Find the structure of a Nessus compliance audit file, for the outline.
 *
 * Tags nest: <check_type>, <group_policy>, <if>, <condition>, <then>, <else>,
 * and the checks themselves, <custom_item>, <item>, and <report>. A check is named
 * after its description (or, for <item>, its name), so the outline reads like the
 * list of checks a scan reports.
 *
 * Strings are skipped so that tags inside them (XML in a solution, say) are not
 * taken for structure. As in the grammar, a backslash escapes a double quote
 * except inside a Windows check_type, where it is literal.
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

// tag name -> outline kind; other tags are tracked but not reported
const KINDS = {
  check_type: 'module',
  group_policy: 'package',
  if: 'struct',
  condition: 'struct',
  then: 'struct',
  else: 'struct',
  custom_item: 'property',
  item: 'property',
  report: 'event',
};
const CHECKS = new Set(['custom_item', 'item', 'report']);
const OPEN_TAG = /<([A-Za-z_][A-Za-z0-9_]*)((?:[^>"'\n]|"[^"\n]*"|'[^'\n]*')*)(\/?)>/y;
const CLOSE_TAG = /<\/\s*([A-Za-z_][A-Za-z0-9_]*)\s*>/y;
const KEY = /([A-Za-z_][A-Za-z0-9_]*)[ \t]*:[ \t]*/y;

// offset -> {line, character}, by binary search over the line starts
function positions(text) {
  const starts = [0];
  for (let i = text.indexOf('\n'); i !== -1; i = text.indexOf('\n', i + 1)) starts.push(i + 1);
  return (offset) => {
    let lo = 0;
    let hi = starts.length - 1;
    while (lo < hi) {
      const mid = (lo + hi + 1) >> 1;
      if (starts[mid] <= offset) lo = mid; else hi = mid - 1;
    }
    return { line: lo, character: offset - starts[lo] };
  };
}

// the offset just past a quoted string starting at text[i]
function stringEnd(text, i, escapes) {
  const quote = text[i];
  for (let j = i + 1; j < text.length; j++) {
    if (escapes && text[j] === '\\') { j++; continue; }
    if (text[j] === quote) return j + 1;
  }
  return text.length;
}

// the first line of a value, without its quotes
function firstLine(text, i) {
  const nl = text.indexOf('\n', i);
  const line = text.slice(i, nl === -1 ? text.length : nl).trim();
  const quoted = /^(["'])(.*?)(?:\1|$)/.exec(line);
  return (quoted ? quoted[2] : line).replace(/\\(["'\\])/g, '$1').trim();
}

function auditSymbols(text) {
  const at = positions(text);
  const root = { children: [] };
  // one frame per open tag; symbol is null for tags the outline doesn't show
  const stack = [{ tag: null, symbol: root, windows: false }];
  let windows = 0;
  let lineStart = true;
  let i = 0;

  const owner = () => {
    for (let k = stack.length - 1; k >= 0; k--) if (stack[k].symbol) return stack[k];
    return stack[0];
  };

  while (i < text.length) {
    const c = text[i];
    if (c === '\n') { lineStart = true; i++; continue; }
    if (c === ' ' || c === '\t' || c === '\r') { i++; continue; }
    const first = lineStart;
    lineStart = false;

    if (first && c === '#') {
      const nl = text.indexOf('\n', i);
      i = nl === -1 ? text.length : nl;
      continue;
    }
    if (c === '"' || c === "'") {
      i = stringEnd(text, i, c === "'" || windows === 0);
      continue;
    }

    // key : value, at the start of a line
    if (first) {
      KEY.lastIndex = i;
      const key = KEY.exec(text);
      if (key) {
        const frame = owner();
        const s = frame.symbol;
        const names = key[1] === 'description' || (key[1] === 'name' && frame.tag === 'item');
        if (s.check && !s.named && names) {
          const name = firstLine(text, KEY.lastIndex);
          if (name) {
            s.name = s.prefix + name;
            s.named = true;
          }
        }
        i = KEY.lastIndex;
        continue;
      }
    }

    if (c === '<') {
      CLOSE_TAG.lastIndex = i;
      const close = CLOSE_TAG.exec(text);
      if (close) {
        // </custom_item> and </item> close each other; </acl> closes any *_acl
        const name = close[1];
        const item = (tag) => tag === 'custom_item' || tag === 'item';
        const matches = (tag) => tag === name || (item(tag) && item(name)) ||
          (name === 'acl' && tag && tag.endsWith('_acl'));
        let k = stack.length - 1;
        while (k > 0 && !matches(stack[k].tag)) k--;
        if (k > 0) {
          const end = at(CLOSE_TAG.lastIndex);
          for (let n = stack.length - 1; n >= k; n--) {
            if (stack[n].symbol) stack[n].symbol.range.end = end;
            if (stack[n].windows) windows--;
          }
          stack.length = k;
        }
        i = CLOSE_TAG.lastIndex;
        continue;
      }
      OPEN_TAG.lastIndex = i;
      const open = OPEN_TAG.exec(text);
      if (open) {
        const [whole, tag, attrs, selfClosing] = open;
        if (!selfClosing) {
          // <check_type:"Windows" version:"2"> -> check_type: Windows
          const own = /^\s*:\s*(?:"([^"]*)"|([\w.-]+))/.exec(attrs);
          const value = own ? (own[1] !== undefined ? own[1] : own[2]) : null;
          const type = /\btype\s*:\s*"([^"]*)"/.exec(attrs);
          let symbol = null;
          if (KINDS[tag]) {
            symbol = {
              kind: KINDS[tag],
              name: tag + (value !== null ? ': ' + value : type ? ': ' + type[1] : ''),
              detail: CHECKS.has(tag) ? tag : '',
              range: { start: at(i) },
              selectionRange: { start: at(i), end: at(i + whole.length) },
              children: [],
              check: CHECKS.has(tag),
              prefix: tag === 'report' && type ? type[1] + ': ' : '',
            };
            owner().symbol.children.push(symbol);
          }
          const isWindows = tag === 'check_type' && /^Windows/.test(value || '');
          if (isWindows) windows++;
          stack.push({ tag, symbol, windows: isWindows });
        }
        i = OPEN_TAG.lastIndex;
        continue;
      }
    }
    i++;
  }

  // blocks left open run to the end of the file, and the helper fields go
  const eof = at(text.length);
  const finish = (symbols) => {
    for (const s of symbols) {
      if (!s.range.end) s.range.end = eof;
      delete s.check;
      delete s.named;
      delete s.prefix;
      finish(s.children);
    }
  };
  finish(root.children);
  return root.children;
}

module.exports = { auditSymbols };
