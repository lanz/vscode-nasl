'use strict';

/**
 * Tests for the outline scanners. They are plain functions, so this runs in
 * Node without VS Code.
 *
 * Run:  node test/test_symbols.js
 *
 * Copyright (C) 2027 Lance Duvall
 * SPDX-License-Identifier: MIT
 * Project: <https://github.com/lanz/vscode-nasl>
 * Licensed under the MIT License.
 * See LICENSE, or <https://opensource.org/license/mit>.
 */

const assert = require('assert');
const { naslSymbols } = require('../src/nasl-symbols');
const { auditSymbols } = require('../src/audit-symbols');

// [kind, name, children] trees, ignoring ranges
function shape(symbols) {
  return symbols.map((s) => (s.children.length ? [s.kind, s.name, shape(s.children)] : [s.kind, s.name]));
}

let failed = 0;
function test(name, fn) {
  try {
    fn();
    console.log(`ok - ${name}`);
  } catch (err) {
    failed++;
    console.log(`not ok - ${name}\n${err.message}`);
  }
}

test('NASL: functions, namespaces, objects, methods, constructors', () => {
  const text = [
    'function top(a, &b) { var x = {"k": 1}; if (x) { return x; } }',
    'namespace lib {',
    '  function encode_value(pad) {',
    '    var f = function (y) { return y; };',
    '  }',
    '  object fast_counter : lib::counter {',
    '    var total;',
    '    function fast_counter() : super(_FCT_ANON_ARGS[0]) { this.total = 1; }',
    '    function ~fast_counter() {}',
    '    public function count() { return 1; }',
    '    private static function reset(v) { total = v; }',
    '  }',
    '}',
    'namespace a::b { function c() {} }',
  ].join('\n');
  assert.deepStrictEqual(shape(naslSymbols(text)), [
    ['function', 'top'],
    ['namespace', 'lib', [
      ['function', 'encode_value'],
      ['object', 'fast_counter', [
        ['constructor', 'fast_counter'],
        ['constructor', '~fast_counter'],
        ['method', 'count'],
        ['method', 'reset'],
      ]],
    ]],
    ['namespace', 'a::b', [['function', 'c']]],
  ]);
});

test('NASL: ranges run from the keyword to the closing brace', () => {
  const [ns] = naslSymbols('namespace n {\n  function f() {\n  }\n}\n');
  assert.deepStrictEqual(ns.range, { start: { line: 0, character: 0 }, end: { line: 3, character: 1 } });
  assert.deepStrictEqual(ns.selectionRange.start, { line: 0, character: 10 });
  assert.deepStrictEqual(ns.children[0].range.end, { line: 2, character: 3 });
});

test('NASL: braces and keywords in strings and comments are ignored', () => {
  const text = [
    '# function fake() {',
    'x = "{ function nope() {";',
    "y = 'it''s \\' } object Z {';",
    '/* namespace q { */',
    'object = 5;',
    'function real() {}',
  ].join('\n');
  assert.deepStrictEqual(shape(naslSymbols(text)), [['function', 'real']]);
});

test('NASL: an unclosed function runs to the end of the text', () => {
  const [f] = naslSymbols('function f() {\n  x = 1;\n');
  assert.deepStrictEqual(f.range.end, { line: 2, character: 0 });
});

test('audit: checks are named after their descriptions', () => {
  const text = [
    '#<ui_metadata>',
    '#<custom_item> not real </custom_item>',
    '<check_type:"Unix">',
    '<if>',
    '  <condition type:"AND">',
    '    <custom_item>',
    '      type        : CMD_EXEC',
    '      description : "Check one"',
    '      cmd         : "echo \\"<custom_item>\\""',
    '    </custom_item>',
    '  </condition>',
    '  <then>',
    '    <report type:"PASSED">',
    '      description : "All good"',
    '      info        : "multi',
    '      </custom_item> inside a string"',
    '    </report>',
    '  </then>',
    '</if>',
    '<item>',
    '  name: "Minimum password length"',
    '  value: [8..MAX]',
    '</item>',
    '</check_type>',
  ].join('\n');
  assert.deepStrictEqual(shape(auditSymbols(text)), [
    ['module', 'check_type: Unix', [
      ['struct', 'if', [
        ['struct', 'condition: AND', [['property', 'Check one']]],
        ['struct', 'then', [['event', 'PASSED: All good']]],
      ]],
      ['property', 'Minimum password length'],
    ]],
  ]);
});

test('audit: a Windows path ending in a backslash does not hide the next tag', () => {
  const text = [
    '<check_type:"Windows" version:"2">',
    '<group_policy:"GP">',
    '<custom_item>',
    '  description : "One"',
    '  reg_key     : "HKLM\\Software\\"',
    '</custom_item>',
    '<custom_item>',
    '  description : "Two"',
    '</custom_item>',
    '</group_policy>',
    '</check_type>',
  ].join('\n');
  assert.deepStrictEqual(shape(auditSymbols(text)), [
    ['module', 'check_type: Windows', [
      ['package', 'group_policy: GP', [['property', 'One'], ['property', 'Two']]],
    ]],
  ]);
});

test('audit: </item> closes <custom_item>, and unknown tags are skipped', () => {
  const text = [
    '<check_type:"Windows">',
    '<custom_item>',
    '  description : "Mixed"',
    '  <user:"Administrators">',
    '  </user>',
    '</item>',
    '<file_acl:"x">',
    '</acl>',
    '</check_type>',
  ].join('\n');
  const [ct] = auditSymbols(text);
  assert.deepStrictEqual(shape([ct]), [['module', 'check_type: Windows', [['property', 'Mixed']]]]);
  assert.deepStrictEqual(ct.children[0].range.end, { line: 5, character: 7 });
});

if (failed) {
  console.log(`\n${failed} failed`);
  process.exit(1);
}
