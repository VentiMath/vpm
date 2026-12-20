# vfirebase-util

Independent client helpers for Firebase app setup, Auth, Realtime Database,
Firestore and Storage. No runtime dependencies. The comparison versions are
`@firebase/util` 1.15.4 and the application's 1.14.0.

```js
import { deepCopy, getDefaultEmulatorHostnameAndPort } from "vfirebase-util";

const config = deepCopy({ projectId: "demo-local" });
const host = getDefaultEmulatorHostnameAndPort("firestore");
```

## Scope and differences

The package covers configuration, browser checks, asynchronous observers,
deferred callbacks, typed errors, JSON-like objects, UTF-8, Base64, query
strings, emulator metadata and the synchronous Realtime Database checksum.
The web SDK still imports `updateEmulatorBanner`. It displays a text status
in Cloud Workstations. Its presentation differs from the original banner.

- Subscribing after completion or failure schedules the terminal signal once.
  Unsubscribing cancels queued delivery. Both controls threw on late subscription.
- Dates compare by timestamp. An array differs from a record with numeric keys.
  Copying expects acyclic configuration data and skips `__proto__`.
- Decoding preserves embedded equals signs and treats bare keys as empty strings.
  Invalid Base64 groups and invalid ports fail early.
- The token utilities expose metadata and unsigned emulator fixtures only.
  They never verify identity. SHA-1 is used for database content compatibility.
- Private codec lookup tables and compression internals are outside the API.

[Checks](../../scripts/firebase-client-conformance) cover both controls, strict
types, frozen package installs and a signed-out browser client. They do not
exercise live Firebase traffic. [Measurements](bench/results/README.md) use
isolated workers and identical-source controls.
