# vasamuzakjp-dom-selector

A DOM query engine for VentiMath’s jsdom 27.4 tests. It targets the calls
shared by @asamuzakjp/dom-selector 6.8.1 and 10.0.10. It uses
[vasamuzakjp-nwsapi](../vasamuzakjp-nwsapi) to match elements,
[vcss-tree](../vcss-tree) for style rule parsing and
[vbidi-js](../vbidi-js) to read direction from text.

```js
const { DOMSelector } = require("vasamuzakjp-dom-selector")
const selectors = new DOMSelector(window, window.document)
const days = selectors.querySelectorAll(".day:not([disabled])", window.document)
const calendar = selectors.closest("section", days[0])
```

`matches`, `closest`, `querySelector` and `querySelectorAll` use the live
attributes, value, ancestors and siblings of their subjects. Query results are
snapshots in document order. The optional jsdom wrapper adapter accepts
implementation nodes and returns the public elements. `check` provides
`match` and `pseudoElement` for stylesheet matching. For example, a matching
`button::before` rule identifies the originating button, while the same DOM
query returns no elements.

Each instance retains up to 1,024 short plans for queries and 1,024 for styles
(maximum cached length 2,048 UTF-16 units per selector). Neither cache stores
results. The mutation hook `clear()` can leave these plans intact. Focus and
pointer tracking is shared per window, with weak references to event targets.

## Scope

Verified with HTML including forms, calendar grids, MathML descendants,
document fragments, mixed directions and keyboard navigation. The CSS scope
inherits the [matcher limits](../vasamuzakjp-nwsapi). Direction covers
explicit and inherited values, automatic text and form values, and isolates.
Input state is a jsdom approximation. Top-layer popovers and autofill, full
native focus heuristics, shadow-tree composition and namespace selectors are
outside scope. Invalid selectors normally throw a SyntaxError as expected by
jsdom 27. The diagnostic AST and error representation, cache tuning options
and other standalone APIs of the newer control are outside this contract.

## Measurements

The reference is 10.0.10. Direction timing is one complete pass of jsdom’s
RTL style rule over a document with 42 day buttons, one RTL section and a
mixed-script automatic input. A preliminary loop timing a single automatic
input exceeded the worker budget when calibrated on the faster implementation.
The [paragraph measurements](../vbidi-js/bench/results) isolate that text scan.
The other rows time individual selector operations on a warm document.

[Caller checks](../../scripts/testing-library-conformance#dom-selector-queries) · [Node and Bun benchmarks](bench/results)
