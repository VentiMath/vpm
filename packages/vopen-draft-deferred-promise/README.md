# vopen-draft-deferred-promise

Externally completed promises for intercepted requests. MSW and its interceptors expose a deferred response and race an abort signal against the request listener. The controller reads state and rejectionReason.

DeferredPromise extends Promise and exposes bound resolve and reject callbacks plus a read-only state. Direct rejection retains the reason synchronously. Settlement state changes on a microtask. Promise chains return native promises and do not expose a second pair of resolver functions.

```js
const {DeferredPromise} = require("vopen-draft-deferred-promise")
const response = new DeferredPromise()
response.resolve({status: 200})
```

Only the first completion attempt can affect state. Later abort notifications cannot overwrite the reported response. Adopting another promise reports its eventual outcome. Both cases have explicit regression coverage.

See the [@open-draft/deferred-promise 2.2.0 comparison](../../scripts/testing-library-conformance#open-draft-deferred-promise), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
