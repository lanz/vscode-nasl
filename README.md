# NASL for Visual Studio Code

Language support for NASL, the Nessus Attack Scripting Language (`.nasl`, `.inc`,
`.static`), and for Nessus compliance audit files (`.audit`).

This is an independent project. It isn't made, endorsed or supported by Tenable,
and Nessus is a trademark of Tenable, Inc.

- **Syntax highlighting** for modern NASL, including objects, namespaces and array
  literals, the engine's builtin functions and constants, and regular expressions
  inside strings. Audit files get their tags, keys and values highlighted, plus
  regexes, and the keywords and operators of SQL, shell and XML values.
- **Outline and Go to Symbol** (Ctrl+Shift+O). For NASL it lists namespaces,
  objects and functions. For audit files it lists the check structure, with each
  check named after its description.
- **Snippets**, such as a script description block (`description`), functions,
  objects and loops, and audit `custom_item`, `report` and `if` blocks.
- Comment toggling, bracket matching, auto-closing and indentation.

The grammars are ports of the [NASL package for Sublime Text][sublime].

[sublime]: https://github.com/lanz/sublimetext-nasl

## Requirements

Visual Studio Code 1.75 or later.

## Installation

Install **NASL** from the Extensions view, or from a VSIX with
`code --install-extension nasl-<version>.vsix`.

## Development

The grammars are written in YAML in `syntaxes/src/`. `npm run build` turns them
into the JSON that VS Code loads, filling in the builtin lists from `dev/data/`
and generating the grammar for the body of Windows audit blocks. Commit the
generated JSON along with the YAML.

- `npm test` checks the JSON is up to date, then runs the grammar tests in
  `test/grammar/` (with [vscode-tmgrammar-test][tmtest], on VS Code's own
  TextMate engine) and the outline tests.
- `npm run corpus -- <files or folders>` runs the grammars over real files and
  reports any that leave a block, string or comment open.
- `node dev/dump_tokens.js <file>` prints the scopes of every token.
- `npm run package` builds the VSIX.

[tmtest]: https://github.com/PanAeon/vscode-tmgrammar-test

## Issues

Submit a ticket here https://github.com/lanz/vscode-nasl/issues
