# vrxjs

An independent implementation of the observable operations used by Sass Embedded. The target is RxJS 7.8.2. There are no runtime dependencies.

```js
import { Subject, filter, map } from "vrxjs";
import { takeUntil } from "vrxjs/operators";

const packets = new Subject();
const exit = new Subject();
const subscription = packets.pipe(
  filter(([id]) => id === 3),
  map(([, payload]) => payload),
  takeUntil(exit),
).subscribe(payload => console.log(payload));

packets.next([3, "compiled"]);
exit.next();
```

`Observable`, `Subject` and `Subscription` support synchronous delivery, completion, errors and cancellation. `map`, `filter`, `mergeMap` and `takeUntil` are available on both entries. `mergeMap` accepts synchronous collections, promises and local observables. It waits for active results after the source completes. The compiler’s array results can deliver zero or many packets per read without allocating a subscription per buffer. `takeUntil` listens for the first value or error, including a compiler exit promise.

The verified boundary is the compiler host. Scope any substitution to that host and its `rxjs/operators` import. Amplify packages also depend on RxJS. Their operators, scheduler requirements and cross-library observable interoperation are unverified. This package omits schedulers, replay subjects, async iterables and the full RxJS operator catalog.

[Caller checks](../../scripts/sass-helpers-conformance#streams) · [Measurements](bench/results) · [Provenance](PROVENANCE.json)
