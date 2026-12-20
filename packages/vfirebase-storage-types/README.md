# vfirebase-storage-types

TypeScript declarations for the Firebase Storage compatibility API. The
boarding-pass uploader writes a browser `File` with its content type, awaits
completion, then records the path on the traveler checklist.

```ts
import type { FirebaseStorage } from "vfirebase-storage-types";

async function upload(storage: FirebaseStorage, path: string, file: File) {
  const result = await storage.ref(path).put(file, { contentType: file.type });
  return result.ref.fullPath;
}
```

The target is `@firebase/storage-types` 0.8.5. The same upload checks run
against VentiMath's 0.8.3. References, metadata, list results, cancellation,
emulator settings and upload progress are included. Progress events, states
and string formats use the values the SDK exposes. A task's `then` callback
determines the resulting promise type.

The only dependency is [vfirebase-app-types](../vfirebase-app-types).
Use type-only imports. Firebase still supplies upload transport and storage
rules. The internal error-code enum and private SDK methods are outside scope.
No boarding passes or credentials are used by the checks.

[Packed SDK checks](../../scripts/firebase-client-conformance) · [Compiler measurements](bench/README.md)
