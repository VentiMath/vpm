# vparse5

HTML reading and serialization for jsdom 27.4.0. The app installs parse5 8.0.0. The [comparison](../../scripts/testing-library-conformance/parse5-contract.cjs) targets 8.1.1.

```js
import { parseFragment, serialize } from 'vparse5'
const fragment = parseFragment('<p>One<p>Two')
serialize(fragment) // '<p>One</p><p>Two</p>'
```

The parser constructs nodes directly through jsdom's adapter or a built-in tree. It handles document shells, fragment contexts, raw text, references through [ventities](../ventities), templates, implied table sections, common omitted end tags and SVG and MathML namespaces. The writer traverses iteratively. The parser limits the stack to 2,048 open elements.

This is scoped to the frontend test environment. TypeScript models the built-in nodes. Custom adapters are exercised in JavaScript. Full HTML error recovery, all formatting adoption and table modes, legacy doctype handling, exhaustive source locations, parser diagnostics, streaming and script reentry remain outside this scope. Use trusted test markup. Never use this package as a sanitizer.

[Measurements](bench/results) · [Provenance](PROVENANCE.json)
