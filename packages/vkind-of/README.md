# vkind-of

Classify values before Babel Register copies its transform options. This independent implementation targets the labels that clone-deep 4.0.1 and shallow-clone 3.0.1 consume from kind-of 6.0.3.

```js
const kindOf = require("vkind-of");
kindOf([/parser/]); // "array"
kindOf(/parser/); // "regexp"
kindOf({ next() {}, throw() {}, return() {} }); // "object"
```

The function labels primitives, callbacks, arrays, records, arguments, generators, common built-in collections, regular expressions, dates, errors and binary views. Its [declaration](index.d.cts) lists the return values. Both module systems expose the same callable.

A configuration record can define methods called `next`, `throw`, `return` or `callee`. Treating it as a generator or arguments object makes clone-deep share its nested values. VPM identifies these built-ins without calling user methods or reading constructor and tag getters on ordinary objects.

Custom tag names and unrecognized host types fall back to `object`. String and array iterators use local prototype identity. Proxy traps can run. The classifier does no copying or validation of the input.

See the [caller comparisons](../../scripts/pirates-conformance#kind-of), [benchmarks](bench/results) and [provenance](PROVENANCE.json).
