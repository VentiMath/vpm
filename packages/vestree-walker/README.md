# vestree-walker

Walk ESTree syntax trees in source field order. The same visitor controls work
with synchronous and sequential asynchronous callbacks. The package includes
[vestree-types](../vestree-types) for declarations and has no runtime imports.

```js
import { walk } from "vestree-walker";

const tree = { type: "Identifier", name: "before" };
const result = walk(tree, {
  enter(node) {
    if (node.type === "Identifier" && node.name === "before") {
      this.replace({ type: "Identifier", name: "after" });
    }
  },
});
```

- `enter` and `leave` receive the node, parent, property name and array index.
  At the root the parent is null and the last two arguments are undefined.
  The index is null for a named child outside a list.
- `this.skip()` on entry suppresses children and the corresponding leave call.
  `this.replace(node)` on entry continues through the replacement's children.
  On leave the new node is final. `this.remove()` deletes a named child or
  splices an array. Capture the return value for root replacement or removal.
- `asyncWalk` awaits each callback before advancing. Use the visitor controls
  within that callback. Avoid direct structural mutations to the active list.
- Traversal follows own enumerable string fields and arrays of nodes. It
  ignores inherited children, visits shared nodes per occurrence and rejects
  cycles on the active path. The iterative traversal handles 40,000 nested
  wrappers in the regression suite.

The [comparison](../../scripts/build-edits-conformance#estree-traversal)
checks estree-walker 3.0.3 and Rollup's installed 2.0.2. The Vite SVG filter
loads the module but does not call the walker. Rollup scope attachment
exercises traversal separately. The [benchmarks](bench/results) measure
that API, with no claim of a Vite build speedup.
