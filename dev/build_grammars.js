'use strict';

/**
 * Generate the JSON grammars VS Code loads from the YAML sources.
 *
 *   syntaxes/src/nasl.tmLanguage.yaml      ->  syntaxes/nasl.tmLanguage.json
 *   syntaxes/src/tnsaudit.tmLanguage.yaml  ->  syntaxes/tnsaudit.tmLanguage.json
 *                                              syntaxes/tnsaudit-windows.tmLanguage.json
 *
 * VS Code only loads JSON grammars, but JSON has no comments and no way to reuse
 * a regex, so the grammars are written in YAML. A source may carry:
 *
 *   variables  {{name}} placeholders, replaced in every rule. Whitespace in a
 *              value is dropped, so a long alternation can be wrapped.
 *   windows    overrides that produce a second grammar (TNS Audit only): its
 *              name, scopeName, variables, and whole repository entries.
 *
 * {{builtin_functions}} and {{builtin_constants}} come from dev/data/*.txt, one
 * name per line.
 *
 * Run:  npm run build            write the JSON grammars
 *       node dev/build_grammars.js --check   fail if they are out of date
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const fs = require('fs');
const path = require('path');
const yaml = require('js-yaml');

const REPO = path.join(__dirname, '..');
const SRC = path.join(REPO, 'syntaxes', 'src');
const OUT = path.join(REPO, 'syntaxes');

function readNames(file) {
  const names = fs.readFileSync(path.join(__dirname, 'data', file), 'utf8')
    .split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
  for (const name of names) {
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) {
      throw new Error(`${file}: not an identifier: ${name}`);
    }
  }
  // longest first, so a name is never cut short by a prefix of it
  return '(?:' + [...new Set(names)]
    .sort((a, b) => b.length - a.length || a.localeCompare(b)).join('|') + ')';
}

const LISTS = {
  builtin_functions: readNames('functions.txt'),
  builtin_constants: readNames('constants.txt'),
};

// Replace {{name}} in every string of a grammar, recursively.
function substitute(node, vars) {
  if (typeof node === 'string') {
    return node.replace(/\{\{(\w+)\}\}/g, (whole, name) => {
      if (!(name in vars)) throw new Error(`unknown variable {{${name}}}`);
      return vars[name];
    });
  }
  if (Array.isArray(node)) return node.map((item) => substitute(item, vars));
  if (node && typeof node === 'object') {
    const out = {};
    for (const [key, value] of Object.entries(node)) out[key] = substitute(value, vars);
    return out;
  }
  return node;
}

function variables(defined) {
  const vars = { ...LISTS };
  for (const [name, value] of Object.entries(defined || {})) {
    vars[name] = String(value).replace(/\s+/g, '');
  }
  // a variable may use another, as long as it is defined earlier
  for (const name of Object.keys(vars)) vars[name] = substitute(vars[name], vars);
  return vars;
}

function grammar(source, overrides) {
  const { variables: defined, windows, ...rest } = source;
  const base = JSON.parse(JSON.stringify(rest));
  let vars = variables(defined);
  if (overrides) {
    base.name = overrides.name;
    base.scopeName = overrides.scopeName;
    Object.assign(base.repository, overrides.repository || {});
    vars = variables({ ...defined, ...overrides.variables });
  }
  return {
    information_for_contributors: [
      'This file is generated from syntaxes/src by dev/build_grammars.js.',
      'Edit the YAML source and run npm run build instead of changing it.',
    ],
    ...substitute(base, vars),
  };
}

function outputs() {
  const files = [];
  for (const name of fs.readdirSync(SRC).filter((f) => f.endsWith('.tmLanguage.yaml'))) {
    const source = yaml.load(fs.readFileSync(path.join(SRC, name), 'utf8'));
    const stem = name.replace(/\.tmLanguage\.yaml$/, '');
    files.push([`${stem}.tmLanguage.json`, grammar(source)]);
    if (source.windows) {
      files.push([`${stem}-windows.tmLanguage.json`, grammar(source, source.windows)]);
    }
  }
  return files.map(([file, json]) => [file, JSON.stringify(json, null, 2) + '\n']);
}

function main() {
  const check = process.argv.includes('--check');
  let stale = 0;
  for (const [file, text] of outputs()) {
    const target = path.join(OUT, file);
    const current = fs.existsSync(target) ? fs.readFileSync(target, 'utf8') : null;
    if (check) {
      if (current !== text) {
        console.error(`${file} is out of date; run npm run build`);
        stale++;
      }
    } else if (current !== text) {
      fs.writeFileSync(target, text);
      console.log(`wrote syntaxes/${file}`);
    }
  }
  if (stale) process.exit(1);
}

main();
