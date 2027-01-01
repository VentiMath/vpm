# vcssstyle

CSSStyleDeclaration for inline and computed styles in VPM test windows. The comparison targets are cssstyle 6.2.0 and 5.3.7.

```js
const { CSSStyleDeclaration } = require("vcssstyle")
const style = new CSSStyleDeclaration(text => console.log(text))
style.cssText = "display:grid;grid-template-columns:repeat(7,minmax(0,1fr))"
style.setProperty("border-color", "var(--divider)", "important")
```

The declaration object exposes indexed names, CSS and camel-case properties, values, priorities, removal and a change callback. A cssText replacement delivers one completed update. Common shorthands include margins, padding, borders, flex, fonts and single-layer backgrounds. Custom property names retain their case. The VPM value grammar and color resolver run locally. Normalization caches up to 1,024 short property/value pairs and keeps mutable declarations separate.

An unset `writingMode` reads as an empty string on a declaration. Script
assignments and `writing-mode` in CSS share the same slot, including priority,
resets, vertical and sideways writing modes and legacy SVG values. The DOM
window supplies the computed default and inheritance.

Unresolved variable references keep their explicit priority. Both comparison versions can lose that priority. Zero gaps serialize as 0px as in 6.2.0, and negative grid lines remain valid as in 5.3.7.

The scope excludes exhaustive shorthand expansion and recomposition, legacy vendor properties beyond the tested aliases, complete recovery of malformed CSS and browser layout. jsdom still handles cascade and computed styles. The benchmarks exercise repeated declarations and a changing-width series larger than the normalization cache.

[Caller checks](../../scripts/testing-library-conformance#css-declarations) · [Node and Bun benchmarks](bench/results)
