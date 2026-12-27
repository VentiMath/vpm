# vionic-utils-terminal

Device tables, build messages and terminal state for Capacitor 8.2.0,
native-run 2.0.3 and Ionic CLI output 2.2.8. The reference package is
@ionic/utils-terminal 2.3.5.

```js
import { columnar, wordWrap } from "vionic-utils-terminal";

const devices = columnar([["Pixel 8", "API 35", "demo-1"]], {
  headers: ["Name", "API", "Target ID"],
  vsep: " ",
});
const warning = wordWrap(message, { width: 80, indentation: 7 });
```

Tables measure visible cells with [vstring-width](../vstring-width).
A missing cell displays as empty. A newer emoji such as 🫠 takes two
columns where the reference counts one. ANSI and Unicode behavior follows
the VPM [wrapping](../vwrap-ansi), [slicing](../vslice-ansi) and
[stripping](../vstrip-ansi) helpers. The checks cover device names,
formatted CLI tags, ordinary build messages and column separators.

`expandPath` uses [vuntildify](../vuntildify) and resolves the result.
`prettyPath` can use the working directory, a relative path or the home
directory. Only complete directory components qualify for abbreviation,
so a sibling of the home directory cannot be mistaken for a child.

`TERMINAL_INFO` and `TTY_WIDTH` describe the environment at import.
`Cursor` writes only to a TTY. Hiding the cursor registers temporary
[vsignal-exit](../vsignal-exit) cleanup. Showing it removes that hook.
The package emits control sequences for Ionic progress output. It
does not run a prompt or control a device.

[Caller checks](../../scripts/native-run-conformance#mobile-terminal-output) · [Measurements](bench/results)
