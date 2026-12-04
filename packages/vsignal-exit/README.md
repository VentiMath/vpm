# vsignal-exit

Independent synchronous process-exit cleanup targeting **signal-exit 4.1.0**.
Zero dependencies; Node 24 and Bun 1.4.4.

```js
import {onExit} from 'vsignal-exit';
const unsubscribe = onExit((code, signal) => {
  // Synchronous cleanup only. Return true to handle an otherwise fatal signal.
});
unsubscribe();
```

Handles natural completion, explicit exit and catchable terminating signals.
Bun receives a native exit bridge because its natural termination bypasses
`process.emit`; upstream 4.1.0 misses those callbacks on Bun 1.4.4.
`alwaysLast` callbacks run after ordinary cleanup callbacks. Existing process
exit listeners run before these hooks. Each phase fires once; asynchronous
cleanup cannot delay termination. SIGKILL and a fatal runtime crash cannot be
intercepted. An application-owned listener on a signal retains responsibility
for that signal. Returning true only cancels our signal re-send, never a numeric
process exit that has already begun.

Supports named `onExit`, `load`, `unload` and `signals`, the `signals` and
`browser` subpaths, and a callable CommonJS/default alias for Ionic's older
signal-exit 3 caller. Browser/non-process environments have no-op hooks. Module
loading does not install process listeners; registration/load does. The
signal-exit 4 shared-hub protocol keeps installed upstream copies interoperable.

Every unsubscribe closure owns one registration and is idempotent. Removing a
callback during shutdown does not skip the next one. Reloading preserves process
instrumentation installed by other code. These cases have focused regressions;
the upstream callback array can skip or remove unrelated cleanup in the first
two cases. Snapshot dispatch applies when VPM creates the shared hub; a hub
already created by upstream retains upstream's dispatch behavior.

[Acceptance](../../scripts/signal-exit-conformance/README.md) includes isolated
process termination, mixed current/legacy copies, unchanged Ionic and
foreground-child callers, public types and fresh installs.
[Measurements](bench/README.md) cover registration and listener installation.
Built and tested; publication and app adoption remain separate.
