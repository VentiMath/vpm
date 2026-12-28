# vcapacitor-cli

Sync a built web application into existing Capacitor 8 Android and iOS
projects. This independent implementation targets the two sync commands
used with Capacitor CLI 8.2.0 and the App 8.1.1 native plugin.

~~~sh
vcap sync android
vcap sync ios
~~~

~~~js
import { sync } from "vcapacitor-cli";
const { assets } = await sync("ios", { cwd: "./project" });
~~~

Run the web build first. Use a capacitor.config.json file with appId,
appName and a top-level webDir containing index.html. Install the native
platform, core and App packages in the project. Use one writer at a time.

- Android requires the existing Java 21 App and platform Gradle wiring
  and root SDK and dependency version variables. Sync writes plugin
  metadata and the empty library used by the Cordova project reference.
- iOS requires the existing CapApp-SPM package with Capacitor and
  CapacitorApp references. Sync updates the exact platform version,
  preserves custom Swift dependencies and combines AppPlugin with local
  classes. In the comparison fixture the upstream sync replaces the
  package and keeps only AppPlugin at the root. Keep the application's
  own native bridge verification in the build.

Web assets and metadata are staged on the destination filesystem.
Publishing replaces the public directory, so stale chunks disappear.
A rename failure triggers rollback. An incomplete rollback reports the
recovery directory. Use a trusted project with no concurrent file changes.

This scope excludes creating projects, Cordova plugins, additional native
packages, custom layouts, live reload, hooks, CocoaPods, device launches and
native builds. The runtime has no package dependencies.

[Caller tests](../../scripts/native-run-conformance#mobile-sync) ·
[Repeated sync benchmarks](bench/results)
