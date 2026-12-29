# vbabel-helper-globals

Global names for Babel's scope analysis. The three JSON subpaths match the order and contents of @babel/helper-globals 7.28.0. Babel Traverse 7.29.0 uses the two builtin lists. The browser list is separate and loads on demand.

```js
const { isBuiltin, isBrowserUpper } = require("vbabel-helper-globals");
isBuiltin("Promise"); // true
isBrowserUpper("Document"); // true
```

Use `data/builtin-lower.json`, `data/builtin-upper.json` and `data/browser-upper.json` for the original array interface. The predicates check exact names. They do not resolve local bindings or imply that a particular host provides a given API.

[Generation and caller tests](../../scripts/babel-types-conformance#globals) · [Measurements](bench/results) · [Provenance](PROVENANCE.json) · [Data license](GLOBALS-LICENSE.txt)
