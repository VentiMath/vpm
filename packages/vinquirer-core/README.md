# vinquirer-core

A terminal prompt engine for the worker-directory question in MSW 2.7.5.
The compatibility target is the part of @inquirer/core 10.3.2 that drives
@inquirer/confirm 5.1.21. The website does not run this code.

```js
const { createPrompt, useKeypress, isEnterKey } = require("vinquirer-core")
const pause = createPrompt(({ message }, done) => {
  useKeypress(key => { if (isEnterKey(key)) done(true) })
  return message
})
await pause({ message: "Press Enter to continue" })
```

Each prompt owns its readline session, render state, key handlers and cleanup.
Call hooks in a stable order while rendering. A key can update several values
before the screen is redrawn. Use separate streams for simultaneous prompts.
The returned promise has a cancel method. The optional second argument accepts
input, output, signal and clearPromptOnDone.

An already aborted request attaches no listeners. Closing the input before
answering rejects the promise. In a dumb terminal where readline inserts
Backspace literally, editing removes the preceding character. Interrupting a
prompt discards any buffered reply. Callers should handle these rejections.

The scope covers confirmation themes, hooks, screen updates and cancellation.
Pagination, other prompt families, editor launchers and the full set of
Inquirer key utilities are outside the tested surface.

[Prompt checks](../../scripts/terminal-layout-conformance#inquirer) ·
[Measurements](bench/results)
