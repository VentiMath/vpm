# vforeground-child

Independent foreground process lifecycle targeting **foreground-child 4.0.3**,
with the app's 3.3.1 calling conventions checked. Uses only `vsignal-exit`.
Node 24 and Bun 1.4.4.

```js
import {foregroundChild} from 'vforeground-child';
foregroundChild('node', ['build.cjs'], (code, signal, {watchdogPid}) => {
  // Optional cleanup; return false to retain the parent, a number to change its
  // exit code, or a signal to change its termination. A promise may delay it.
});
```

The child inherits stdin/stdout/stderr. Its code or signal becomes the parent's
termination after cleanup. Options such as cwd, env, shell and cancellation
remain native spawn options. Like current upstream 4, this uses native spawning,
not cross-spawn; Windows batch commands require an explicit shell. The overloads
accept a command/argument array, separate arguments, options and cleanup.

Signals are forwarded while the child runs. Forked parents forward IPC in both
directions. VPM preserves existing parent message listeners and removes only its
own bridge when finished. Cleanup rejection and handled spawn failures release
owned hooks, including when cleanup returns false and the parent continues.

An independent watchdog process observes its parent's IPC connection. If that
parent dies abruptly, it kills the tracked child after a 500 ms grace period;
normal child completion stops the watchdog. It does not poll the process table,
install a persistent parent-exit listener, or attempt to kill an entire process
tree. The `/watchdog` and `/proxy-signals` helpers are exported as in upstream.
Unexpected watchdog failure kills the child and reports an error on that child.
`watchdogPid` remains available to cleanup callers.

[Acceptance](../../scripts/foreground-child-conformance/README.md) checks real
child termination, signals, async cleanup, IPC, watchdog death detection, the
unchanged app glob CLI, types and packed consumers. Local signal tests are POSIX;
Windows runs its applicable subset in CI. [Measurements](bench/README.md) include
complete child-plus-watchdog lifecycle, not just argument preparation.
Built and tested; publication and app adoption remain separate.
