# vbabel-helper-skip-transparent-expression-wrappers

Walk through TypeScript assertions, `satisfies`, non-null expressions, Flow casts and explicit parentheses. The functions accept Babel-shaped nodes and paths without loading Babel types or traversal.

```js
import { skipTransparentExprWrapperNodes } from "vbabel-helper-skip-transparent-expression-wrappers";

const target = skipTransparentExprWrapperNodes(call.callee);
```

- `isTransparentExprWrapper(node)` recognizes the six wrapper types used by Babel 7.29.7.
- `skipTransparentExprWrapperNodes(node)` follows `expression` and preserves the original inner node, including nullish inputs.
- `skipTransparentExprWrappers(path)` descends with `path.get("expression")` to preserve traversal context. A removed path with a null node is returned unchanged.

The walk stops at optional chains, calls and generic instantiations. It uses constant space, accepts deep input and throws a TypeError for cyclic wrapper chains.

[Caller checks](../../scripts/babel-expression-conformance#wrappers) cover Babel's optional chain and TypeScript transforms. [Measurements](bench/results) separate plain identifiers, typed expressions and actual traversal paths.
