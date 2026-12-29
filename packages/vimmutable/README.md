# vimmutable

Persistent snapshots for the short lists and ordered maps exchanged with Sass Embedded. Targets the Immutable.js 5.2.1 operations used by that compiler.

```js
import { List, OrderedMap } from "vimmutable";

const units = List(["in", "s"]);
const values = OrderedMap([[units, 12]]);
values.get(List(["in", "s"])); // 12
units.delete(0).toArray(); // ["s"]
units.toArray(); // ["in", "s"]
```

Lists support negative reads, unit cancellation, mapping, sorting and iteration. Ordered maps retain insertion order, compare Sass keys by value, check equality on hash collisions and return detached entry pairs. Updates copy short sequences. Values themselves are shared and must keep stable equality and hash behavior.

Use the package consistently for both sides of a Sass callback. Hash numbers are local implementation details. Cross-library collection branding, sparse list growth, lazy sequences, transient updates and the rest of the Immutable.js API are outside this scope. List writes accept existing positions or an append at the next index.

[Caller checks](../../scripts/sass-helpers-conformance#values) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
