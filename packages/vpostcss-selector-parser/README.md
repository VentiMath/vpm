# vpostcss-selector-parser

A dependency-free parser for the synchronous selector operations used by
Tailwind Typography. Targets PostCSS Selector Parser 7.2.1 and checks the
same caller against VentiMath's 6.0.10 baseline.

```js
import parser from "vpostcss-selector-parser";

const tree = parser().astSync("blockquote p:first-of-type::before");
const suffix = parser.selector();
const last = tree.first.last;
if (last?.type === "pseudo" && last.value.startsWith("::")) {
  suffix.prepend(last.remove());
}
String(tree);   // "blockquote p:first-of-type"
String(suffix); // "::before"
```

## Supported behavior

- Each `astSync` call returns a fresh tree. Commas separate selectors
  within a root or functional pseudo. Attribute strings, comments and
  escapes keep their original spelling.
- Inspect `type`, `value`, `spaces`, `sourceIndex`, `parent`, `nodes`,
  `first`, `last`, `prev()` and `next()`. Offsets refer to the original
  input. Selector branches carry offsets as in 7.2.1.
- Move nodes with `remove()`, `removeChild()`, `removeAll()`, `prepend()`
  and `append()`. The factories `root()`, `selector()` and `pseudo()` can
  build new containers. Use these operations to maintain parent links.
  Pseudo names and external spacing are editable. Treat other token
  values and the child arrays as read-only.
- `parser(transform).processSync(text)` runs a synchronous transform
  before serialization. Both parsing and serialization default to 256
  nested functions. Set `maxNestingDepth` to change the bound and
  `maxInputLength` to bound the input in UTF-16 code units.

This is an application subset. It accepts selector strings. Asynchronous
processors, PostCSS rule updates, lossy formatting, namespaces, general
token rewriting and the upstream plugin traversal API are outside scope.
It preserves lexical structure without validating the full CSS grammar.

## Evidence

The [caller checks](../../scripts/postcss-selector-parser-conformance)
exercise the Help Center and documentation styles with the original
Typography plugin. The [measurements](bench/results/README.md) isolate
selector work from the rest of CSS compilation. See also
[provenance](PROVENANCE.json).

The app's 350 selector operations took about 85% less time than 6.0.10
on Node 24 and Bun 1.4.4 in isolated comparisons. A
[second Node run](bench/results/node-recheck.json) confirmed the result
after large variation between identical controls in the first run.
The measured saving is under one millisecond per pass on this machine.
