# vcss-escape

Escape an identifier for a CSS selector. The default entry provides the
callable API of css.escape 1.5.1 and installs `CSS.escape` when the host
has no implementation. It leaves an existing function in place. The
`/pure` entry only exports the callable function.

```js
import escape from "vcss-escape/pure";

document.querySelector("#" + escape("registration:grade[0]"));
```

This helper preserves non-ASCII text, replaces NUL with U+FFFD and handles
control characters, leading digits and a lone hyphen. It requires a value and
converts it to a string once. It has no runtime dependencies.

Use it for individual identifiers. [vcssesc](../vcssesc) provides the
separate ASCII serialization and string quoting options of cssesc.

See [form and browser comparisons](../../scripts/testing-library-conformance#css-identifiers)
and [isolated measurements](bench/results).
