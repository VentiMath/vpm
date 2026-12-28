# vopen

An independent implementation of the `open` 8.4.2 calls in Capacitor
8.2.0 for launching native projects and an optional web link.

```js
import open from "vopen";

await open("/work/App.xcworkspace", { wait: false });
await open("/work/android", { app: { name: "/Applications/Android Studio.app" } });
```

Use one target and optionally one application name or executable path.
The application and target travel as separate arguments. A relative
target starting with a dash becomes an absolute path.

- macOS uses `open` with the optional `-a` bundle and `-W` wait flag.
- Windows and Linux launch the configured Android Studio executable
  directly. Desktop defaults use Explorer on Windows and the system
  `xdg-open` on Linux. WSL web URLs use `explorer.exe` via Windows
  interoperability. Linux file paths remain local.

The default detached call resolves with the child after the spawn event.
An executable that cannot start rejects the promise. A successful spawn
confirms process creation only. With `wait: true`, the promise observes the
launcher exit and rejects a nonzero exit or signal. A launcher can hand
off to an existing application and exit immediately.

This scope excludes application fallback lists, custom app arguments,
browser aliases and desktop-specific background or new-instance flags.

[Capacitor checks](../../scripts/native-run-conformance#desktop-launchers) ·
[Benchmarks](bench/results) use a recording child and exclude IDE startup.
