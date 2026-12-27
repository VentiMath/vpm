# vionic-utils-process

An independent implementation of the two `@ionic/utils-process` 2.1.12
functions used by `@ionic/utils-subprocess` 3.0.1 in Capacitor 8.2.0.

```js
import { createProcessEnv, getPathParts } from "vionic-utils-process";

const env = createProcessEnv(process.env, { ANDROID_HOME: "/opt/android" });
const directories = getPathParts(env.PATH);
```

- `createProcessEnv(...sources)` copies enumerable own variables into a
  fresh dictionary. Later values win, including explicit `undefined`.
  Pass the parent environment explicitly to include it. Windows uses
  [vionic-utils-object](../vionic-utils-object) for case-insensitive keys
  with lowercase enumeration. Other systems keep distinct spellings.
  Windows dictionaries have a null prototype. POSIX returns a plain
  object. Both copy `__proto__` as an own data property.
- `getPathParts(value)` splits PATH or PATHEXT on the platform delimiter.
  An omitted value reads the current process PATH. Empty segments,
  duplicates and spaces survive. An empty or missing PATH yields `[""]`.

The mobile callers use neither process-tree termination nor timers or
exit hooks. Those APIs are omitted. The only dependency is
`vionic-utils-object`, loaded on Windows.

[Capacitor checks](../../scripts/native-run-conformance#process-environments) ·
[Node and Bun benchmarks](bench/results)
