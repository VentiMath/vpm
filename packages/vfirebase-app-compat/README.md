# vfirebase-app-compat

An independently implemented compatibility namespace for Firebase web clients.
It targets `@firebase/app-compat` 0.5.24 and checks VentiMath's 0.5.9.
It shares the client registry and configuration checks in [vfirebase-app](../vfirebase-app).

```js
import firebase from "vfirebase-app-compat";

const config = { projectId: "demo-local", appId: "1:1:web:reader" };
const app = firebase.initializeApp(config);
console.log(app === firebase.app());
await app.delete();
```

A named app can exist without a default app. Call `initializeApp(config)`
directly when starting the default client. Matching settings reuse that client.
Conflicting settings raise an error without printing the configuration.

## Registration and lifecycle

Service SDKs register their factories with `INTERNAL.registerComponent`.
Public services expose their constructors and static helpers on the namespace
and resolve per app. Private providers remain internal. The compatibility
wrapper tracks the identity of the modular client, so removing it through
either API permits a new client with the same name.

Resolve `@firebase/app` and `@firebase/app-compat` consistently across all
imports, including the service SDKs. Duplicate copies create separate
registries. Auth, Firestore, Realtime Database and Storage come from their own
SDKs. This package covers the web namespace and excludes server apps, CDN
script loading and service implementations.

## Verification

[Conformance checks](../../scripts/firebase-client-conformance) compare both
controls on Node and Bun and load the site's service SDKs in Chrome with
connections blocked. They cover local initialization and service access.
Signed-in requests and remote persistence need separate application checks.

[Benchmark results](bench/results/README.md) measure namespace operations
independently of network and authentication time.
