# vacemir-cssom

An independent implementation of the @acemir/cssom 0.10.1 stylesheet APIs used by jsdom 27.4.0. Tests also run against 0.9.31, the version VentiMath installs.

```js
const { parse } = require("vacemir-cssom")
const sheet = parse("@media screen { .day { display: grid } }")
const rules = sheet.cssRules
sheet.insertRule(":root { --accent: #1976d2 }", 0)
console.log(rules.item(0).style.getPropertyValue("--accent"))
```

The parser tracks delimiters, comments, quoted strings and escapes in one pass over the sheet. Rules retain their parents and live lists through insertion, deletion and replacement. The supported surface includes style rules, media, supports, layers, keyframes, containers, scopes, nested declarations and import metadata. Rule nesting is limited to 128 levels.

Declaration handling comes from vcssstyle. Compared with VentiMath's installed pair, some serialized declarations differ in vendor aliases, shorthand expansion, order, zero units and priorities. Color variables keep explicit !important. A separate comparison holds the declaration implementation constant to isolate the stylesheet parser.

Outside scope are fetching imports, cascade and layout, full draft at-rule coverage, validation of every selector, legacy expression APIs and exact recovery or error text for malformed style sheets. The caller controls stylesheet loading.

[Caller checks](../../scripts/testing-library-conformance#stylesheet-rules) · [Node and Bun benchmarks](bench/results)
