# vfirebase-logger

An independent implementation of the public `@firebase/logger` 0.5.2 API.
The VentiMath client uses 0.5.0 through Firebase app, Auth and Firestore.
Both versions are comparison controls. There are no runtime dependencies.

```js
import { Logger, setUserLogHandler } from "vfirebase-logger";

const records = [];
const client = new Logger("reader");
client.setLogLevel("warn");
setUserLogHandler(({ level, message }) => records.push({ level, message }));
client.warn("Cache miss", { page: 3 });
setUserLogHandler(null);
```

## Behavior

- The default console threshold is `info`. The `log` method uses `verbose`.
  Custom `logHandler` and `userLogHandler` functions receive raw calls at all
  levels, with the user handler called first.
- `setLogLevel` and `setUserLogHandler` update existing instances. Create
  clients before registering diagnostics and resolve all SDK imports to one
  copy. Later clients begin at `info` with no user callback.
- The callback installed by `setUserLogHandler` follows each client's level
  unless a level is supplied in its options. It receives the original arguments
  alongside the formatted message. Treat those arguments as potentially private.

## Differences and checks

Filtered messages skip JSON formatting, so a suppressed diagnostic cannot invoke
an object's `toJSON`. Invalid levels and handlers throw before changing settings.
Shared settings use weak keys for local callback overrides and a revision number
for levels, allowing discarded clients to be collected.

The [comparison fixtures](../../scripts/firebase-logger-conformance) cover both
upstream versions, packed installs and Chrome with the app and compat SDKs.
[Isolated measurements](bench/results/README.md) exclude console I/O. Filtering a structured diagnostic saved time on both runtimes. On Node, a bare custom handler took 13 ns versus 6 ns and the default suppressed debug call took 3 ns versus 2 ns.
This package implements logging only. It does not replace the SDKs that use it.
