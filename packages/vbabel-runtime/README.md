# vbabel-runtime

The MUI X 8.7.0 browser pickers use two Babel helpers to combine props and
pass a subset along to the next component. This package implements both
without runtime dependencies. It targets their Babel 8.1.8 contracts and
retains Babel 7.28.6 import paths for already compiled components.

~~~js
import merge from "vbabel-runtime/helpers/extends"
import omit from "vbabel-runtime/helpers/objectWithoutPropertiesLoose"

const input = merge({}, defaults, omit(props, ["open", "onClose"]))
~~~

`extends` writes into its first argument using native assignment semantics,
including enumerable symbol keys. The loose rest helper returns a new object
with only the remaining own enumerable string keys. It skips excluded getters
and preserves an own `__proto__` field as data.

When using the original compiled pickers, map these exact imports in the bundler.

| Picker import | Replacement |
| --- | --- |
| `@babel/runtime/helpers/esm/extends` | `vbabel-runtime/helpers/esm/extends` |
| `@babel/runtime/helpers/esm/objectWithoutPropertiesLoose` | `vbabel-runtime/helpers/esm/objectWithoutPropertiesLoose` |

Other Babel helpers and generators are outside this package. A global
`@babel/runtime` override could break unrelated compiled code.

[Picker checks](../../scripts/babel-runtime-conformance/) ·
[Measurements](bench/results/)
