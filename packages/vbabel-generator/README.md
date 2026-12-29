# vbabel-generator

Generate JavaScript, TypeScript and JSX from syntax trees. This package targets the Babel 8.1.9 generator interface for the application build paths described here.

```js
import { parse } from "vbabel-parser";
import generate from "vbabel-generator";

const input = "export const result = amount + 1;";
const ast = parse(input, { sourceType: "module" });
ast.program.body[0].declaration.declarations[0].init.right.value = 2;
const { code, map } = generate(ast, {
  sourceMaps: true,
  sourceFileName: "example.js",
}, input);
```

## Scope

The printer keeps TypeScript class contracts, `override`, optional and definite field annotations, overload signatures and `export =` assignments when processing the corresponding parser nodes.

The printer handles declarations, functions, expression precedence, destructuring, imports and exports, classes, control flow, templates, JSX and the type syntax in the application analysis corpus. It reads Babel trees and [vbabel-parser](../vbabel-parser) trees. Edits to an identifier, literal, or expression are reflected in the output. Structural type regions represented only by the VPM parser's `extra.raw` retain their original text.

Use `comments: false` to omit comments or `shouldPrintComment` to select them. Attached comments print once. Unattached file comments are anchored to statements, so positions of comments inside an expression can change. `compact` reduces line breaks without promising minification.

[vgen-mapping](../vgen-mapping) records source positions at node starts. When a parent and child start at the same generated column, the more specific position wins. Maps, decoded maps and raw mappings are materialized on demand. [vtrace-mapping](../vtrace-mapping) follows a flat `inputSourceMap` back to source text and names.

Output layout and mapping density can differ from Babel. Format preservation, indexed source maps, arbitrary parser plugins, Flow, decorators and the full TypeScript grammar are outside scope. Unsupported node kinds throw. Supply trees from trusted code.

[Checks](../../scripts/babel-language-conformance#generator) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
