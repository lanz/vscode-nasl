# NASL for Visual Studio Code

Language support for NASL, the Nessus Attack Scripting Language, and for Nessus
compliance audit files: syntax highlighting, an outline and Go to Symbol, snippets,
and comment, bracket, and indentation settings.

The NASL grammar follows the language as it is written today, with objects,
namespaces, array literals, and anonymous functions, and it is built around the
parts of NASL that a generic C-like grammar gets wrong: the two kinds of string,
`{` meaning either a block or an array, and words that are only keywords in some
positions. The audit grammar handles the tag-and-`key : value` structure of
`.audit` files, including the different quoting rules inside Windows checks.

Use Sublime Text? You can get [NASL for Sublime Text][sublime], which is also on
Package Control as **NASL**. The grammars in this extension are ports of that
package's syntaxes, and the two share their tests.

[sublime]: https://github.com/lanz/sublime-nasl

## Contents

- [Supported files](#supported-files)
- [Requirements](#requirements)
- [Installation](#installation)
- [Usage](#usage)
- [What the NASL grammar understands](#what-the-nasl-grammar-understands)
- [What the audit grammar understands](#what-the-audit-grammar-understands)
- [Scopes for themes](#scopes-for-themes)
- [Known limitations](#known-limitations)
- [Development](#development)
- [Issues](#issues)
- [License](#license)
- [Disclaimer](#disclaimer)

## Supported files

| Language | ID | Extensions | Also detected by a first line of |
|---|---|---|---|
| **NASL** | `nasl` | `.nasl`, `.inc`, `.static` | `#%NASL_MIN_LEVEL` or `if (description)` |
| **TNS Audit** | `tnsaudit` | `.audit` | `<check_type:` |

If another extension also claims `.inc`, pick the language from the status bar, or
set it in your settings:

```json
"files.associations": { "*.inc": "nasl" }
```

## Requirements

Visual Studio Code 1.75 or later. The extension has no dependencies and doesn't
need Nessus or any other Tenable software.

## Installation

In the Extensions view (Ctrl+Shift+X), search for **NASL** and install the one
published by `lanz`, or run:

```sh
code --install-extension lanz.nasl
```

To install a build of your own, run `npm run package` (see
[Development](#development)) and install the VSIX:

```sh
code --install-extension nasl-1.0.0.vsix
```

## Usage

| To | Use |
|---|---|
| See the structure of the file | The **Outline** view in the Explorer, the breadcrumbs, or sticky scroll |
| Jump to a function, object, namespace, or audit check | *Go to Symbol in Editor*, Ctrl+Shift+O (Cmd+Shift+O on macOS) |
| Insert a snippet | Type its prefix, or run *Snippets: Insert Snippet* |
| Toggle a line comment (`#` in both languages) | Ctrl+/ (Cmd+/) |
| Toggle a block comment (`/* */`, NASL only) | Shift+Alt+A (Shift+Option+A) |

**Outline.** For NASL the outline lists namespaces, objects, functions, methods, and
constructors, nested as they are in the source. Anonymous functions and plain
blocks aren't listed. For audit files it lists the check structure:
`check_type: Windows`, `group_policy`, the `if`/`condition`/`then`/`else` blocks,
and each `custom_item`, `item`, and `report`, named by its `description` (or, for an
`item`, its `name`). Strings and comments are skipped, so braces and tags inside
them don't confuse it.

**Snippets.**

| Prefix | Language | Inserts |
|---|---|---|
| `description` | NASL | An `if (description) { ... }` block with the usual `script_*` calls |
| `attr` | NASL | A `script_set_attribute(attribute:..., value:...)` call |
| `function` | NASL | A function with a `@param`/`@return` doc comment |
| `namespace`, `object` | NASL | A namespace, or an object with a constructor |
| `foreach`, `for`, `if`, `switch` | NASL | Control-flow blocks |
| `check_type` | Audit | An audit's outer block, with a choice of check type |
| `group_policy` | Audit | A Windows `group_policy` block |
| `custom_item`, `item`, `report` | Audit | A check with its common keys |
| `if` | Audit | An `if`/`condition`/`then`/`else` block |

**Editing.** Brackets auto-close, and so do quotes outside strings and comments.
Indentation follows brackets in NASL, including the one-line body of a braceless
`if`, `else`, `for`, `foreach`, or `while`. In audit files it follows opening and
closing tags, and check and conditional blocks fold at their tags.

## What the NASL grammar understands

```nasl
include("example_utils.inc");

namespace lib {
  object counter : base::counter {
    var values;
    function counter() : super(_FCT_ANON_ARGS[0]) { this.values = {}; }
    public function add(name, value) { this.values[name] = value; }
  }
}

c = new lib::counter();
c.add(name:'port', value:{'tcp': [22, 443]});
if (banner =~ "^SSH-[0-9.]+-OpenSSH_([0-9.]+)")
  ver = pregmatch(pattern:"OpenSSH_([0-9.]+)", string:banner);
foreach (var k in keys(c.values)) display(k, '\n');
```

**Pure and impure strings.** A single-quoted string is "pure": escapes such as
`\n`, `\x41`, `\101`, and `\'` are expanded at compile time. The grammar highlights
each recognized escape and marks an unknown one (`'\q'`) as
`invalid.deprecated`. A double-quoted string is "impure": backslashes are kept as
they are and a double quote can't be escaped, so `"C:\Windows\"` is a complete
string. Strings may span lines.

**Blocks and array literals.** `{` opens a block in statement position and an
array literal in expression position: after `=` or a compound assignment, after
`return` and `case`, and inside parentheses, arguments, and lists. Array keys
(`{'key': 1, other: 'x', 3: l[0]}`) are scoped as keys, and `[1, 'two']` is a list
literal unless it directly follows a name or a closing bracket, where it's an
index. A missing semicolon ends the expression at the next statement keyword, so
one typo doesn't recolor the rest of the file.

**Colons.** `name:` is a named argument in a call, a key in an array literal, the
inheritance marker in `object Name : Base`, and the start of a superclass
constructor call in `function Name() : super(...)`. `::` is namespace
qualification, and a leading `::` (`::get_timeout()`) names the global scope.

**Contextual keywords.** `object`, `default`, `in`, `of`, and `var` are only keywords
where they can be. `in` and `of` are operators in `foreach (var x in list)` and
`for (var v of arr)`, but `var in, out;` declares two variables, and
`object = 5;` and `f(default:443)` use them as ordinary names.

**Declarations.** `namespace`, including qualified names such as
`namespace a::b`; `object`, with inheritance; `function`, with `public`,
`private`, `protected`, and `static` modifiers, reference parameters
(`&result`), and default values; anonymous functions; the variable
declarations `local_var`, `global_var`, `var`, and `const`; and `include` and
`include_if`.

**Calls and names.** The engine's builtin functions and constants are scoped as
`support.function.builtin` and `support.constant.builtin`, except when qualified
(`ns::close()` is the namespace's own function). Other calls, method calls
(`obj.add(`), function references (`@callback`, `@ns::callback`), and `new Name(...)`
have their own scopes, and ALL_CAPS names are scoped as constants.

**Regular expressions.** The double-quoted string after `=~` or `!~`, and after a
`pattern:`, `regex:`, or `re:` argument, is highlighted as a regex: classes,
escapes, anchors, quantifiers, alternation, and groups. Each bracket and each class
is matched as a token of its own rather than as a nested region, so an unbalanced
`(` in a pattern can't run past the closing quote.

**Operators and directives.** `><` and `>!<` (substring match), `>>>` and `>>>=`,
`**`, `switch[=~] (x)` with its comparison operator, `#%NASL_MIN_LEVEL`,
`#pragma` lines, and `@param [type]` / `@return` tags in doc comments.

## What the audit grammar understands

An audit file looks like XML but isn't. Blocks are angle-bracket tags whose
attributes are written `name:"value"`, and the body of a check is a list of
`key : value` lines. See Tenable's public
[compliance checks reference](https://docs.tenable.com/nessus/compliance-checks-reference/)
for the format.

```
<check_type:"Unix">
<custom_item>
  type        : CMD_EXEC
  description : "Ensure the firewall service is enabled"
  cmd         : "systemctl is-enabled firewalld | awk '{print} END {if (NR == 0) print \"none\"}'"
  expect      : "^enabled$"
  reference   : "800-53|SC-7,CSF|PR.AC-5"
</custom_item>
</check_type>
```

- **Values:** quoted strings that may span lines, bare constants (`CMD_EXEC`,
  `CAN_NOT_BE_NULL`), `YES`/`NO`/`NULL`/`MIN`/`MAX`, numbers, `[MIN..MAX]` ranges,
  expressions joined with `||` and `&&`, and `@VARIABLE@` placeholders.
- **Embedded languages:** `regex`, `not_regex`, `expect`, `not_expect`, `context`,
  `regex_replace`, and `match` values, and `regex:"..."` inside a value, are
  highlighted as regexes. `sql_request`, `cmd`, and `xsl_stmt` values get the
  keywords, strings, variables, and operators of SQL, shell, and XML.
- **References:** `reference : "800-53|AC-2,CSF|PR.AC-1"` separates each framework
  from its control ID.
- **Commented metadata:** the `<ui_metadata>` tags inside the leading comment
  block are highlighted as tags.

**The Windows backslash rule.** Outside Windows checks, `\"` inside a
double-quoted string is an escaped quote. Windows audits write registry and file
paths with single backslashes, and the Windows parser keeps a backslash before a
quote as it is, so `reg_key : "HKLM\SOFTWARE\Microsoft\"` ends at its last quote.
A grammar that treated `\"` as an escape there would run the string on into the
next line and miscolor the rest of the file. So the body of a
`<check_type:"Windows">` block is handed to a second grammar,
`source.tnsaudit.windows`, which is the audit grammar with only its double-quoted
strings changed. Single-quoted strings still escape there, as in
`'$x = \'Fail\''`. The outline follows the same rule.

## Scopes for themes

The grammars use standard TextMate scope names, so any theme works. A few scopes
are specific enough that you may want to style them with
`editor.tokenColorCustomizations`:

| Scope | What it marks |
|---|---|
| `support.function.builtin.nasl`, `support.constant.builtin.nasl` | Engine builtins |
| `variable.other.constant.nasl` | ALL_CAPS names and `const` declarations |
| `invalid.deprecated.unknown-escape.nasl` | An unrecognized escape in a single-quoted string |
| `keyword.operator.substring.nasl` | `><` and `>!<` |
| `string.regexp.nasl`, `string.regexp.tnsaudit` | Regex strings |
| `variable.other.placeholder.tnsaudit` | `@VARIABLE@` placeholders |
| `entity.name.label.framework.tnsaudit`, `constant.other.control-id.tnsaudit` | The parts of a `reference` value |

For example:

```json
"editor.tokenColorCustomizations": {
  "textMateRules": [
    { "scope": "support.function.builtin.nasl", "settings": { "fontStyle": "italic" } }
  ]
}
```

To see the scopes under the cursor, run *Developer: Inspect Editor Tokens and
Scopes*.

## Known limitations

- **It's a grammar and an outline, not a language server.** There's no error
  checking, completion, hover, go-to-definition across `include` files, or
  *Go to Symbol in Workspace*.
- **Builtins are recognized by name.** A function of your own with a builtin's name
  is colored as a builtin unless you call it with a namespace prefix. Library
  functions from `.inc` files are ordinary calls. The builtin lists may lag behind
  the engine.
- **Regex highlighting depends on context.** Only double-quoted strings in the
  positions listed above are treated as regexes. Single-quoted strings never are,
  because their escapes are expanded before the regex engine sees them, and
  neither is a pattern passed positionally or built up from pieces.
- **Block or array is decided by position.** The rules above cover the forms in
  real code, but an unusual layout can still put a `{` in the wrong context.
- **SQL, shell, and XML are highlighted with simple token rules**, not VS Code's
  own grammars for those languages. A TextMate grammar can't stop an embedded
  grammar at the closing quote of an audit string, so an unclosed quote or `$(`
  in a command would otherwise color the rest of the file. They're recognized only
  in double-quoted `sql_request`, `cmd`, and `xsl_stmt` values.
- **The Windows rule needs the tag on one line.** It applies when a
  `<check_type:"Windows...">` tag, with at most two more attributes, is on a single
  line.

## Development

```sh
npm install
npm run build      # regenerate syntaxes/*.json from syntaxes/src/*.yaml
npm test           # check the JSON is current, then run the grammar and outline tests
npm run package    # build the VSIX
```

| Path | What it is |
|---|---|
| `syntaxes/src/*.tmLanguage.yaml` | The grammar sources. Edit these. |
| `syntaxes/*.tmLanguage.json` | Generated by `npm run build`. Commit them with the YAML. |
| `dev/data/` | The builtin function and constant lists, one name per line |
| `src/` | The outline: `extension.js` registers it, `nasl-symbols.js` and `audit-symbols.js` are small lexers that find the symbols |
| `snippets/`, `language-configuration/` | Snippets, and comment, bracket, indentation, and folding settings |
| `test/grammar/` | Grammar tests |
| `test/test_symbols.js` | Outline tests, in plain Node without VS Code |

**Grammars.** VS Code loads only JSON grammars, but JSON has no comments and can't
reuse a regex, so the grammars are written in YAML. `dev/build_grammars.js`
replaces each `{{name}}` with its entry under `variables`, fills in
`{{builtin_functions}}` and `{{builtin_constants}}` from `dev/data/`, and builds
the Windows audit grammar by applying the `windows` overrides in
`tnsaudit.tmLanguage.yaml`. `npm test` fails if the JSON is out of date.

**Tests.** The grammar tests use
[vscode-tmgrammar-test](https://github.com/PanAeon/vscode-tmgrammar-test), which
runs VS Code's own TextMate engine. Each assertion line checks the scopes of the
line above it, in the same format as Sublime Text syntax tests.

**Other tools.**

- `npm run corpus -- <files or folders>` runs the grammars over your own NASL or
  audit files and reports any file where a block, string, or comment is left open,
  at the first line where it went wrong. Use `@list.txt` to pass a list of paths.
- `node dev/dump_tokens.js <file>` prints the scopes of every token.
- `python dev/make_icon.py` redraws `images/icon.png`. It needs Pillow; nothing
  else does.

If you change a grammar, please make the same change in
[NASL for Sublime Text][sublime]. These grammars are ports of its syntaxes, and the
two projects keep their tests and builtin lists in step.

## Issues

Report bugs and requests at
[github.com/lanz/vscode-nasl/issues](https://github.com/lanz/vscode-nasl/issues).
A few lines that highlight wrongly, with the scope you expected (from *Inspect
Editor Tokens and Scopes*), make a bug easy to fix. Don't paste code you aren't
allowed to share; a minimal reproduction is better anyway.

## License

Copyright (C) 2027 [Lance Duvall](https://github.com/lanz).

Licensed under the [MIT License](https://github.com/lanz/vscode-nasl/blob/main/LICENSE).

## Disclaimer

This is an independent open source community project. It is not an official
Tenable product and is not affiliated with, sponsored by, endorsed by, or supported
by Tenable, Inc.

Tenable, Nessus, and other Tenable product names are trademarks or registered
trademarks of Tenable, Inc. Visual Studio Code and Sublime Text are trademarks of
their respective owners. Other names may be trademarks of their respective owners.
