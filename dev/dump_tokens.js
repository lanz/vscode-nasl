'use strict';

/**
 * Print the scopes VS Code's TextMate engine gives each token of a file.
 *
 * Run:  node dev/dump_tokens.js <file> [first line] [last line]
 *
 * Uses the same engine as VS Code (vscode-textmate with vscode-oniguruma) and the
 * grammars in syntaxes/. The language is picked from the file extension.
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const fs = require('fs');
const path = require('path');
const vsctm = require('vscode-textmate');
const oniguruma = require('vscode-oniguruma');

const REPO = path.join(__dirname, '..');
const GRAMMARS = {
  'source.nasl': path.join('syntaxes', 'nasl.tmLanguage.json'),
  'source.tnsaudit': path.join('syntaxes', 'tnsaudit.tmLanguage.json'),
  'source.tnsaudit.windows': path.join('syntaxes', 'tnsaudit-windows.tmLanguage.json'),
};

async function registry() {
  const wasm = fs.readFileSync(require.resolve('vscode-oniguruma/release/onig.wasm')).buffer;
  await oniguruma.loadWASM(wasm);
  return new vsctm.Registry({
    onigLib: Promise.resolve({
      createOnigScanner: (sources) => new oniguruma.OnigScanner(sources),
      createOnigString: (text) => new oniguruma.OnigString(text),
    }),
    loadGrammar: async (scopeName) => {
      const file = GRAMMARS[scopeName];
      if (!file) return null;
      const full = path.join(REPO, file);
      return vsctm.parseRawGrammar(fs.readFileSync(full, 'utf8'), full);
    },
  });
}

async function tokenizer(scopeName) {
  return (await registry()).loadGrammar(scopeName);
}

// Tokenize text, calling visit(lineNumber, line, tokens) for each line.
function tokenize(grammar, text, visit) {
  let state = vsctm.INITIAL;
  text.split(/\r?\n/).forEach((line, i) => {
    const result = grammar.tokenizeLine(line, state);
    state = result.ruleStack;
    visit(i + 1, line, result.tokens);
  });
}

async function main() {
  const [file, first = 1, last = Infinity] = process.argv.slice(2);
  const scope = file.endsWith('.audit') ? 'source.tnsaudit' : 'source.nasl';
  const grammar = await tokenizer(scope);
  tokenize(grammar, fs.readFileSync(file, 'utf8'), (n, line, tokens) => {
    if (n < Number(first) || n > Number(last)) return;
    console.log(`${n}: ${line}`);
    for (const t of tokens) {
      const text = JSON.stringify(line.slice(t.startIndex, t.endIndex));
      console.log(`   ${String(t.startIndex).padStart(3)} ${text.padEnd(24)} ${t.scopes.slice(1).join(' ')}`);
    }
  });
}

module.exports = { tokenizer, tokenize };

if (require.main === module) {
  main().catch((err) => { console.error(err); process.exit(1); });
}
