# vionic-utils-object

An independent implementation of the case-insensitive dictionary used by
`@ionic/utils-process` 2.1.12 when Capacitor prepares a Windows environment.
The reference is `@ionic/utils-object` 2.1.6.

```js
import { createCaseInsensitiveObject } from "vionic-utils-object";

const env = createCaseInsensitiveObject();
env.Path = "C:/tools";
env.PATH = "C:/sdk;C:/tools";
console.log(env.path, Object.keys(env)); // C:/sdk;C:/tools [ 'path' ]
```

String keys use JavaScript lowercase for reads, assignments, membership
and deletion. Enumeration and own-property descriptors use the stored
lowercase spelling. Symbols retain their identity.

The dictionary has a null prototype. Empty dictionaries have no inherited
`constructor`, and assigning `__proto__` retains the value as data. Define
descriptors using the lowercase spelling. Mixed-case descriptors are rejected
to avoid a second entry hidden from lookup. Ionic's standalone proxy handler
and `AliasedMap` are outside the Capacitor call path and omitted.

[Caller checks](../../scripts/native-run-conformance#environment-keys) ·
[Node and Bun benchmarks](bench/results)
