# vcapacitor-core

A dependency-free JavaScript bridge for the web, iOS and Android. The compatibility
target is `@capacitor/core` 9.2.0, with the same application paths checked on 8.2.0.
The native shell supplies the transport, plugin headers and platform implementations.

```ts
import { Capacitor, registerPlugin, type PluginListenerHandle } from "vcapacitor-core";

const push = registerPlugin<{
  addListener(name: "notificationActionPerformed", handle: (event: { route: string }) => void): Promise<PluginListenerHandle>;
}>("Push");

if (Capacitor.isPluginAvailable("Push")) {
  const handle = await push.addListener("notificationActionPerformed", event => console.log(event.route));
  // When the owner unmounts
  await handle.remove();
}
```

Use the same bridge for application imports and existing plugins. For example, a
Vite consumer can resolve `@capacitor/core` to the absolute path of the installed
`vcapacitor-core/index.mjs` entry for `@capacitor/app`. Keep the native toolchain
and its peer dependencies available. Install the shell before importing plugins.

## Scope

- Platform and plugin checks, file URL conversion, native promises, callbacks,
  and listener handles. Missing plugins reject with `UNIMPLEMENTED`.
- Shared registrations across modules. Getting a method again returns the same
  function. Awaiting the namespace does not invoke a native `then` method.
- Lazy web implementations share an in-flight load and retry after a rejected
  import. `WebPlugin` supports retained events and window event subscriptions.
- Native callbacks can arrive before registration resolves. If registration
  fails, the old callback ignores further events, including after a retry.
- Listener removal is safe to repeat. Await `addListener` before calling `remove`.

The CLI, native runtimes, built-in HTTP, cookies, system bars and WebView APIs,
custom platforms and legacy promise-handle shims are outside this scope. A
device check is still needed before adoption. The benchmark measures JavaScript
dispatch against an in-memory transport. It excludes native UI, IPC and network
latency.
