# vdequal

Independent structural equality for the accessibility role queries used in
VentiMath's frontend tests. Both imports support CommonJS and ES modules.
Neither entry has runtime dependencies.

```js
import { dequal } from "vdequal/lite";

const check = { name: "input", attributes: [{ name: "type", value: "checkbox" }] };
dequal(check, { attributes: [{ value: "checkbox", name: "type" }], name: "input" }); // true
```

## Which entry to use

- `vdequal/lite` covers primitives, arrays, dates, regular expressions and
  records, including class instances. It suits the element and attribute
  descriptions that `aria-query` 5.3.0 compares for Testing Library DOM 10.4.1.
- `vdequal` also compares sets, maps, array buffers, typed arrays and
  data views. It compares map keys and set members structurally. A native
  lookup suffices for a primitive key. For object keys it matches each entry
  once, so the cost can be quadratic in the number of object keys.

Both entries expect acyclic data in one realm. Record comparison uses
own enumerable string keys, ignoring order. Different classes compare
unequal. Array positions are ordered, holes compare like `undefined`, and
extra array properties are ignored. Scalar `NaN` matches `NaN`. Typed array
elements use strict equality. Getters can run. Cycles, boxed primitives,
weak collections and host objects are outside scope.

## Differences from dequal 2.0.3

- A missing map key cannot stand in for a key with value `undefined`.
- Two structurally equal set members cannot match the same member twice.
- Distinct but structurally equal object keys in a map are paired with
  their values, regardless of insertion order.
- A record's own `constructor` field is treated as data. A hidden property
  cannot count as an enumerable match.

See the [application comparisons](../../scripts/dequal-conformance),
[benchmark recordings](bench/results/README.md) and [provenance](PROVENANCE.json).
