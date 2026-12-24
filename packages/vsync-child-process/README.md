# vsync-child-process

Interactive child processes for the synchronous Sass Embedded 2.3 compiler.
Targets the sync-child-process 1.1.1 interface used by that compiler on
Node 24 and Bun. The only dependency is [vsync-message-port](../vsync-message-port).

```js
const { SyncChildProcess } = require("vsync-child-process")
const task = new SyncChildProcess(process.execPath, [
  "-e", "process.stdin.pipe(process.stdout)"
])
task.stdin.write("hello")
task.stdin.end()
for (;;) {
  const { done, value } = task.next()
  if (done) break
  process[value.type].write(value.data)
}
```

The worker owns the process and both output pipes. Each blocking `next()`
returns one stdout or stderr buffer until the pipes close. The first completed
result carries the exit code or signal. Later calls stay done. Launch errors
retain their system code and are followed by a status-one exit. The host
can request termination with `kill()`.

A write snapshots the visible bytes. Writing a 128-byte buffer left it
intact on both runtimes, while the upstream implementation transferred
its backing storage and left a zero-length view. The worker pauses output
at 1 MiB outstanding and resumes as the host consumes it. Writes acknowledge
queueing, so callers must still bound input. End stdin and drain through
completion. A blocked caller cannot run timers. Set a subprocess timeout
when necessary. Custom stdio, IPC and an asynchronous ChildProcess API
are outside this package's scope.

[Caller checks](../../scripts/sass-helpers-conformance#interactive-child-process)
and [local benchmarks](bench/results).
