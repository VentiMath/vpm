# vfirebase-component

Firebase client service registration, named instances and lifecycle callbacks.
This independent implementation has no runtime dependencies. It targets
`@firebase/component` 0.7.6 and the 0.7.1 contracts used by Firebase 12.10.0.

```js
import { Component, ComponentContainer } from "vfirebase-component";

const app = new ComponentContainer("reader");
const provider = app.getProvider("notes");
const pending = provider.get();
app.addComponent(new Component("notes", () => new Map(), "PRIVATE"));
const notes = await pending;
```

Use `LAZY` for creation on demand, `EAGER` to request the default service
at registration, and `EXPLICIT` to supply options via `initialize`. Multiple
instances keep separate options and caches. `clearInstance` allows recreation.
`delete` awaits both legacy and modular cleanup hooks. In TypeScript, extend
`NameServiceMapping` to associate service names with their result types.

## Differences

In the two controls, a throwing factory can leave an asynchronous caller
waiting indefinitely. Here a failure rejects waiting requests and releases
the slot for retry. A circular synchronous lookup raises an error. Optional
synchronous reads still return `null` when a service is unavailable.

Before registration, a provider preserves requests under each supplied name.
If the component is a singleton, those requests and subscriptions join the
default instance. The same normalization applies to option reads, initialization
checks and clearing, even when given a non-default name.

[Checks](../../scripts/firebase-client-conformance) include 48 paired lifecycle
traces, typed consumers and browser integration. [Measurements](bench/results/README.md)
cover registration, cached reads, recreation and deferred requests.
