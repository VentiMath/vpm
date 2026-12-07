# vee-first

Wait for the first of several EventEmitter events, remove the competing
listeners, and invoke a callback once. Zero runtime dependencies.

`vee-first` is an independent implementation of `ee-first` 1.1.1. It keeps the
callback API, deferred listener assignment, and `.cancel()` handle. It supports
Node.js 24+ and Bun; browser use requires an EventEmitter-compatible object.

## Use

```js
const { EventEmitter } = require('node:events');
const first = require('vee-first');

const response = new EventEmitter();
const socket = new EventEmitter();

const pending = first([
  [response, 'finish'],
  [socket, 'close', 'error'],
], (error, emitter, event, args) => {
  console.log('First event:', event, args);
});

response.emit('finish');
// The callback runs once; all listeners installed by this call are removed.

pending.cancel(); // Also safe after completion or repeated cancellation.
```

ES modules can use `import first from 'vee-first'`.

## API

### `first(sources, listener?)`

`sources` is an array of `[emitter, ...eventNames]` tuples. An emitter provides
`on()` and `removeListener()`; event names are strings or symbols.

The callback receives `(error, emitter, event, args)`. `error` is the first payload
from an event named `'error'`, or `null` for other events. `args` contains all
emitted arguments. Error payloads are passed through unchanged, including values
that are not `Error` objects.

All listeners installed by this call are removed before the callback runs. Existing
listeners owned by other code are left in place. Exceptions thrown by your callback
propagate to the emitter's caller.

The returned handle is callable: `handle(listener)` sets or replaces the callback.
This supports the deferred assignment style of `ee-first`. Set a callback before an
event is emitted; an event arriving without one throws after listener cleanup.
An empty `sources` array returns an inert, cancellable handle.

### `handle.cancel()`

Detach the listeners installed by this call without invoking the callback.
Cancellation is idempotent and does not reattach listeners. After completion or
cancellation, assigning another callback does not restart the group.

## Improvements and compatibility

- Ships TypeScript declarations with no type-package dependency for consumers.
- Uses one race coordinator and a flat subscription ledger; settled handles release
  their callback and subscription references.
- Guards against a second invocation when duplicate listeners are already in an
  emitter's dispatch snapshot, including reentrant event emission during cleanup.
- Handles an event winning during a `newListener` hook without leaving a late
  subscription behind.
- Validates the complete source list before registration and rolls back listeners
  when registration throws.
- Attempts every competing removal even if a removal hook throws, then rethrows
  the first cleanup error. An original registration failure takes precedence over
  secondary rollback errors. Emitters must actually detach when removeListener is called.

Valid `ee-first` callback, thunk, and cancellation usage is preserved. Invalid
emitters, event names, and callbacks now receive explicit `TypeError`s. Inputs are
snapshotted before registration. It does not attempt to support the historical
Node.js versions targeted by the original package.

## Verification and performance

All **8 original upstream tests** pass unmodified on Node 24 and Bun. [26 focused
VPM tests](test/first.test.cjs) preserve the existing correctness cases and add
throwing removal hooks, rollback error priority, synchronous structural emitters, post-insertion registration failures
and 500 generated comparisons with upstream. [Verification record](../../scripts/ee-first-conformance/verification.json).

```sh
node packages/vee-first/bench/compare.cjs
bun packages/vee-first/bench/compare.cjs
```

The [Node](bench/results/node.json) and [Bun](bench/results/bun.json) runs use
separate processes, four comparison pairs, two same-upstream controls, source
hashes and untimed result checks. Median nanoseconds per operation are upstream / VPM:

| Case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| two events, completion | 157 / 162 | 88 / 88 |
| two events, cancellation | 163 / 161 | 79 / 85 |
| two emitters, six events | 370 / 380 | 230 / 236 |
| deferred callback assignment | 163 / 163 | 103 / 101 |

Bun cancellation measured 6 ns slower (85 vs 79 ns), beyond the control/process
spread. Other changes were unestablished at this precision. No application
latency or throughput gain is claimed.

## Packaging and provenance

Version **1.1.1** matches the upstream API target. No consumer release yet.
`bun pm pack` in this directory creates `vee-first-1.1.1.tgz`; tests, benchmarks
and comparison fixtures are excluded. The runtime has no package dependencies.

The runtime is independently written. [PROVENANCE.json](PROVENANCE.json) pins
the original source and acceptance suite. [LICENSE](LICENSE) retains MIT notices.
