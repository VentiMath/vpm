# vopen-draft-logger

Scoped diagnostics for the browser request interceptors used by Mock Service
Worker. Targets the public Logger interface in @open-draft/logger 0.3.0.

```js
import { Logger } from "vopen-draft-logger"
const log = new Logger("worker").extend("fetch")
const finish = log.info("reading %s", "fixtures")
finish("ready")
```

Set `DEBUG` on the browser global or in the Node environment before
constructing a logger. Use `1`, `true` or a name prefix. An optional
`LOG_LEVEL` selects one of debug, info, success, warning or error.
`only` runs a callback for enabled names regardless of level. Children use
colon-separated names and read the settings when created.

All levels including debug are silent by default. Filtered calls skip
formatting and timer reads. The completion function returned by info is
safe to call even if the message was filtered out. Circular values in
active diagnostics become `[unserializable]`. Exact formatting for arbitrary
non-string messages is outside the tested interceptor scope.

[Comparison](../../scripts/testing-library-conformance#mock-request-logging) ·
[Measurements](bench/results) · [Provenance](PROVENANCE.json)
