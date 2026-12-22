# vstrict-event-emitter

Typed event delivery for mock request lifecycles. MSW setup forwards request events to a public emitter. The browser interceptors register listeners, use once, inspect counts and remove handlers during cleanup.

Emitter implements ordered registration, prepending, once, emit, off, removeAllListeners, listener snapshots and counts. The generic event map carries argument tuples. Listener warning formatting and private methods are outside the comparison.

```js
const { Emitter } = require("vstrict-event-emitter")
const events = new Emitter()
events.once("request:end", id => console.log(id))
events.emit("request:end", "demo")
```

A listener list changes only on subscription edits. Dispatch keeps its original snapshot. Clearing an empty-string event leaves other events alone, and off accepts the original callback for a pending once subscription. Both differ from 0.5.1.

See the [strict-event-emitter 0.5.1 comparison](../../scripts/testing-library-conformance#strict-event-emitter), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
