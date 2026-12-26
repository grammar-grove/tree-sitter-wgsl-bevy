// Vendored from https://github.com/grammar-grove/tree-sitter-wgsl (grammar.js) ~keep
// at b0d79a07d479fd39e8e3eaffc5a217af0e0594be by grammar-grove's grammars:sync. Do not edit: change grammar.js. ~keep
// Copyright (c) 2021 Konrad Bochnia ~keep
// Copyright (c) 2014 Max Brunsfeld ~keep
// Copyright (c) 2017 Maxim Sokolov ~keep
// Copyright (c) 2025-2026 Kreuzberg, Inc. ~keep
// Copyright (c) 2026 Grammar Grove contributors ~keep
// MIT license, see ../LICENSE. ~keep

const BINARY = [
  ["||", 1],
  ["&&", 2],
  ["|", 3],
  ["^", 4],
  ["&", 5],
  ["==", 6],
  ["!=", 6],
  ["<", 7],
  [">", 7],
  ["<=", 7],
  [">=", 7],
  ["<<", 8],
  [">>", 8],
  ["+", 9],
  ["-", 9],
  ["*", 10],
  ["/", 10],
  ["%", 10],
];
const PREC = { UNARY: 11, POSTFIX: 12 };

function commaList(item) {
  return seq(item, repeat(seq(",", item)), optional(","));
}

module.exports = grammar({
  name: "wgsl",

  word: ($) => $.identifier,

  // `<` and `>` around template arguments are told apart from comparisons by looking ahead, as the specification does.
  externals: ($) => [$.block_comment, $._template_start, $._template_end, $._error_sentinel],

  extras: ($) => [
    $.line_comment,
    $.block_comment,
    $.preprocessor_directive,
    // https://github.com/tree-sitter/tree-sitter-javascript/blob/2c5b138ea488259dbf11a34595042eb261965259/grammar.js#L11
    /[\s\uFEFF\u2060\u200B\u00A0\u200E\u200F\u2028\u2029]/,
  ],

  rules: {
    source_file: ($) => seq(repeat($._directive), repeat($._declaration)),

    line_comment: (_) => token(seq("//", /.*/)),

    // naga_oil's line directives. Both branches of a condition are parsed, so each has to be WGSL on its own.
    // An `#import` may hold a braced list over several lines, nested up to three deep.
    preprocessor_directive: (_) =>
      token(
        // Above `preprocessor_constant`, which `#else` and the like would also match.
        prec(
          1,
          choice(
            /#(ifdef|ifndef|if|else|endif|define_import_path|define)([ \t\r][^\n]*)?/,
            /#import[ \t]+[^\n{]*(\{([^{}]|\{([^{}]|\{[^{}]*\})*\})*\})?[^\n]*/,
          ),
        ),
      ),

    // A naga_oil substitution, `#{MATERIAL_BIND_GROUP}` or `#SLICE_COUNT`, with the suffix of the number it stands for.
    preprocessor_constant: (_) => token(/#(\{[A-Za-z_]\w*\}(li|lu|lf|i|u|f|h)?|[A-Z_][A-Z0-9_]*)/),

    _directive: ($) => choice($.enable_directive, $.requires_directive, $.diagnostic_directive),

    enable_directive: ($) => seq("enable", commaList($.identifier), ";"),

    requires_directive: ($) => seq("requires", commaList($.identifier), ";"),

    diagnostic_directive: ($) => seq("diagnostic", $.diagnostic_control, ";"),

    // `(off, derivative_uniformity)` or `(warning, namespace.rule)`.
    diagnostic_control: ($) =>
      seq("(", field("severity", $.identifier), ",", field("rule", $.diagnostic_rule_name), optional(","), ")"),

    diagnostic_rule_name: ($) => seq($.identifier, optional(seq(".", $.identifier))),

    _declaration: ($) =>
      choice(
        ";",
        seq($.global_variable_declaration, ";"),
        seq($.global_constant_declaration, ";"),
        seq($.type_alias_declaration, ";"),
        $.struct_declaration,
        $.function_declaration,
        $.const_assert_statement,
      ),

    const_assert_statement: ($) => seq("const_assert", $._expression, ";"),

    global_variable_declaration: ($) =>
      seq(repeat($.attribute), $.variable_declaration, optional(seq("=", $._expression))),

    global_constant_declaration: ($) =>
      choice(
        // `let` is the pre-2023 spelling of a module-scope `const`.
        seq(choice("const", "let"), $._optionally_typed, "=", $._expression),
        seq(repeat($.attribute), "override", $._optionally_typed, optional(seq("=", $._expression))),
      ),

    _optionally_typed: ($) => choice($.identifier, $.variable_identifier_declaration),

    // `type` is the pre-2023 spelling of `alias`.
    type_alias_declaration: ($) => seq(choice("alias", "type"), $.identifier, "=", $.type_declaration),

    function_declaration: ($) =>
      seq(
        repeat($.attribute),
        "fn",
        field("name", $.identifier),
        "(",
        field("parameters", optional($.parameter_list)),
        ")",
        field("type", optional($.function_return_type_declaration)),
        field("body", $.compound_statement),
      ),

    function_return_type_declaration: ($) => seq("->", repeat($.attribute), $.type_declaration),

    struct_declaration: ($) =>
      seq("struct", field("name", $.identifier), "{", optional(commaList($.struct_member)), "}"),

    struct_member: ($) => seq(repeat($.attribute), $.variable_identifier_declaration),

    attribute: ($) =>
      choice(
        seq("@", "diagnostic", $.diagnostic_control),
        seq("@", $.identifier, optional(seq("(", optional(commaList($._expression)), ")"))),
      ),

    // `::` joins the parts of a path into a naga_oil module, such as `bevy_pbr::mesh_types::Mesh`.
    identifier: (_) =>
      /([\p{XID_Start}][\p{XID_Continue}]*|_[\p{XID_Continue}]+)(::[\p{XID_Start}_][\p{XID_Continue}]*)*/,

    parameter_list: ($) => commaList($.parameter),

    parameter: ($) => seq(repeat($.attribute), $.variable_identifier_declaration),

    _statement: ($) =>
      choice(
        ";",
        $.compound_statement,
        seq($.assignment_statement, ";"),
        $.if_statement,
        $.switch_statement,
        $.loop_statement,
        $.for_statement,
        $.while_statement,
        $.break_statement,
        $.continue_statement,
        $.discard_statement,
        seq($.return_statement, ";"),
        seq($.variable_statement, ";"),
        seq($.increment_statement, ";"),
        seq($.decrement_statement, ";"),
        seq($.type_constructor_or_function_call_expression, ";"),
        $.const_assert_statement,
      ),

    compound_statement: ($) => seq(repeat($.attribute), "{", repeat($._statement), "}"),

    assignment_statement: ($) =>
      choice(
        seq(
          field("left", $.lhs_expression),
          choice("=", $.compound_assignment_operator),
          field("right", $._expression),
        ),
        seq(field("left", "_"), "=", field("right", $._expression)),
      ),

    compound_assignment_operator: (_) => choice("+=", "-=", "*=", "/=", "%=", "&=", "|=", "^=", "<<=", ">>="),

    if_statement: ($) =>
      seq(
        repeat($.attribute),
        "if",
        field("condition", $._expression),
        field("consequence", $.compound_statement),
        optional(seq("else", field("alternative", $.else_statement))),
      ),

    else_statement: ($) => choice($.compound_statement, $.if_statement),

    switch_statement: ($) =>
      seq(repeat($.attribute), "switch", $._expression, repeat($.attribute), "{", repeat1($.switch_body), "}"),

    switch_body: ($) =>
      choice(
        seq("case", $.case_selectors, optional(":"), $.case_compound_statement),
        seq("default", optional(":"), $.case_compound_statement),
      ),

    case_selectors: ($) => commaList(choice($._expression, "default")),

    case_compound_statement: ($) =>
      seq(repeat($.attribute), "{", repeat($._statement), optional($.fallthrough_statement), "}"),

    // Removed from WGSL, kept for older shaders.
    fallthrough_statement: (_) => seq("fallthrough", ";"),

    loop_statement: ($) =>
      seq(
        repeat($.attribute),
        "loop",
        repeat($.attribute),
        "{",
        repeat($._statement),
        optional($.continuing_statement),
        "}",
      ),

    for_statement: ($) => seq(repeat($.attribute), "for", "(", $.for_header, ")", $.compound_statement),

    for_header: ($) =>
      seq(
        optional(
          choice(
            $.variable_statement,
            $.assignment_statement,
            $.type_constructor_or_function_call_expression,
            $.increment_statement,
            $.decrement_statement,
          ),
        ),
        ";",
        optional($._expression),
        ";",
        optional(
          choice(
            $.increment_statement,
            $.decrement_statement,
            $.assignment_statement,
            $.type_constructor_or_function_call_expression,
          ),
        ),
      ),

    while_statement: ($) => seq(repeat($.attribute), "while", field("condition", $._expression), $.compound_statement),

    break_statement: (_) => seq("break", ";"),

    break_if_statement: ($) => seq("break", "if", $._expression, ";"),

    continue_statement: (_) => seq("continue", ";"),

    continuing_statement: ($) => seq("continuing", $.continuing_compound_statement),

    continuing_compound_statement: ($) =>
      seq(repeat($.attribute), "{", repeat($._statement), optional($.break_if_statement), "}"),

    return_statement: ($) => seq("return", optional($._expression)),

    discard_statement: (_) => seq("discard", ";"),

    variable_statement: ($) =>
      choice(
        seq($.variable_declaration, optional(seq("=", $._expression))),
        seq(choice("let", "const"), $._optionally_typed, "=", $._expression),
      ),

    variable_declaration: ($) => seq("var", optional($.variable_qualifier), $._optionally_typed),

    variable_qualifier: ($) =>
      seq(
        alias($._template_start, "<"),
        $.address_space,
        optional(seq(",", $.access_mode)),
        optional(","),
        alias($._template_end, ">"),
      ),

    // Open sets: implementations add address spaces such as `push_constant` and access modes such as `atomic`.
    address_space: ($) => $.identifier,

    access_mode: ($) => $.identifier,

    variable_identifier_declaration: ($) => seq(field("name", $.identifier), ":", field("type", $.type_declaration)),

    increment_statement: ($) => seq($.lhs_expression, "++"),

    decrement_statement: ($) => seq($.lhs_expression, "--"),

    // TYPES

    // Predeclared and user types alike: a name with optional template arguments.
    type_declaration: ($) => seq($.identifier, optional($.template_list)),

    template_list: ($) => seq(alias($._template_start, "<"), commaList($._expression), alias($._template_end, ">")),

    // EXPRESSIONS

    _expression: ($) =>
      choice(
        $.const_literal,
        $.preprocessor_constant,
        $.parenthesized_expression,
        $.type_constructor_or_function_call_expression,
        $.composite_value_decomposition_expression,
        $.bitcast_expression,
        $.binary_expression,
        $.unary_expression,
        $.subscript_expression,
        $.identifier,
        // A type with template arguments used as an argument of another template.
        alias($._templated_type, $.type_declaration),
      ),

    _templated_type: ($) => seq($.identifier, $.template_list),

    const_literal: ($) => choice($.int_literal, $.float_literal, $.bool_literal, $.string_literal),

    // naga's format strings for `debugPrintf`.
    string_literal: (_) => token(/"([^"\\]|\\(.|\n))*"/),

    // `li` and `lu` are the 64-bit suffixes of naga.
    int_literal: (_) => token(/(0[xX][0-9a-fA-F]+|0|[1-9][0-9]*)(li|lu|i|u)?/),

    float_literal: (_) =>
      token(
        choice(
          /(([0-9]*\.[0-9]+|[0-9]+\.[0-9]*)([eE][+-]?[0-9]+)?|[0-9]+[eE][+-]?[0-9]+)(lf|f|h)?/,
          /(0|[1-9][0-9]*)(lf|f|h)/,
          /0[xX]([0-9a-fA-F]*\.[0-9a-fA-F]+|[0-9a-fA-F]+\.[0-9a-fA-F]*)([pP][+-]?[0-9]+(lf|f|h)?)?/,
          /0[xX][0-9a-fA-F]+[pP][+-]?[0-9]+(lf|f|h)?/,
        ),
      ),

    bool_literal: (_) => choice("true", "false"),

    parenthesized_expression: ($) => seq("(", $._expression, ")"),

    type_constructor_or_function_call_expression: ($) => seq($.type_declaration, $.argument_list_expression),

    argument_list_expression: ($) => seq("(", optional(commaList($._expression)), ")"),

    bitcast_expression: ($) =>
      seq(
        "bitcast",
        alias($._template_start, "<"),
        $.type_declaration,
        optional(","),
        alias($._template_end, ">"),
        $.parenthesized_expression,
      ),

    binary_expression: ($) =>
      choice(
        ...BINARY.map(([operator, level]) =>
          prec.left(level, seq(field("left", $._expression), operator, field("right", $._expression))),
        ),
      ),

    unary_expression: ($) => prec(PREC.UNARY, seq(choice("-", "!", "~", "*", "&"), field("argument", $._expression))),

    postfix_expression: ($) =>
      prec.right(seq(choice(seq("[", $._expression, "]"), seq(".", $.identifier)), optional($.postfix_expression))),

    subscript_expression: ($) =>
      prec(PREC.POSTFIX, seq(field("value", $._expression), "[", field("subscript", $._expression), "]")),

    lhs_expression: ($) =>
      seq(
        repeat(choice("*", "&")),
        choice($.identifier, seq("(", $.lhs_expression, ")")),
        optional($.postfix_expression),
      ),

    composite_value_decomposition_expression: ($) =>
      prec(PREC.POSTFIX, seq(field("value", $._expression), ".", field("accessor", $.identifier))),
  },
});
