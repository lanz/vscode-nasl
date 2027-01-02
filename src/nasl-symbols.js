'use strict';

/**
 * Find the namespaces, objects, and functions in NASL source, for the outline.
 *
 * This is a small lexer, not a parser: it skips comments and strings, tracks
 * braces, and recognizes the headers that open a named block:
 *
 *   namespace a::b {            namespace
 *   object Foo : Bar {          object (class)
 *   public function name(...) { function, or method inside an object; a method
 *                               named after its object is its constructor
 *
 * Each symbol spans from its keyword to its closing brace. Anonymous functions
 * and plain blocks are tracked for brace matching but not reported.
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const IDENT = /[A-Za-z_][A-Za-z0-9_]*/y;
const MODIFIERS = new Set(['public', 'private', 'protected', 'static']);

// Split source into words and punctuation, skipping comments and strings.
function lex(text) {
  const tokens = [];
  let line = 0;
  let col = 0;
  let i = 0;
  const advance = (n) => {
    for (let k = 0; k < n; k++) {
      if (text[i] === '\n') { line++; col = 0; } else { col++; }
      i++;
    }
  };
  while (i < text.length) {
    const c = text[i];
    if (c === '#' || (c === '/' && text[i + 1] === '/')) {
      while (i < text.length && text[i] !== '\n') advance(1);
    } else if (c === '/' && text[i + 1] === '*') {
      advance(2);
      while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) advance(1);
      advance(2);
    } else if (c === "'") {
      // pure string: backslash escapes
      advance(1);
      while (i < text.length && text[i] !== "'") advance(text[i] === '\\' ? 2 : 1);
      advance(1);
    } else if (c === '"') {
      // impure string: no escapes
      advance(1);
      while (i < text.length && text[i] !== '"') advance(1);
      advance(1);
    } else if (/[A-Za-z_]/.test(c)) {
      IDENT.lastIndex = i;
      const word = IDENT.exec(text)[0];
      tokens.push({ text: word, line, col });
      advance(word.length);
    } else if (c === ':' && text[i + 1] === ':') {
      tokens.push({ text: '::', line, col });
      advance(2);
    } else if (/\S/.test(c)) {
      tokens.push({ text: c, line, col });
      advance(1);
    } else {
      advance(1);
    }
  }
  return tokens;
}

const isIdent = (t) => t && /^[A-Za-z_]/.test(t.text);

function naslSymbols(text) {
  const tokens = lex(text);
  const root = { children: [] };
  // one frame per open brace; a frame carries the symbol that opened it, if any
  const frames = [{ symbol: null, owner: root, object: null }];
  let pending = null;

  const top = () => frames[frames.length - 1];
  const start = (kind, name, keyword, nameToken) => ({
    kind,
    name,
    detail: '',
    range: { start: { line: keyword.line, character: keyword.col } },
    selectionRange: {
      start: { line: nameToken.line, character: nameToken.col },
      end: { line: nameToken.line, character: nameToken.col + nameToken.text.length },
    },
    children: [],
  });

  // the index just past a balanced (...) group starting at tokens[i]
  const skipGroup = (i) => {
    let depth = 0;
    for (; i < tokens.length; i++) {
      if (tokens[i].text === '(') depth++;
      else if (tokens[i].text === ')' && --depth === 0) return i + 1;
      else if (tokens[i].text === '{' || tokens[i].text === ';') return i;
    }
    return i;
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    const frame = top();

    if (t.text === 'namespace' && isIdent(tokens[i + 1])) {
      let j = i + 1;
      let name = tokens[j].text;
      while (tokens[j + 1] && tokens[j + 1].text === '::' && isIdent(tokens[j + 2])) {
        name += '::' + tokens[j + 2].text;
        j += 2;
      }
      pending = start('namespace', name, t, tokens[i + 1]);
      i = j;
    } else if (t.text === 'object' && isIdent(tokens[i + 1]) &&
               ['{', ':'].includes((tokens[i + 2] || {}).text)) {
      pending = start('object', tokens[i + 1].text, t, tokens[i + 1]);
      pending.objectName = tokens[i + 1].text;
      i += 1;
    } else if (t.text === 'function' || MODIFIERS.has(t.text)) {
      // the modifiers, then "function", then the name
      let j = i;
      const keyword = t;
      while (tokens[j] && MODIFIERS.has(tokens[j].text)) j++;
      if (tokens[j] && tokens[j].text === 'function') j++;
      else continue;
      if (tokens[j] && tokens[j].text === '~' && isIdent(tokens[j + 1])) {
        tokens[j + 1] = { ...tokens[j + 1], text: '~' + tokens[j + 1].text, col: tokens[j].col };
        j++;
      }
      if (tokens[j] && /^~?[A-Za-z_]/.test(tokens[j].text) && tokens[j + 1] && tokens[j + 1].text === '(') {
        const name = tokens[j].text;
        let kind = frame.object ? 'method' : 'function';
        if (frame.object && (name === frame.object || name === '~' + frame.object)) kind = 'constructor';
        pending = start(kind, name, keyword, tokens[j]);
        // the parameter list, then an optional : super(...)
        j = skipGroup(j + 1);
        if (tokens[j] && tokens[j].text === ':' && tokens[j + 1] && tokens[j + 1].text === 'super') {
          j = skipGroup(j + 2);
        }
        i = j - 1;
      }
    } else if (t.text === '{') {
      if (pending) {
        frame.owner.children.push(pending);
        frames.push({
          symbol: pending,
          owner: pending,
          object: pending.objectName || (pending.kind === 'namespace' ? null : frame.object),
        });
        delete pending.objectName;
        pending = null;
      } else {
        frames.push({ symbol: null, owner: frame.owner, object: frame.object });
      }
    } else if (t.text === '}') {
      if (frames.length > 1) {
        const closed = frames.pop();
        if (closed.symbol) closed.symbol.range.end = { line: t.line, character: t.col + 1 };
      }
    } else if (t.text === ';') {
      pending = null;
    }
  }

  // a symbol whose block never closed runs to the end of the text
  const lines = text.split('\n');
  const eof = { line: lines.length - 1, character: lines[lines.length - 1].length };
  const finish = (symbols) => {
    for (const s of symbols) {
      if (!s.range.end) s.range.end = eof;
      finish(s.children);
    }
  };
  finish(root.children);
  return root.children;
}

module.exports = { naslSymbols };
