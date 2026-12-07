# von-finished

Observe when an HTTP request or response finishes, closes, or encounters a socket
error. Callbacks retain the async context in which they were registered.

`von-finished` independently implements `on-finished` **2.4.2** for Node.js 24+
and Bun. Its only runtime package dependency is VPM's [`vee-first`](../vee-first).

## Use

```js
const http = require('node:http');
const onFinished = require('von-finished');

http.createServer((request, response) => {
  onFinished(response, (error, message) => {
    // Release resources associated with this response.
  });
  response.end('Hello');
}).listen(3000);
```

ES modules can use `import onFinished from 'von-finished'`.

## API

### `onFinished(message, listener)`

Registers `listener(error, message)` and returns the original message. Both HTTP
requests and responses are supported. A pending message is observed through its
`end`/`finish` events and its socket's `error`/`close` events. Sockets assigned later
through the `socket` event are supported.

If the message is already finished, the callback is scheduled with `setImmediate`.
Otherwise, callbacks run during completion dispatch, after this package's listeners
have been removed. Multiple callbacks on one message share a set of event listeners
and run in registration order, each in its own registration-time async context.

Normal completion and socket closure pass `null` as the error. Socket error payloads
are passed through unchanged. Callback exceptions propagate; as in `on-finished`,
a thrown callback stops dispatch to later queued callbacks. Event listeners and
async resources are cleaned up before the exception leaves the completion handler.

Completion follows the HTTP message lifecycle; it is not an acknowledgment that
the remote client has received or processed the response.

### `onFinished.isFinished(message)`

Returns `true` for a finished message, `false` for a pending one, and `undefined`
for an unrecognized message shape. It preserves the `on-finished` state checks:

- Responses: `writableEnded` when boolean, otherwise `finished`, or an assigned
  socket that is no longer writable. A boolean `writableEnded` avoids even reading
  the deprecated property, matching upstream 2.4.2.
- Requests: an upgrade, no readable socket, or a complete message whose readable
  side has ended.

Unknown message shapes passed to `onFinished()` take the deferred callback path.
Upgrade and CONNECT requests retain the upstream completion conventions. This
utility observes HTTP messages, not the lifetime of an upgraded connection or tunnel.

## Improvements and compatibility

- Uses `vee-first` for event selection and listener cleanup.
- Provides TypeScript declarations, including the original message's return and
  callback types, without requiring a Node.js types package for consumers.
- Keeps one completion coordinator per message in a `WeakMap`; a linked callback
  queue avoids copying arrays and does not add `__onFinished` to messages.
- Uses one manually destroyed `AsyncResource` per registration. Every resource is
  released on dispatch or registration failure, including later callbacks skipped
  because an earlier callback throws.
- Removes Node.js 0.8 socket-assignment patches and old runtime fallbacks.
- Cleans up a pending socket listener when a message finishes before getting a socket.
- Queues the first callback before event registration, so synchronous registration
  hooks cannot lose it. Failed registration rolls back the subscriptions.

The public callback API, returned message, deferred completion, and tri-state
`isFinished()` behavior are retained. Invalid callbacks receive an immediate
`TypeError`. Private `__onFinished` state is intentionally unsupported.

## Verification and performance

All **45 original on-finished 2.4.2 tests** pass unchanged on Node and Bun,
including actual request/response, pipelining, abort, upgrade and CONNECT flows.
[29 local tests](test/finished.test.cjs) cover registration hooks, late sockets,
per-callback context, cleanup, errors and the writableEnded preference.
Resource-disposal checks observe emitDestroy calls on both runtimes and actual
async_hooks init/destroy events on Node; Bun does not deliver those low-level
hook notifications. [Verification record](../../scripts/on-finished-conformance/verification.json).

```sh
node packages/von-finished/bench/compare.cjs
bun packages/von-finished/bench/compare.cjs
```

[Node](bench/results/node.json) and [Bun](bench/results/bun.json) measurements use
isolated processes, four pairs, two same-upstream controls, source hashes and
untimed result checks. Median nanoseconds per operation are upstream / VPM:

| Case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| pending response, one callback | 471 / 445 | 259 / 262 |
| pending response, eight callbacks | 1,000 / 710 | 448 / 400 |
| registration-time async context | 655 / 654 | 286 / 285 |
| already finished, deferred callback | 14,091 / 14,815 | 525 / 526 |

Only Node's eight-callback case established lower time beyond the control/process
spread (about 29%). Other differences, including Bun's noisier controls, are
unestablished. No application throughput or memory reduction is claimed.

## Packaging and provenance

Version **2.4.2** matches the upstream target. No consumer release yet. Packing
requires a pinned archive for `vee-first` 1.1.1 as well; the HTTP archive gate
creates and verifies that complete dependency closure with npm and Bun.

The runtime is independently written. [PROVENANCE.json](PROVENANCE.json) pins
the original comparison source and suite. Fixtures retain upstream code only for
tests/benchmarks and are excluded from archives. [LICENSE](LICENSE) retains MIT
notices. The fixture's sole import change points ee-first at its pinned test copy.
