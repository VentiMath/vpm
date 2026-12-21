# vstyleq

Combines compiled class names, inline values and source labels. Targets the
`styleq` 0.2.1 interface used by precompiled styles.

```ts
import { styleq } from "vstyleq";

const layout = { $$css: true, display: "flex", gap: "small" };
const wide = { $$css: true, gap: "large" };
const [className, style] = styleq(layout, [wide, { "--width": 12 }]);
// className is "flex large" and style is { "--width": 12 }
```

The last declaration for a slot wins. A null value clears a slot and an
undefined inline value leaves it alone. String `$$css` labels contribute to
the third result, even when a later declaration replaces every class.

`styleq.factory` accepts a per-rule `transform` and `disableMix` to keep inline
values independent of compiled slots. `disableCache` is accepted for compatibility.
All calls read current values, including edits to a previously used object.
This can cost more on repeated static layouts. Property lookup uses own keys
only. Inputs can be nested without recursive calls and cycles raise a TypeError.

See the [comparison cases](../../scripts/styleq-conformance) and
[measurements](bench/results/README.md).
