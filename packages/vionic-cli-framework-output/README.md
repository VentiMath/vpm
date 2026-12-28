# vionic-cli-framework-output

An independent implementation of the logging and task output used by
Capacitor 8.2.0. The reference is `@ionic/cli-framework-output` 2.2.8.

```js
import { createDefaultLogger, StreamOutputStrategy, LOGGER_LEVELS } from "vionic-cli-framework-output";

const output = new StreamOutputStrategy({ stream: process.stderr });
const logger = createDefaultLogger({
  output,
  formatterOptions: {
    titleize: false,
    tags: new Map([[LOGGER_LEVELS.INFO, "[info]"]]),
  },
});
logger.info("Copying web assets");
```

The caller selects stdout or stderr. This keeps machine-readable output
separate when Capacitor selects stderr in JSON mode. Tagged messages use
[vionic-utils-terminal](../vionic-utils-terminal) for wrapping and indentation.
Raw prompt text bypasses formatting. The default threshold is INFO.

Stream tasks print one result per operation. TTY tasks redraw progress
every 50 ms, clear all occupied rows before a warning, and stop the timer
on success or failure. Display width includes wide characters and ignores
ANSI styles. Elapsed times use the monotonic process clock.

The supported formatter is Capacitor's flat tagged format. Automatic title
styling, custom handler pipelines, stream adapters and a standalone redrawer
are outside this package's scope.

[Capacitor checks](../../scripts/native-run-conformance#mobile-cli-output) ·
[Node and Bun measurements](bench/results) use a memory stream and exclude terminal I/O.
