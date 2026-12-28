# vionic-utils-subprocess

An independent implementation of the `@ionic/utils-subprocess` 3.0.1 APIs
used by Capacitor 8.2.0 for mobile builds, tool discovery and IPC.

```js
import { which, Subprocess } from "vionic-utils-subprocess";

const tool = await which("xcodebuild");
const version = await new Subprocess(tool, ["-version"]).output();
```

- `which` and `findExecutables` preserve search order across concurrent
  filesystem checks. Explicit paths pass through without a stat. Windows
  uses extension order before directory order. Both calls honor an explicit
  PATHEXT even when the host supplies a different list.
- `Subprocess` expands leading home shortcuts in PATH and passes arguments
  to [vcross-spawn](../vcross-spawn). Capture leaves caller options intact.
  `run()` exposes its child as `.p`. Direct `spawn` and `fork` are available.
- `output()` returns stdout. `combinedOutput()` and captured failures include
  both channels in delivery order. Each channel decodes UTF-8 separately so
  an intervening diagnostic cannot corrupt a split character. Pipe scheduling
  determines the order. Capture buffers the full output in memory.
- `SubprocessError` carries the exit code, signal or underlying launch error.
  Command description and shell formatting helpers such as `bashify` are
  outside the mobile caller surface.

[Caller checks](../../scripts/native-run-conformance#mobile-commands) ·
[Measurements](bench/results) cover path conversion, command preparation and
synthetic piped output. They exclude process launch and external tool time.
