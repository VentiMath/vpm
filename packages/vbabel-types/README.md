# vbabel-types

Syntax tree operations for Babel 7.29.0, focused on React Fast Refresh, TSX editing and the VPM TypeScript preset. The runtime depends on [vbabel-helper-validator-identifier](../vbabel-helper-validator-identifier) and [vbabel-helper-string-parser](../vbabel-helper-string-parser).

```js
const t = require("vbabel-types");
const label = t.identifier("Label");
const element = t.jsxOpeningElement(t.jsxIdentifier(label.name), [], true);
const copy = t.cloneNode(element);
if (t.isJSXIdentifier(copy.name)) copy.name.name = "Title";
```

Builders, node checks, cloning and traversal share grammar data derived from Babel's public metadata. The package supplies named ESM exports, a CommonJS entry and TypeScript declarations. The declarations describe node fields and common builder inputs. Child fields generally accept `Node` and the runtime checks the relevant grammar category.

The verified scope covers the Vite React plugin, both React Refresh transforms, Babel template insertion and the TypeScript preset examples in the [caller checks](../../scripts/babel-types-conformance#types). Babel Core, Traverse, the parser and the generator remain separate packages. General Flow inference, legacy conversion helpers, Babel 8 validation, private APIs and complete upstream declaration compatibility are outside this scope.

[Measurements](bench/results) · [Provenance](PROVENANCE.json) · [Grammar data license](BABEL-LICENSE.txt)
