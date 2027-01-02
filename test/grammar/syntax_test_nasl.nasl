// SYNTAX TEST "source.nasl" "NASL grammar"

###[ COMMENTS ]#################################################################

# a line comment
//<- comment.line.nasl punctuation.definition.comment.nasl

// a C++ style comment
//<- comment.line.nasl punctuation.definition.comment.nasl

/* a block
   comment */
//^^^^^^^^^^ comment.block.nasl
//         ^^ punctuation.definition.comment.end.nasl
x = 1;
//<- variable.other.nasl - comment

##
# Encode data.
#
# @param [data:string] the data
//^^^^^^ keyword.other.documentation.nasl
//       ^^^^^^^^^^^^^ storage.type.documentation.nasl
# @return [data|NULL] encoded data, or mail me at someone@example.com
//^^^^^^^ keyword.other.documentation.nasl
//                                                     ^^^^^^^^^^^^ - keyword
##

# @FLAGS@
//^^^^^^^ keyword.other.marker.nasl

# @example-note
//^^^^^^^^^^^^^ keyword.other.documentation.nasl

#pragma option(setting)
//<- meta.preprocessor.pragma.nasl keyword.directive.pragma.nasl punctuation.definition.directive.nasl
// <- keyword.directive.pragma.nasl
//      ^^^^^^ entity.name.pragma.nasl
//             ^^^^^^^ entity.name.pragma.nasl
#pragma flags(x:true)
//            ^ variable.parameter.nasl

###[ DESCRIPTION BLOCK ]########################################################

if (description)
//<- keyword.control.conditional.nasl
// ^^^^^^^^^^^^^ meta.group.nasl
//  ^^^^^^^^^^^ variable.language.nasl
{
//<- meta.block.nasl punctuation.section.block.begin.nasl
  script_id(123456);
//^^^^^^^^^ meta.function-call.identifier.nasl support.function.builtin.nasl
//         ^ punctuation.section.arguments.begin.nasl
//          ^^^^^^ meta.function-call.arguments.nasl constant.numeric.integer.decimal.nasl
//                ^ punctuation.section.arguments.end.nasl
//                 ^ punctuation.terminator.statement.nasl
  script_set_attribute(attribute:"cvss3_vector", value:"CVSS:3.0/AV:N");
//                     ^^^^^^^^^ variable.parameter.nasl
//                              ^ punctuation.separator.key-value.nasl
//                               ^^^^^^^^^^^^^^ string.quoted.double.nasl
//                                               ^^^^^ variable.parameter.nasl
//                                                     ^^^^^^^^^^^^^^^ string.quoted.double.nasl - variable
  script_category(ACT_GATHER_INFO);
//                ^^^^^^^^^^^^^^^ support.constant.builtin.nasl
  exit(0);
//^^^^ support.function.builtin.nasl
}
//<- meta.block.nasl punctuation.section.block.end.nasl

include("example_utils.inc");
//<- keyword.control.import.nasl
//      ^^^^^^^^^^^^^^^^^^^ string.quoted.double.nasl
include_if("x.inc", 6400, 7000);
//^^^^^^^^ keyword.control.import.nasl
static include "lib.static";
//<- storage.modifier.nasl
//     ^^^^^^^ keyword.control.import.nasl

###[ STRINGS ]##################################################################

s = 'pure\n\x41\101\\\'z\q';
//  ^^^^^^^^^^^^^^^^^^^^^^^ string.quoted.single.nasl
//       ^^ constant.character.escape.nasl
//         ^^^^ constant.character.escape.nasl
//             ^^^^ constant.character.escape.nasl
//                 ^^ constant.character.escape.nasl
//                   ^^ constant.character.escape.nasl
//                      ^^ invalid.deprecated.unknown-escape.nasl
s = "C:\Windows\";
//  ^^^^^^^^^^^^^ string.quoted.double.nasl
//     ^^ - constant.character.escape
//              ^ punctuation.definition.string.end.nasl
//               ^ punctuation.terminator.statement.nasl - string
s = 'a # not a comment';
//     ^^^^^^^^^^^^^^^ string.quoted.single.nasl - comment
s = 'line one
line two';
//<- string.quoted.single.nasl
s = "abc" "def";
//  ^^^^^ string.quoted.double.nasl
//        ^^^^^ string.quoted.double.nasl

###[ NUMBERS AND CONSTANTS ]####################################################

n = 0x1F + 017 + 42 + 0;
//  ^^^^ constant.numeric.integer.hexadecimal.nasl
//  ^^ constant.numeric.base.nasl
//         ^^^ constant.numeric.integer.octal.nasl
//               ^^ constant.numeric.integer.decimal.nasl
//                    ^ constant.numeric.integer.decimal.nasl
b = TRUE || false || NULL;
//  ^^^^ constant.language.boolean.nasl
//       ^^ keyword.operator.logical.nasl
//          ^^^^^ constant.language.boolean.nasl
//                   ^^^^ constant.language.null.nasl
args = _FCT_ANON_ARGS[0];
//     ^^^^^^^^^^^^^^ variable.language.nasl
//                   ^^^ meta.brackets.nasl
sev = LEVEL_HIGHEST;
//    ^^^^^^^^^^^^^ variable.other.constant.nasl
port = get_kb_item("Example/key1");
//     ^^^^^^^^^^^ support.function.builtin.nasl
f = my_helper(a:1);
//  ^^^^^^^^^ variable.function.nasl
g(FCT_ARGS(list));
//^^^^^^^^ keyword.operator.spread.nasl

###[ OPERATORS ]################################################################

if ("foo" >< banner && "bar" >!< banner) x++;
//        ^^ keyword.operator.substring.nasl
//                  ^^ keyword.operator.logical.nasl
//                           ^^^ keyword.operator.substring.nasl
//                                        ^^ keyword.operator.arithmetic.increment-decrement.nasl
if (banner =~ "^SSH-[0-9.]+") exit(0);
//         ^^ keyword.operator.regex.nasl
//            ^ string.quoted.double.nasl punctuation.definition.string.begin.nasl
//             ^^^^^^^^^^^^ string.quoted.double.nasl string.regexp.nasl
//                         ^ string.quoted.double.nasl punctuation.definition.string.end.nasl
if (banner !~ 'x') exit(0);
//         ^^ keyword.operator.regex.nasl
//            ^^^ string.quoted.single.nasl
x = a >>> 2 ** 3 << 1;
//    ^^^ keyword.operator.bitwise.shift.nasl
//          ^^ keyword.operator.arithmetic.exponent.nasl
//               ^^ keyword.operator.bitwise.shift.nasl
x >>>= 1;
//^^^^ keyword.operator.assignment.augmented.nasl
x += 'a';
//^^ keyword.operator.assignment.augmented.nasl
if (a <= b || a == b || a != b || !a) {}
//    ^^ keyword.operator.comparison.nasl
//              ^^ keyword.operator.comparison.nasl
//                        ^^ keyword.operator.comparison.nasl
//                                ^ keyword.operator.logical.nasl
cb = @my_callback;
//   ^ keyword.operator.reference.nasl
//    ^^^^^^^^^^^ variable.function.nasl
cb = @ns::my_callback;
//    ^^ variable.namespace.nasl
//      ^^ punctuation.accessor.double-colon.nasl
//        ^^^^^^^^^^^ variable.function.nasl

###[ REGEX ARGUMENTS ]##########################################################

m = pregmatch(pattern:"^Server: (.+)$", string:banner, icase:TRUE);
//  ^^^^^^^^^ support.function.builtin.nasl
//            ^^^^^^^ variable.parameter.nasl
//                    ^ punctuation.definition.string.begin.nasl
//                     ^^^^^^^^^^^^^^ string.regexp.nasl
//                                   ^ punctuation.definition.string.end.nasl
//                                      ^^^^^^ variable.parameter.nasl
//                                                     ^^^^^ variable.parameter.nasl
m = ereg(pattern:'^x\.y', string:s);
//               ^^^^^^^ string.quoted.single.nasl - source.regexp

###[ LISTS AND ARRAYS ]#########################################################

l = [1, 'two', [3]];
//  ^^^^^^^^^^^^^^^ meta.sequence.nasl
//  ^ punctuation.section.sequence.begin.nasl
//             ^^^ meta.sequence.nasl meta.sequence.nasl
//                ^ punctuation.section.sequence.end.nasl
a = {'key': 1, other: 'x', 3: l[0]};
//  ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^ meta.mapping.nasl
//  ^ punctuation.section.mapping.begin.nasl
//   ^^^^^ string.quoted.single.nasl
//        ^ punctuation.separator.key-value.nasl
//             ^^^^^ meta.mapping.key.nasl string.unquoted.nasl
//                  ^ punctuation.separator.key-value.nasl
//                         ^ constant.numeric.integer.decimal.nasl
//                          ^ punctuation.separator.key-value.nasl
//                             ^^^ meta.brackets.nasl
//                                ^ punctuation.section.mapping.end.nasl
item_data = {
  'groups': [
    {
      'element': {'name': 'Example App', 'type': 'app'},
//    ^^^^^^^^^ meta.mapping.nasl meta.sequence.nasl meta.mapping.nasl string.quoted.single.nasl
      'item_values': [ {'first_value':'1.00', 'final_value_x': '2.0.0'} ]
    }
  ]
};
//<- punctuation.section.mapping.end.nasl
x = a.b.c;
//   ^ punctuation.accessor.dot.nasl
//    ^ variable.other.member.nasl
//      ^ variable.other.member.nasl
return {'a': 1};
//<- keyword.control.flow.return.nasl
//     ^^^^^^^^ meta.mapping.nasl

###[ CONTROL FLOW ]#############################################################

foreach var item (list) { display(item); }
//<- keyword.control.loop.nasl
//      ^^^ storage.type.variable.nasl
//                      ^^^^^^^^^^^^^^^^^^ meta.block.nasl
foreach (var k in keys(arr)) {}
//       ^^^ storage.type.variable.nasl
//             ^^ keyword.operator.word.nasl
//                ^^^^ support.function.builtin.nasl
for (var v of arr) {}
//         ^^ keyword.operator.word.nasl
for (i = 0; i < max_index(l); i++) {}
//        ^ punctuation.separator.nasl
//            ^ keyword.operator.comparison.nasl
repeat { i--; } until (i <= 0);
//<- keyword.control.loop.nasl
//              ^^^^^ keyword.control.loop.nasl
do { i++; } while (i < 10);
//<- keyword.control.loop.nasl
//          ^^^^^ keyword.control.loop.nasl
while (TRUE) { break; continue; }
//             ^^^^^ keyword.control.flow.nasl
//                    ^^^^^^^^ keyword.control.flow.nasl
switch (x)
//<- keyword.control.conditional.nasl
{
  case 1:
//^^^^ keyword.control.conditional.case.nasl
//      ^ punctuation.separator.case.nasl
  case 'a', ns::VALUE:
//     ^^^ string.quoted.single.nasl
//          ^^ variable.namespace.nasl
//            ^^ punctuation.accessor.double-colon.nasl
//                   ^ punctuation.separator.case.nasl
    y = {'a': 1};
//      ^^^^^^^^ meta.mapping.nasl
    break;
  default:
//^^^^^^^ keyword.control.conditional.default.nasl
//       ^ punctuation.separator.case.nasl
    y = 0;
}
switch[=~](banner) { case "x": break; }
//<- keyword.control.conditional.nasl
//    ^ punctuation.section.brackets.begin.nasl
//     ^^ keyword.operator.nasl
//       ^ punctuation.section.brackets.end.nasl
//                   ^^^^ keyword.control.conditional.case.nasl
//                        ^^^ string.quoted.double.nasl
//                           ^ punctuation.separator.case.nasl
else if (x) {}
//<- keyword.control.conditional.nasl
//   ^^ keyword.control.conditional.nasl

###[ VARIABLES ]################################################################

local_var a, b = 2;
//<- storage.type.variable.nasl
global_var g = {};
//<- storage.type.variable.nasl
//             ^^ meta.mapping.nasl
var v = 1;
//<- storage.type.variable.nasl
var = 3;
//<- variable.other.nasl
const MAX_RETRIES = 5;
//<- storage.modifier.const.nasl
//    ^^^^^^^^^^^ variable.other.constant.nasl
const var LIMIT = 10;
//    ^^^ storage.type.variable.nasl
//        ^^^^^ variable.other.constant.nasl

###[ FUNCTIONS ]################################################################

function get_port(default, &result)
//<- meta.function.nasl storage.type.function.nasl
//       ^^^^^^^^ entity.name.function.nasl
//               ^ punctuation.section.parameters.begin.nasl
//                ^^^^^^^ meta.function.parameters.nasl variable.parameter.nasl
//                       ^ punctuation.separator.parameters.nasl
//                         ^ storage.modifier.reference.nasl
//                          ^^^^^^ variable.parameter.nasl
//                                ^ punctuation.section.parameters.end.nasl
{
//<- meta.function.nasl meta.block.nasl punctuation.section.block.begin.nasl
  local_var ret = {};
//                ^^ meta.mapping.nasl
  if (isnull(default)) return NULL;
//    ^^^^^^ support.function.builtin.nasl
  return ret;
}
//<- meta.function.nasl meta.block.nasl punctuation.section.block.end.nasl

public function exported() {}
//<- storage.modifier.nasl
//     ^^^^^^^^ storage.type.function.nasl
//              ^^^^^^^^ entity.name.function.nasl

static function helper()
{
  return FUNCTION_NAME + ':' + LINE_NUMBER;
//       ^^^^^^^^^^^^^ variable.language.nasl
//                             ^^^^^^^^^^^ variable.language.nasl
}

double = function(x) { return x * 2; };
//       ^^^^^^^^ storage.type.function.nasl
//               ^ punctuation.section.parameters.begin.nasl
//                ^ variable.parameter.nasl
//                     ^^^^^^^^^^^^^^^ meta.function.nasl meta.block.nasl
//                                    ^ punctuation.terminator.statement.nasl
apply(fn:function(x) { return {'v': x}; });
//    ^^ variable.parameter.nasl
//       ^^^^^^^^ storage.type.function.nasl
//                            ^^^^^^^^ meta.mapping.nasl
//                                       ^ punctuation.section.arguments.end.nasl

###[ NAMESPACES ]###############################################################

namespace lib {
//<- meta.namespace.nasl storage.type.namespace.nasl
//        ^^^ entity.name.namespace.nasl
//            ^ punctuation.section.block.begin.nasl
  function encode_url_value(pad) {
//         ^^^^^^^^^^^^^^^^ entity.name.function.nasl
    var encoded = nasl_base64_encode(_FCT_ANON_ARGS[0]);
//  ^^^ storage.type.variable.nasl
//                ^^^^^^^^^^^^^^^^^^ support.function.builtin.nasl
    return encoded;
  }
}
//<- meta.namespace.nasl punctuation.section.block.end.nasl

namespace outer::inner {
//<- meta.namespace.nasl storage.type.namespace.nasl
//        ^^^^^^^^^^^^ entity.name.namespace.nasl
//                     ^ meta.namespace.nasl punctuation.section.block.begin.nasl
  function step() {}
//         ^^^^ entity.name.function.nasl
}
//<- meta.namespace.nasl punctuation.section.block.end.nasl

r = abc::inner::collect_example_items();
//  ^^^ variable.namespace.nasl
//     ^^ punctuation.accessor.double-colon.nasl
//       ^^^^^ variable.namespace.nasl
//            ^^ punctuation.accessor.double-colon.nasl
//     ^^ punctuation.accessor.double-colon.nasl
//              ^^^^^^^^^^^^^^^^^^^^^ variable.function.nasl
r = ::global_function();
//  ^^ punctuation.accessor.double-colon.nasl
//    ^^^^^^^^^^^^^^^ variable.function.nasl
r = lib::check_all_values(item_data:item_data, severity:LEVEL_HIGHEST);
//                        ^^^^^^^^^ variable.parameter.nasl
//                                  ^^^^^^^^^ variable.other.nasl
//                                                      ^^^^^^^^^^^^^ variable.other.constant.nasl
r = parent::step();
//  ^^^^^^ variable.namespace.nasl
//        ^^ punctuation.accessor.double-colon.nasl
v = ns::sub::CONSTANT;
//  ^^ variable.namespace.nasl
//    ^^ punctuation.accessor.double-colon.nasl
//      ^^^ variable.namespace.nasl
//         ^^ punctuation.accessor.double-colon.nasl
//           ^^^^^^^^ variable.other.constant.nasl

###[ OBJECTS ]##################################################################

object counter {
//<- meta.class.nasl storage.type.class.nasl
//     ^^^^^^^ entity.name.class.nasl
//             ^ meta.class.nasl meta.block.nasl punctuation.section.block.begin.nasl
  var values;
//^^^ storage.type.variable.nasl
  function counter()
//         ^^^^^^^ entity.name.function.nasl
  {
    this.values = {};
//  ^^^^ variable.language.this.nasl
//              ^ keyword.operator.assignment.nasl
//                ^^ meta.mapping.nasl
  }
  function ~counter() {}
//         ^^^^^^^^ entity.name.function.nasl
  public function add_value(name, value)
//^^^^^^ storage.modifier.nasl
//                ^^^^^^^^^ entity.name.function.nasl
  {
    entries[name] = value;
  }
  protected function start_values() { return super.start_values(); }
//^^^^^^^^^ storage.modifier.nasl
//                                           ^^^^^ variable.language.super.nasl
//                                                 ^^^^^^^^^^^^ variable.function.member.nasl
}
//<- meta.class.nasl meta.block.nasl punctuation.section.block.end.nasl

object fast_counter : lib::counter {
//     ^^^^^^^^^^^^ entity.name.class.nasl
//                  ^ storage.modifier.extends.nasl
//                    ^^^ variable.namespace.nasl
//                       ^^ punctuation.accessor.double-colon.nasl
//                         ^^^^^^^ entity.other.inherited-class.nasl
  function fast_counter() : super(_FCT_ANON_ARGS[0])
//                        ^ punctuation.separator.nasl
//                          ^^^^^ variable.language.super.nasl
//                                ^^^^^^^^^^^^^^ variable.language.nasl
  {
  }
}

static object Base : Other {}
//<- storage.modifier.nasl
//     ^^^^^^ storage.type.class.nasl
//                 ^ storage.modifier.extends.nasl
//                   ^^^^^ entity.other.inherited-class.nasl

o = new counter(1);
//  ^^^ keyword.operator.word.new.nasl
//      ^^^^^^^ support.class.nasl
o = new lib::fast_counter();
//      ^^^ variable.namespace.nasl
//         ^^ punctuation.accessor.double-colon.nasl
//           ^^^^^^^^^^^^ support.class.nasl
o = new("counter", 1);
//  ^^^ keyword.operator.word.new.nasl
o.add_value(name:'key', value:'x');
//^^^^^^^^^ variable.function.member.nasl
//          ^^^^ variable.parameter.nasl
delete o;
//<- keyword.operator.word.delete.nasl
object = 5;
//<- variable.other.nasl

///[ MORE FORMS ]//////////////////////////////////////////////////////////////

#%NASL_MIN_LEVEL 80900
// <- meta.preprocessor.nasl punctuation.definition.directive.nasl
//^^^^^^^^^^^^^^ keyword.directive.nasl
//               ^^^^^ constant.numeric.integer.decimal.nasl
#TRUSTED 0a1b2c3d
// <- comment.line.signature.nasl punctuation.definition.comment.nasl
//^^^^^^ keyword.other.signature.nasl
//       ^^^^^^^^ comment.line.signature.nasl
#TRUST-RSA-SHA256 0a1b2c3d
//^^^^^^^^^^^^^^^ keyword.other.signature.nasl
include 'other.inc';
// <- keyword.control.import.nasl
//      ^^^^^^^^^^^ string.quoted.single.nasl
var in, out;
//  ^^ variable.other.nasl - keyword
in = _FCT_ANON_ARGS[0];
// <- variable.other.nasl
x = run_encrypt(in:_buf, object:o, default:443, namespace:n);
//              ^^ variable.parameter.nasl
//                       ^^^^^^ variable.parameter.nasl
//                                 ^^^^^^^ variable.parameter.nasl
//                                              ^^^^^^^^^ variable.parameter.nasl
foreach (key in keys(arr)) {}
//       ^^^ variable.other.nasl
//           ^^ keyword.operator.word.nasl
x = ns::close(s);
//      ^^^^^ variable.function.nasl - support
close(s);
// <- support.function.builtin.nasl
checks = [ @first_checker, @tools::second ];
//         ^ keyword.operator.reference.nasl
//          ^^^^^^^^^^^^^ variable.function.nasl
//                          ^^^^^ variable.namespace.nasl
//                                 ^^^^^^ variable.function.nasl
h = {0x00: ["EOL", 0], KEY1: "KEY1", "default_value" : function () { return 1; }, };
//   ^^^^ constant.numeric.integer.hexadecimal.nasl
//       ^ punctuation.separator.key-value.nasl
//                     ^^^^ meta.mapping.key.nasl string.unquoted.nasl
//                                                     ^^^^^^^^ storage.type.function.nasl
//                                                                   ^^^^^^ keyword.control.flow.return.nasl
//                                                                                ^ punctuation.section.mapping.end.nasl
msg = 'First part of the message: '
      'second part here.' + this.message_extra;
//    ^^^^^^^^^^^^^^^^^^^ string.quoted.single.nasl
//                              ^ punctuation.accessor.dot.nasl
//                               ^^^^^^^^^^^^^ variable.other.member.nasl
private function set_time_out() {}
// <- storage.modifier.nasl
//               ^^^^^^^^^^^^ entity.name.function.nasl
static var NAME_TABLE = {KEY1: "KEY1"};
// <- storage.modifier.nasl
//     ^^^ storage.type.variable.nasl
//                      ^^^^^^^^^^^^^^ meta.mapping.nasl
global_var WAIT_TIMEOUT = ::get_wait_timeout();
//                        ^^ punctuation.accessor.double-colon.nasl
//                          ^^^^^^^^^^^^^^^^ variable.function.nasl
for (var x in y) {}
//   ^^^ storage.type.variable.nasl
//       ^ variable.other.nasl
//         ^^ keyword.operator.word.nasl
return helper.log(src:src, FCT_ARGS(_FCT_ANON_ARGS));
//            ^^^ variable.function.member.nasl
//                         ^^^^^^^^ keyword.operator.spread.nasl
enum = raw_string(num % 128);
// <- variable.other.nasl - storage
//     ^^^^^^^^^^ support.function.builtin.nasl
x = 1;
// <- variable.other.nasl - meta.enum
