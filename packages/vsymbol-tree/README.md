# vsymbol-tree

Keep ordered parent, child and sibling links for JavaScript objects.
A private weak map per tree leaves the objects untouched, so a frozen
object can occupy a different position in each tree.

```js
import Tree from "vsymbol-tree";
const tree = new Tree();
const list = Object.freeze({});
const row = tree.appendChild(list, {});
tree.parent(row) === list; // true
tree.childrenCount(list); // 1
```

The public operations match symbol-tree 3.2.4 as used by jsdom.
CommonJS returns the same constructor. A description is accepted for
compatibility. No metadata symbol or private node accessor is exposed.

- Walk a subtree in document order with `treeIterator(root)` or in reverse
  with `{ reverse: true }`. Ancestor walks include the starting object.
  Array helpers take `array`, `filter` and `thisArg`.
- `remove` detaches a subtree without discarding its children. Inserting
  an attached object, itself or an ancestor throws before any links change.
  Checking for a cycle costs one parent walk when inserting a subtree.
- Child counts are constant time. Inserting before a sibling or removing
  a non-final child invalidates that parent's cached positions. Reading
  an index repairs the necessary range. Other parents retain their caches.

See the [jsdom checks](../../scripts/testing-library-conformance#object-trees)
and [measurements](bench/results).
