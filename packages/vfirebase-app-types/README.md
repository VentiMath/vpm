# vfirebase-app-types

TypeScript declarations for Firebase compatibility clients. The web SDK uses
these types for named and default clients, log settings and service registration.
The target is `@firebase/app-types` 0.9.6. Tests also cover VentiMath's 0.9.3.

```ts
import type { FirebaseNamespace, FirebaseOptions } from "vfirebase-app-types";

function start(firebase: FirebaseNamespace, options: FirebaseOptions) {
  const app = firebase.initializeApp(options);
  return app.name;
}
```

The app name and options reference are read-only, matching the client getters.
The data collection setting remains writable. The `/private` entry covers the
registration and service handles used by Storage and Database. Its explicit
type export works without a file extension in NodeNext ESM. Both upstream
controls need `/private.js` in that mode.

This package ships no JavaScript. The declarations are independent of a
specific logger implementation. Map both `@firebase/app-types` and
`@firebase/app-types/private` to their corresponding entries for SDK consumers.
The umbrella `firebase/compat` namespace has additional declarations of its own.
Server apps, arbitrary internal SDK hooks and runtime initialization are outside
this package. See [vfirebase-app-compat](../vfirebase-app-compat) for the runtime.

[Compiler tests](../../scripts/firebase-client-conformance) check both module
formats, rejected inputs and packed installs.
[Measurements](bench/README.md) cover TypeScript work only.
