# vsync-message-port

A pair of transferable endpoints for the synchronous Sass Embedded compiler.
Targets sync-message-port 1.2.0 with Node 24 and Bun. No package dependencies.

```js
const { SyncMessagePort } = require("vsync-message-port")
const { port1, port2 } = SyncMessagePort.createChannel()
const writer = new SyncMessagePort(port1)
const reader = new SyncMessagePort(port2)
writer.postMessage({ id: 7 })
console.log(reader.receiveMessage({ timeout: 1000 }))
writer.close()
reader.close()
```

For a worker, transfer the unwrapped endpoint in its transfer list and
construct the second wrapper inside that worker. Both ends must use VPM.
The channel setup protocol is private. Arbitrary ports and mixed upstream
and VPM pairs are unsupported.

Payloads use the native message queue and structured cloning. A shared
signal in each direction wakes a blocked reader after a successful send or
an explicit close. The reader drains pending messages before reporting
closure. `receiveMessageIfAvailable()` returns an envelope or `undefined`.
`receiveMessage()` returns the payload. Use `timeoutValue` and `closedValue`
for sentinels. Otherwise a timeout throws `TimeoutException` and closure
throws an error. Asynchronous consumers can listen for `message`,
`messageerror` and `close`.

A blocking receive stops this thread's event loop. Use a timeout when a
peer can fail before it sends a reply or closes its endpoint. Worker crashes
cannot reliably notify a blocked thread through ordinary JavaScript events.

[Caller checks](../../scripts/sass-helpers-conformance) · [Measurements](bench/results)
