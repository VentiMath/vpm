# vfirebase-storage

Authenticated uploads from a modular Firebase web app. The comparison targets
are @firebase/storage 0.14.1 and 0.14.7. The package has no runtime dependencies.
Pass the app that owns the signed-in user.

```ts
import { getStorage, ref, uploadBytesResumable } from "vfirebase-storage";

const object = ref(getStorage(app), path);
const upload = uploadBytesResumable(object, file, { contentType: file.type });
const receipt = await upload;
await savePath(receipt.ref.fullPath);
```

An upload sends a single multipart request up to 256 KiB. Larger uploads use
a resumable session. Progress counts acknowledged bytes. After a pause or
lost response, the client queries the session before sending more data.
A matching bucket, object name and byte count are required to resolve the task.
If a final response is lost and the session cannot provide a matching receipt,
the task rejects. The client does not attempt a privileged read or assume the
object was never written.

Use `task.on("state_changed", observer)` to track progress, or call `pause`,
`resume` and `cancel` on the task. Cancellation stops local work. It cannot
roll back a request the server has already committed. App deletion stops all
outstanding tasks. Authentication and App Check use the current app's
providers at each request.

## Scope

The package covers the explicit-app upload path. Firebase still provides
the app container, identity, bucket, server rules and persistence. The client
accepts File, Blob, Uint8Array and ArrayBuffer inputs. It supports relative
references, gs:// paths, Firebase HTTPS object paths and a local emulator
endpoint with an optional token string. It refuses redirects and cross-origin
session URLs. Reads, listing, deletion, the implicit default app, compat
namespaces and persistent recovery across page reloads are outside this scope.

[Comparison and install checks](../../scripts/firebase-client-conformance)
 · [Node and Bun measurements](bench/results/README.md)
