(int_literal) @number
(float_literal) @float
(bool_literal) @boolean
(string_literal) @string
(preprocessor_directive) @keyword.directive
(preprocessor_constant) @constant
(identifier) @variable

(type_declaration
  (identifier) @type)

((type_declaration
  (identifier) @type.builtin)
  (#match? @type.builtin
    "^(bool|u32|i32|u64|i64|f16|f32|f64|array|atomic|ptr|binding_array|sampler|sampler_comparison|acceleration_structure|ray_query|vec[234][fhiu]?|mat[234]x[234][fh]?|texture_[a-z0-9_]+)$"))

(function_declaration
  name: (identifier) @function)

(parameter
  (variable_identifier_declaration (identifier) @parameter))

(struct_declaration
  name: (identifier) @structure)

(struct_declaration
  (struct_member (variable_identifier_declaration (identifier) @field)))

(composite_value_decomposition_expression
  accessor: (identifier) @field)

(attribute
  (identifier) @attribute)

; a user or built-in function is the name of a callee
(type_constructor_or_function_call_expression
  (type_declaration (identifier) @function.call))

[
    "struct"
    "bitcast"
    "discard"
    "enable"
    "requires"
    "diagnostic"
    "fallthrough"
    "let"
    "const"
    "const_assert"
    "alias"
    "type"
    "var"
    "override"
] @keyword

(address_space (identifier) @storageclass)

(access_mode (identifier) @type.qualifier)

(diagnostic_control
  severity: (identifier) @constant)

"fn" @keyword.function

"return" @keyword.return

[ "," "." ":" ";" "->" ] @punctuation.delimiter

["(" ")" "[" "]" "{" "}"] @punctuation.bracket

(template_list
  ["<" ">"] @punctuation.bracket)

[
    "loop"
    "for"
    "while"
    "break"
    "continue"
    "continuing"
] @repeat

[
    "if"
    "else"
    "switch"
    "case"
    "default"
] @conditional

(binary_expression
  ["&" "&&" "/" "==" "!=" ">" ">=" ">>" "<" "<=" "<<" "%" "-" "+" "|" "||" "*" "^"] @operator)

(unary_expression
  ["&" "!" "-" "*" "~"] @operator)

[
    "="
    (compound_assignment_operator)
    "@"
    "++"
    "--"
] @operator

[
    (line_comment)
    (block_comment)
] @comment

(ERROR) @error

; naga_oil
[
    "#import"
    "#define_import_path"
    "#ifdef"
    "#ifndef"
    "#if"
    "#else"
    "#else ifdef"
    "#else ifndef"
    "#else if"
    "#endif"
] @keyword.directive

["virtual" "override"] @keyword

"as" @keyword

"::" @punctuation.delimiter

(preproc_arg) @constant

(import_path (identifier) @namespace)

(alias (identifier) @namespace)

(function_declaration
  name: (import_path (identifier) @function))

(preproc_ifdef name: (identifier) @constant)

(preproc_elifdef name: (identifier) @constant)

; A bare name in a template list is an expression to the parser. The first argument names a type, except in
; `ptr<space, T, access>` and `texture_storage_*<format, access>`. The highlighter keeps one match per node, so the
; three patterns below exclude each other and come last.
((type_declaration
  (identifier) @type.builtin
  (template_list
    . (identifier) @type))
  (#not-match? @type.builtin "^(ptr|texture_storage_.*)$"))

((type_declaration
  (identifier) @type.builtin
  (template_list
    . (identifier) @storageclass
    . (_) @type))
  (#eq? @type.builtin "ptr"))

((type_declaration
  (identifier) @type.builtin
  (template_list
    . (identifier) @keyword
    . (identifier) @type.qualifier))
  (#match? @type.builtin "^texture_storage_"))

((template_list
  (identifier) @type.builtin)
  (#match? @type.builtin "^(bool|u32|i32|u64|i64|f16|f32|f64)$"))

((template_list
  (identifier) @type.qualifier .)
  (#match? @type.qualifier "^(read|write|read_write|atomic)$"))
