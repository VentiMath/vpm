# vneo-async

Parallel callback iteration for the jscodeshift 17.3.0 file worker. The reference is `neo-async` 2.6.2. VentiMath's tooling needs only `each`, also exported as `forEach`.

~~~js
import { each } from "vneo-async";
import { readFile } from "node:fs";

each(["a.ts", "b.ts"], (file, next) => {
  readFile(file, error => next(error));
}, error => {
  if (error) throw error;
  console.log("Batch complete");
});
~~~

All items are dispatched in input order. A visitor with three declared parameters receives the key or index before its callback. Arrays include holes, objects supply own enumerable string keys and iterable values receive zero-based indices.

An empty batch finishes synchronously. Otherwise the final callback runs once after all items report success, on the first truthy error or on `next(null, false)`. Early completion leaves other callbacks free to finish. Calling one item's callback twice throws. Synchronous exceptions propagate to the caller. Returned promises are ignored.

This package has no runtime dependencies. Other neo-async helpers, concurrency limits, scheduler switches and individual method subpaths are outside this worker's usage.

[Batch checks](../../scripts/pirates-conformance#neo-async) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
