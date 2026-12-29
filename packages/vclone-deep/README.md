# vclone-deep

Copy nested options for Babel Register 7.29.7. The reference is clone-deep 4.0.1. The implementation combines [vkind-of](../vkind-of), [vis-plain-object](../vis-plain-object) and [vshallow-clone](../vshallow-clone).

```js
const copy = require("vclone-deep");
const transform = () => ({ visitor: {} });
const input = { plugins: [[transform, { strict: true }]], ignore: [/parser/] };
const local = copy(input);
local.plugins[0][1].strict = false;
input.plugins[0][1].strict; // true
local.plugins[0][0] === transform; // true
```

## Copy rules

- Copy nested configuration records and indexed arrays. Flatten inherited enumerable string options as the 4.x caller does. Non-enumerable record fields, symbol keys and extra properties on arrays are outside this operation. Getters on copied fields can run.
- Leave callbacks, class instances and ordinary null-prototype dictionaries shared by default. Dates, regular expressions, buffers, collections and views follow the shallow copier's rules. Map keys, Map values and Set members keep their identities.
- Repeated inputs in sibling branches get independent copies. References back to a parent point to the corresponding copy. Iterative traversal keeps deeply nested options off the JavaScript call stack.
- Preserve holes in arrays and keep `__proto__` as a data property. Copies of arrays use the local Array constructor.

Passing `true` as the second argument also copies instance fields onto an object with the same prototype. VPM skips constructor execution. This option cannot initialize private fields or native internal slots. A function as the second argument supplies the entire replacement for each object record it receives, including plain records, as in the 4.x implementation.

See the [Babel Register comparisons](../../scripts/pirates-conformance#clone-deep), [measurements](bench/results) and [provenance](PROVENANCE.json).
