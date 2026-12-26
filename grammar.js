/**
 * @file WGSL with naga_oil preprocessor directives (Bevy shaders) grammar for tree-sitter
 * @author Stephan Seitz
 * @license MIT
 */

const WGSL = require("./grammar/wgsl.js");

// Conditionals and imports are nodes between declarations, statements and struct members. Anywhere else the directive
// keyword is not valid, so the line is read as the `preprocessor_directive` extra that WGSL already has. ~keep
module.exports = grammar(WGSL, {
  name: "wgsl_bevy",

  rules: {
    // naga_oil allows `enable` after an import.
    source_file: ($) => repeat($._top_level_item),

    _top_level_item: ($) => choice($._directive, $._declaration),

    _declaration: ($, original) =>
      choice(original, $.preproc_import, $.define_import_path, $.preproc_ifdef, $.preproc_if),

    _statement: ($, original) =>
      choice(
        original,
        $.preproc_import,
        alias($.preproc_ifdef_in_statement, $.preproc_ifdef),
        alias($.preproc_if_in_statement, $.preproc_if),
      ),

    // An `else` binds to the `if` it follows, also inside a conditional that may hold one on its own.
    if_statement: ($, original) => prec.right(original),

    function_declaration: ($, original) =>
      choice(
        original,
        seq("virtual", original),
        seq(
          "override",
          repeat($.attribute),
          "fn",
          field("name", $.import_path),
          "(",
          field("parameters", optional($.parameter_list)),
          ")",
          field("type", optional($.function_return_type_declaration)),
          field("body", $.compound_statement),
        ),
      ),

    struct_declaration: ($) =>
      seq(
        "struct",
        field("name", $.identifier),
        "{",
        repeat(
          choice(
            seq($.struct_member, ","),
            $.preproc_import,
            alias($.preproc_ifdef_in_struct, $.preproc_ifdef),
            alias($.preproc_if_in_struct, $.preproc_if),
          ),
        ),
        optional($.struct_member),
        "}",
      ),

    // `#import a::b`, `#import a::{b, c as d}`, `#import a::b c, d` and `#import "file.wgsl"::a`.
    preproc_import: ($) =>
      prec.right(
        seq(
          directive("import"),
          $._import_item,
          choice(seq(repeat(seq(",", $._import_item)), optional(",")), commaSep1($.identifier)),
          optional("\n"),
        ),
      ),

    define_import_path: ($) =>
      prec.right(seq(directive("define_import_path"), field("path", $.import_path), optional("\n"))),

    _import_item: ($) => seq(choice(field("path", $.import_path), $.import_list), optional($.alias)),

    import_path: ($) =>
      seq(
        choice($._path_segment_identifier, $.string_literal),
        repeat(seq("::", $._path_segment_identifier)),
        optional(seq("::", $.import_list)),
      ),

    import_list: ($) => seq("{", commaSep1($._import_item), optional(","), "}"),

    _path_segment_identifier: ($) => alias($._path_segment, $.identifier),

    // `identifier` takes a whole `a::b` path; an import names its segments one by one.
    _path_segment: (_) => /[\p{XID_Start}_][\p{XID_Continue}]*/,

    alias: ($) => seq("as", $.identifier),

    // The condition of `#if`, up to a comment or the end of the line.
    preproc_arg: (_) => token(prec(1, /[^ \t\r\n\/]([^\r\n\/]|\/[^\/*\r\n])*/)),

    ...conditionals("", ($) => $._top_level_item),
    // An `else` can stand alone in a conditional that follows an `if`.
    ...conditionals("_in_statement", ($) => choice($._statement, seq("else", field("alternative", $.else_statement)))),
    ...conditionals("_in_struct", ($) =>
      choice(
        seq($.struct_member, optional(",")),
        $.preproc_import,
        alias($.preproc_ifdef_in_struct, $.preproc_ifdef),
        alias($.preproc_if_in_struct, $.preproc_if),
      ),
    ),
  },
});

// Above the `preprocessor_directive` extra, which matches the same lines.
function directive(command) {
  return alias(token(prec(2, new RegExp("#[ \\t]*" + command))), "#" + command);
}

function elseDirective(command) {
  return alias(token(prec(2, new RegExp("#[ \\t]*else[ \\t]+" + command))), "#else " + command);
}

// The name tested by `#ifdef`. Bevy shaders switch code off with `#ifdef 0`.
function tested($) {
  return field("name", choice($.identifier, $.int_literal));
}

function condition($) {
  return field("condition", $.preproc_arg);
}

// The conditional rules, from tree-sitter-c, for one kind of content.
function conditionals(suffix, content) {
  const node = ($, name) => (suffix ? alias($[name + suffix], $[name]) : $[name]);
  const alternative = ($) =>
    field(
      "alternative",
      optional(choice(node($, "preproc_else"), node($, "preproc_elifdef"), node($, "preproc_elif"))),
    );

  return {
    ["preproc_ifdef" + suffix]: ($) =>
      seq(
        choice(directive("ifdef"), directive("ifndef")),
        tested($),
        repeat(content($)),
        alternative($),
        directive("endif"),
      ),

    ["preproc_if" + suffix]: ($) =>
      seq(directive("if"), condition($), repeat(content($)), alternative($), directive("endif")),

    ["preproc_else" + suffix]: ($) => seq(directive("else"), repeat(content($))),

    ["preproc_elifdef" + suffix]: ($) =>
      seq(choice(elseDirective("ifdef"), elseDirective("ifndef")), tested($), repeat(content($)), alternative($)),

    ["preproc_elif" + suffix]: ($) => seq(elseDirective("if"), condition($), repeat(content($)), alternative($)),
  };
}

function commaSep1(rule) {
  return seq(rule, repeat(seq(",", rule)));
}
