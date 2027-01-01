# vcapacitor-app

JavaScript access to launch URLs and app events through [vcapacitor-core](../vcapacitor-core).
Targets `@capacitor/app` 9.0.2 and checks the app link and web lifecycle paths
against 8.1.1 as well.

```ts
import { App } from "vcapacitor-app";
import { Capacitor } from "vcapacitor-core";

async function watchLinks(handleUrl: (url: string) => void) {
  if (!Capacitor.isNativePlatform()) return;
  const listener = await App.addListener("appUrlOpen", ({ url }) => handleUrl(url));
  try {
    const launch = await App.getLaunchUrl();
    if (launch?.url) handleUrl(launch.url);
    return listener;
  } catch (error) {
    await listener.remove();
    throw error;
  }
}
```

Subscribe before reading the launch URL so a link arriving during startup can
be delivered. The same URL can arrive twice. Validate incoming destinations
and handle duplicates before routing. Call `remove()` on the returned handle
when the owner unmounts.

## Platform behavior

- The shell must inject its bridge and App plugin before imports. Keep the
  native `@capacitor/app` installation for Gradle and Swift Package Manager.
  Switch application JavaScript imports to `vcapacitor-app` and use a single
  `vcapacitor-core` instance throughout the bundle.
- Native calls, including back button and edge gesture support, depend on
  the methods exposed by the installed plugin. The tests simulate the bridge.
  Check real links on Android and iOS before shipping.
- On the web, `getLaunchUrl()` returns `{ url: "" }`. Visibility changes send
  `appStateChange` followed by `pause` or `resume`. The first lifecycle
  subscription attaches the document listener and the last removal detaches it.
  When a new document replaces the previous one, adding a lifecycle listener
  transfers observation to the current document.
  App language uses the primary language subtag. Native controls and app info
  reject with `UNIMPLEMENTED`.
- Server rendering can read the launch URL and state without a document.
  In that case the app is treated as active and no listeners are attached.
