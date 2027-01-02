'use strict';

/**
 * The extension's only code: outline and Go to Symbol for NASL and audit files.
 *
 * Highlighting, comments, brackets, indentation, and snippets are all declarative
 * (see package.json). VS Code builds the outline from a DocumentSymbolProvider,
 * not from grammar scopes, so the symbols come from the small scanners in
 * nasl-symbols.js and audit-symbols.js.
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const vscode = require('vscode');
const { naslSymbols } = require('./nasl-symbols');
const { auditSymbols } = require('./audit-symbols');

const KINDS = {
  namespace: vscode.SymbolKind.Namespace,
  object: vscode.SymbolKind.Class,
  function: vscode.SymbolKind.Function,
  method: vscode.SymbolKind.Method,
  constructor: vscode.SymbolKind.Constructor,
  module: vscode.SymbolKind.Module,
  package: vscode.SymbolKind.Package,
  struct: vscode.SymbolKind.Struct,
  property: vscode.SymbolKind.Property,
  event: vscode.SymbolKind.Event,
};

function range(r) {
  return new vscode.Range(r.start.line, r.start.character, r.end.line, r.end.character);
}

function convert(symbols) {
  return symbols.map((s) => {
    const symbol = new vscode.DocumentSymbol(
      s.name || '(unnamed)', s.detail, KINDS[s.kind], range(s.range), range(s.selectionRange));
    symbol.children = convert(s.children);
    return symbol;
  });
}

function provider(find) {
  return {
    provideDocumentSymbols(document) {
      return convert(find(document.getText()));
    },
  };
}

function activate(context) {
  context.subscriptions.push(
    vscode.languages.registerDocumentSymbolProvider(
      { language: 'nasl' }, provider(naslSymbols), { label: 'NASL' }),
    vscode.languages.registerDocumentSymbolProvider(
      { language: 'tnsaudit' }, provider(auditSymbols), { label: 'TNS Audit' }),
  );
}

function deactivate() {}

module.exports = { activate, deactivate };
