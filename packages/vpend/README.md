# vpend

A callback queue for fd-slicer 1.1.0, used by yauzl to read mobile
archives through native-run. It targets pend 1.2.0 and has no runtime
dependencies.

```js
import Pend from "vpend";

const reads = new Pend();
reads.max = 1;
reads.go(done => readHeader(done));
reads.go(done => readEntry(done));
reads.wait(error => report(error));
```

- `max` defaults to Infinity. Set a positive integer to limit active work.
  Raising the limit starts waiting tasks when capacity opens up.
- `go(task)` starts work in submission order. Each task calls its
  completion function once, optionally with an error.
- `hold()` counts work already underway and returns a completion function.
  A hold can take the active count above the limit.
- `pending` counts active work. `wait(listener)` calls the listener at
  idle, immediately if already idle. The first reported error stays on
  the queue for subsequent waits. An error does not cancel other work.

A synchronous throw before completion releases the task's slot, reports
the error to waiters and propagates it to the caller. A second completion
throws. If multiple callbacks throw during a drain, their failures are
collected in an AggregateError.

Backlogs drain iteratively. A queued task that calls its completion
synchronously returns to the drain loop before the next queued task
starts. This avoids a recursive call for each cancelled read. Code
should finish its work before calling the completion function. The
internal waiting and listener lists are private.

[Caller checks](../../scripts/native-run-conformance#archive-file-queue) · [Measurements](bench/results)
