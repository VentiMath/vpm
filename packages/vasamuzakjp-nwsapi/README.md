# vasamuzakjp-nwsapi

A selector matcher for the @asamuzakjp/nwsapi 2.3.9 calls made by DOM Selector 6.8.1 in jsdom. It uses vcss-tree to parse selectors and walks the DOM directly. It never compiles selector strings as JavaScript.

```js
const create = require("vasamuzakjp-nwsapi")
const selectors = create({ document, DOMException })
selectors.configure({ LOGERRORS: false })
const buttons = selectors.select('button.day:not([disabled])', document)
```

The engine provides match, closest, select and first. It handles selector lists, classes, IDs, attributes, descendant and sibling relationships, common positional, logical and form pseudo-classes, and relative selectors inside :has. Results are snapshots in document order. Up to 1,024 selector plans of at most 2,048 characters are cached per engine. DOM nodes and result lists are never cached. Queries read the current attributes, siblings and ancestors.

A VPM caller can also pass a `resolvePseudo` function to supply predicates for live document state. `compile(ast, resolvePseudo)` prepares a matcher from a vcss-tree selector list. This lets [vasamuzakjp-dom-selector](../vasamuzakjp-dom-selector) distinguish stylesheet pseudo-elements from DOM queries, including predicates in nested selectors.

The verified surface covers the HTML element and fragment queries that jsdom delegates. Namespace-qualified selectors, shadow tree traversal, a complete set of dynamic browser states, full quirks-mode behavior and legacy configuration switches are outside scope. Unsupported pseudo-classes normally throw a SyntaxError so DOM Selector can use its own matcher. Logging and exception behavior are controlled independently.

[Caller checks](../../scripts/testing-library-conformance#dom-selector-matching) · [Node and Bun benchmarks](bench/results)
