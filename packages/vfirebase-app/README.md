# vfirebase-app

An independent implementation of the modular Firebase web app APIs used by
VentiMath. Targets `@firebase/app` 0.16.8 and checks the site’s 0.14.9.
The runtime uses VPM's component registry, utilities, logger and IndexedDB
wrapper. It makes no network requests of its own.

```js
import { initializeApp, getApp, deleteApp } from "vfirebase-app";

const app = initializeApp({ projectId: "demo-local", appId: "1:1:web:reader" });
console.log(getApp() === app);
await deleteApp(app);
```

## Integration

Resolve all SDK imports of `@firebase/app` to the same module. A named client
can coexist with the default client. Calling `initializeApp` again with matching
settings returns the existing client. The presence of any app alone does not
establish that a default client exists.

The package includes registration and provider hooks used by the web SDKs,
version reporting, log callbacks and daily heartbeat headers. The public
`SDK_VERSION` follows the target web SDK's value, 13.5.0. The platform string
identifies the VPM build. Heartbeat data uses a separate IndexedDB store and
falls back to memory when storage is unavailable.

Conflicting initialization returns `app/duplicate-app` with the app name and
mismatch category, omitting configuration values. Concurrent deletion shares
one cleanup. A failed cleanup leaves the old handle invalid, and an old client
cannot unregister its replacement.

Server App and Trusted Types script loading are outside this client scope.
Auth, Firestore, Database and Storage still come from separate SDKs.
[Browser and archive checks](../../scripts/firebase-client-conformance) use
synthetic settings. [Benchmarks](bench/results/README.md) measure local work.

## Web integration

In the site trial, both the lazy initializer and its module mock used
`vfirebase-app`. The existing Auth 1.13.13 and Storage 0.14.7 pins stayed
in place. A frozen Bun 1.5.0 install removed the original App runtime and
reduced the root lock from 683 to 678 records. All 10 sign-in and 9 trip
test files passed. [Chrome checks](../../scripts/firebase-client-conformance#modular-app-with-the-released-web-clients)
covered twelve reload phases, synthetic sign-in, linking, sign-out,
popup fallback and uploads. Real accounts and deployed rules were outside
the trial. [Initialization measurements](bench/integration/README.md) use
the site’s 0.14.9 control.
