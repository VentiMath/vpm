# vfirebase-auth-types

Type-only contracts for VentiMath's Firebase Auth compatibility calls. The
compiler checks the site's `@firebase/auth-types` 0.13.0 and the 0.13.2 target.
The only dependency is [vfirebase-app-types](../vfirebase-app-types).

```ts
import type { FirebaseAuth } from "vfirebase-auth-types";

function watch(auth: FirebaseAuth, display: (uid: string | null) => void) {
  return auth.onAuthStateChanged(user => display(user?.uid ?? null));
}
```

The declarations cover Google and Apple popup and native credentials,
email/password and anonymous sign-in, account linking, provider data, token
access, listeners, sign-out and emulator settings. Importing these types also
adds optional Auth accessors to the app declarations. Listeners accept the
signed-out state even in object form. Custom token claims require narrowing.

The SDK's compatibility namespace refers to additional provider constructors.
They are included so those declarations resolve. Phone verification flows,
multifactor enrollment, redirect workflows and password recovery are outside
the tested scope. Use type-only imports. An installed Auth implementation is
still required for every runtime operation.

[Tests](../../scripts/firebase-client-conformance) use strict compilation and
packed installations. [Measurements](bench/README.md) describe compiler work.
No credentials are sent and no users are created.
