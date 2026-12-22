# vopen-draft-until

Async request results for the mock service worker. MSW uses until for request lookup and deferred browser requests. Its interceptors also use it to settle request listeners.

Pass a zero-argument function to until. The returned promise resolves to a data and error pair. Rejection reasons, including non-Error values, are preserved. A successful null value and a rejected null retain the same ambiguous shape as upstream.

```js
const { until } = require("vopen-draft-until")
const ready = until(() => Promise.resolve("worker ready"))
```

A single await handles synchronous throws and promise rejections. Unlike the 2.1.0 control, direct values and thenables without a catch method are accepted. Existing callers supply promises.

See the [@open-draft/until 2.1.0 comparison](../../scripts/testing-library-conformance#open-draft-until), [isolated Node and Bun measurements](bench/results) and [provenance](PROVENANCE.json).
