# vfirebase-firestore-types

Web compatibility declarations for VentiMath's contest results, live
collections, participant registration and user preferences. Targets
`@firebase/firestore-types` 3.0.5 and tests the site's 3.0.3.

```ts
import type { CollectionReference } from "vfirebase-firestore-types";

type Result = { country: string; rank: number };

function watch(rows: CollectionReference<Result>) {
  return rows.orderBy("rank").limit(20).onSnapshot(page => {
    for (const row of page.docs) console.log(row.data().country);
  });
}
```

A single-document read can return a snapshot with no data. Query rows have
data. A converter carries its model through listeners, transactions and writes.
Whole-document writes require all model fields. A merge can supply a subset,
and a field mask and a merge flag are mutually exclusive. Raw documents retain
Firebase's dynamic field access for callers without a converter. The client at
`db.app` has the same checked type as the other services.

Includes live listeners, snapshot metadata, read sources, query constraints,
batches, transactions, timestamps, field transforms and emulator settings.
Bundle loading, persistence index management and the Admin SDK are outside
scope. The service SDK still performs every read and write.

Use type-only imports. The package depends only on
[vfirebase-app-types](../vfirebase-app-types). The
[consumer tests](../../scripts/firebase-client-conformance) check both
module formats and compiler resolution modes.
[Measurements](bench/README.md) cover the compiler only.
