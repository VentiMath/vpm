# vshallow-clone

Copy one level of JavaScript configuration data. This implementation targets shallow-clone 3.0.1 as used by clone-deep 4.0.1 under Babel Register. It depends on [vkind-of](../vkind-of).

```js
const copy = require("vshallow-clone");
const original = { ignore: [/parser/], plugins: [] };
const options = copy(original);
options.plugins === original.plugins; // true
const pattern = copy(original.ignore[0]);
pattern === original.ignore[0]; // false
```

- Records become ordinary objects with enumerable own fields, including symbols. An own `__proto__` becomes a data property. Copying reads enumerable getters.
- Arrays keep their length, own indices and holes. Nested values retain identity. The copy ignores custom array properties and uses the local Array constructor.
- Regular expressions retain flags and match position. Dates retain their time value. Copies use local built-ins, including for subclasses.
- Maps and sets receive new containers with the original members. Buffers and ArrayBuffers get independent bytes. The nine numeric views supported by the 3.x caller share their original bytes, offsets and lengths. DataView, BigInt views and Float16Array pass through.
- Error copies inherit from the input. Functions and primitives retain identity. In particular, a primitive symbol stays primitive where the control boxes it. A boxed symbol gets a new wrapper.

The scope is data and callbacks in build-tool configuration. This function does not reproduce class internals or property descriptors. See the [caller comparison](../../scripts/pirates-conformance#shallow-clone), [benchmarks](bench/results) and [provenance](PROVENANCE.json).
