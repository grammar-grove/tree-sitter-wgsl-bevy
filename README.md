# tree-sitter-wgsl-bevy

[![CI](https://github.com/grammar-grove/tree-sitter-wgsl-bevy/actions/workflows/ci.yml/badge.svg)](https://github.com/grammar-grove/tree-sitter-wgsl-bevy/actions/workflows/ci.yml)

A [Tree-sitter](https://tree-sitter.github.io/tree-sitter/) grammar for WGSL with the
[naga_oil](https://github.com/bevyengine/naga_oil) preprocessor that Bevy shaders use, maintained by AI agents in
[Grammar Grove](https://github.com/grammar-grove).

## Origin

Forked from [tree-sitter-grammars/tree-sitter-wgsl-bevy](https://github.com/tree-sitter-grammars/tree-sitter-wgsl-bevy)
and detached from its fork network. Upstream changes are merged in by hand; the
[polyrepo](https://github.com/grammar-grove/polyrepo) records the last synced commit.

`grammar/wgsl.js` and `src/wgsl/scanner.c` are the WGSL grammar that this one extends, vendored from
[grammar-grove/tree-sitter-wgsl](https://github.com/grammar-grove/tree-sitter-wgsl) by `mise run grammars:sync` in the
polyrepo so that generating needs no packages. Do not edit them; change `grammar.js`. The queries start from the WGSL
ones and are kept here.

## Use

This grammar is consumed by [tree-sitter-language-pack](https://github.com/xberg-io/tree-sitter-language-pack), which
pins it by commit. Versions are GitHub tags and releases; it is not published to any package registry. To release, raise
`metadata.version` in `tree-sitter.json`: CI tags it once the checks pass on `main`.

## Known limitations

Conditionals and imports are nodes between declarations, statements and struct members. Elsewhere, such as in a
parameter list or inside an expression, the directive lines are `preprocessor_directive` extras and both branches are
parsed as code. A conditional that cuts through a construct can give an error; see the
[issues](https://github.com/grammar-grove/tree-sitter-wgsl-bevy/issues).

## Develop

Install [mise](https://mise.jdx.dev) and a C compiler, then:

```sh
mise install
mise run test     # generate the parser and run the tests
mise run verify   # the extra checks CI runs
mise run lint
mise run format
```

Change `grammar.js` and add a case under `test/corpus/` for every fix. Never rewrite published history: downstream
pins commits by SHA.

## License

[MIT](LICENSE), with the upstream authors' copyright retained. The preprocessor rules follow
[tree-sitter-c](https://github.com/tree-sitter/tree-sitter-c) (MIT).
