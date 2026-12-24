# vsupports-color

Terminal color capabilities for Sass diagnostics. Targets the supports-color
8.1.1 API used by Sass Embedded 2.3.0. The only package dependency
is [vhas-flag](../vhas-flag).

```js
const colors = require("vsupports-color")
const alertColor = Boolean(colors.stdout)
const terminal = colors.supportsColor(process.stderr, { sniffFlags: false })
```

`stdout` and `stderr` describe the streams at import time. A result is
`false` or an object with `level` (1, 2 or 3), `hasBasic`, `has256` and
`has16m`. Explicit probes read the current environment. CLI flags are
captured at startup and ignored when `sniffFlags` is false.

In 8.1.1 a forced color setting can persist after the variable is removed.
On a redirected xterm stream, setting and then removing `FORCE_COLOR=1`
produced levels 0, 1, 1. VPM returns 0, 1, 0. Negative forces are clamped
to zero. These changes keep one probe from affecting the next.

This is the Node and Bun terminal interface. Browser-specific detection and
later major-version APIs are outside scope. Sass reads the stdout snapshot
unless the caller passes an explicit `alertColor` setting.

[Caller comparisons](../../scripts/sass-helpers-conformance) ·
[Measurements](bench/results)
