'use strict';

/**
 * Run the grammars over real NASL and audit files and report where the
 * tokenizer's state goes wrong.
 *
 * Run:  node dev/run_corpus.js <file or directory>...
 *       node dev/run_corpus.js @list.txt          (one path per line)
 *
 * Checks, per file:
 *
 *   NASL   after every line that is exactly "}" (the end of a top-level block),
 *          that the brace closes a block and leaves at most one block open
 *   audit  after every line that holds only a closing tag of the audit structure
 *          (</custom_item>, </if>, ...), that it is a tag and not text inside a
 *          string that never ended
 *   both   at the end of the file, that nothing at all is left open
 *
 * A failure points at the first place the grammar's state went wrong. Files over
 * 4 MB or with NUL bytes (binary blobs) are skipped.
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const fs = require('fs');
const path = require('path');
const { tokenizer, tokenize } = require('./dump_tokens');

const MAX_BYTES = 4 * 1024 * 1024;
const EXTENSIONS = new Set(['.nasl', '.inc', '.static', '.audit']);
// closing tags of the audit structure itself; others (</span>) occur in text
const AUDIT_CLOSER = /^\s*<\/(?:check_type|group_policy|custom_item|item|report|if|then|else|condition|user|acl|\w+_acl)\s*>\s*$/;

function inputs(args) {
  const files = [];
  const walk = (p) => {
    const stat = fs.statSync(p);
    if (stat.isDirectory()) {
      for (const name of fs.readdirSync(p)) walk(path.join(p, name));
    } else if (EXTENSIONS.has(path.extname(p))) {
      files.push(p);
    }
  };
  for (const arg of args) {
    if (arg.startsWith('@')) {
      fs.readFileSync(arg.slice(1), 'utf8').split(/\r?\n/).filter(Boolean).forEach(walk);
    } else {
      walk(arg);
    }
  }
  return files;
}

// the scopes covering the first character of a line at a given column
function scopesAt(tokens, column) {
  const token = tokens.find((t) => t.startIndex <= column && column < t.endIndex);
  return token ? token.scopes : [];
}

function count(scopes, prefix) {
  return scopes.filter((s) => s === prefix || s.startsWith(prefix + '.')).length;
}

function checkFile(grammars, file) {
  const data = fs.readFileSync(file);
  if (data.length > MAX_BYTES || data.includes(0)) return null;
  const audit = file.endsWith('.audit');
  const grammar = audit ? grammars.audit : grammars.nasl;
  const marker = audit ? '</corpus_end>' : 'corpus_end;';
  const text = data.toString('utf8') + '\n' + marker;
  const failures = [];
  let last;
  tokenize(grammar, text, (n, line, tokens) => {
    last = tokens;
    if (!audit && line === '}') {
      const scopes = scopesAt(tokens, 0);
      if (!scopes.some((s) => s.startsWith('punctuation.section.block.end')) ||
          count(scopes, 'meta.block') > 1) {
        failures.push(`${file}:${n}: "}" leaves blocks open: ${scopes.join(' ')}`);
      }
    } else if (audit && AUDIT_CLOSER.test(line)) {
      const scopes = scopesAt(tokens, line.indexOf('<'));
      if (!scopes.some((s) => s.startsWith('punctuation.definition.tag.begin')) ||
          scopes.some((s) => s.startsWith('string.') || s.startsWith('comment.'))) {
        failures.push(`${file}:${n}: ${line.trim()} is not a tag: ${scopes.join(' ')}`);
      }
    }
  });
  const end = scopesAt(last, 0);
  const clean = audit
    ? end.length === 3 && end[1] === 'meta.tag.tnsaudit'
    : end.length === 2 && end[1] === 'variable.other.nasl';
  if (!clean) failures.push(`${file}: the end of the file is inside: ${end.join(' ')}`);
  return failures;
}

async function main() {
  const files = inputs(process.argv.slice(2));
  const grammars = {
    nasl: await tokenizer('source.nasl'),
    audit: await tokenizer('source.tnsaudit'),
  };
  let checked = 0;
  let skipped = 0;
  const failing = new Map();
  const started = Date.now();
  let slowest = [0, ''];
  for (const file of files) {
    const t = Date.now();
    const failures = checkFile(grammars, file);
    const took = Date.now() - t;
    if (took > slowest[0]) slowest = [took, file];
    if (failures === null) { skipped++; continue; }
    checked++;
    if (failures.length) failing.set(file, failures);
  }
  for (const failures of failing.values()) {
    for (const f of failures.slice(0, 3)) console.log(f);
  }
  console.log(`\nchecked ${checked} files (${skipped} skipped) in ${((Date.now() - started) / 1000).toFixed(1)} s;` +
    ` ${failing.size} failing; slowest ${slowest[0]} ms (${path.basename(slowest[1])})`);
  process.exitCode = failing.size ? 1 : 0;
}

main().catch((err) => { console.error(err); process.exit(1); });
