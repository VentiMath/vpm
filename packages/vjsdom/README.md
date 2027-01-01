# vjsdom

An in-process DOM for VentiMath's isolated React tests, HTML article checks and print previews. It runs on Node 24 and Bun 1.5.0. The package targets the application's use of jsdom 27.4.0 and checks the same examples against jsdom 31.3.0.

```js
import { JSDOM } from "vjsdom";

const { window } = new JSDOM('<!doctype html><main></main>', {
  url: "https://example.org/problems/",
  pretendToBeVisual: true,
});

try {
  const { document } = window;
  const field = document.createElement("input");
  field.type = "checkbox";
  document.querySelector("main").append(field);
  field.click();
  console.log(field.checked); // true
} finally {
  window.close();
}
```

## React test setup

Install the document, window, navigator and relevant DOM constructors in the test process **before importing React DOM or Testing Library**. Use dynamic imports for modules that read these globals at load time. The document exposes the input event handler used for React feature detection. Checkbox activation bypasses instance-level value tracking so React can observe the change. Each window has its own element prototypes, allowing a test to replace the canvas context without changing the next window.

Each window supplies its own `CSS.escape` via [vcss-escape](../vcss-escape).
For consumers that read `CSS` as a bare global, include the namespace when
installing the window in each test preload. The constructor leaves the
host global alone.

```ts
globalThis.CSS = dom.window.CSS;
```

`getComputedStyle` returns `horizontal-tb` and `ltr` for the default scroll
axes. It follows inherited declarations, inline overrides and ancestor
`dir="rtl"` or `dir="ltr"`. This covers explicit modes and directions.
It does not implement automatic bidi detection or physical layout.

Use the same package in the preload, secondary windows and the test runner's DOM bundle. When bundling with dependencies external, keep the bundle beneath an installation that can resolve all five direct VPM dependencies. A local checkout path cannot serve as a production pin.

## Behavior and limits

- [vparse5](../vparse5) constructs HTML documents, fragments and templates directly in the window. [The selector engine](../vasamuzakjp-dom-selector), [stylesheet parser](../vacemir-cssom) and [style declarations](../vcssstyle) handle queries, inline declarations and common visibility rules.
- Tests exercise capture, bubbling, composed events, cancellation, focus, controlled fields, mutation observers, print windows, form submission, browser storage and basic history. The document supports one complete print document per write.
- Use trusted test fixtures. Embedded scripts and external resources do not load. Explicit `runScripts: "outside-only"` permits running **trusted code only** through the window's VM context. This is no security boundary. Resource loading, embedded script execution and source locations are rejected.
- There is no rendering engine. Geometry defaults to zero. Tests supply their own canvas contexts, dialog behavior and other browser integrations. Pointer capture is absent as in jsdom 27.4.0. jsdom 31.3.0 has the methods but rejects capture for synthetic pen input. CSS inheritance, form validation, selection, history, cookies, storage and shadow DOM cover a subset of browser semantics. Full navigation, XML parsing, network APIs, custom elements and the complete jsdom API are outside scope. TypeScript uses DOM library types for compatibility with browser consumers, so the declared window surface is wider than the runtime.

[Caller checks](../../scripts/testing-library-conformance#test-windows) · [Local benchmarks](bench/results) · [Provenance](PROVENANCE.json)
