# vstatuses

Independent HTTP status data and predicates for Node 24+ and Bun, targeting
`statuses` 3.0.0. Zero runtime dependencies. An explicit compatibility entry
serves existing callers of the statuses 2 API.

## Current API

```js
import {message, codes, isEmpty, isRedirect, isRetry} from 'vstatuses';
message[413];       // 'Content Too Large'
isEmpty(204);       // true
isRedirect(305);    // false
isRetry(503);       // true
```

CommonJS supports `const {message, isEmpty} = require('vstatuses')`.
The root has the five named exports of statuses 3; it is not callable.
`message` maps known codes to reason phrases, with `undefined` for missing codes.
`codes` is the sorted code list. Predicates require numbers and return booleans;
there is no string coercion. Tables, lists and exported references are frozen.
The message dictionary has no prototype. Upstream 3 permits table/list mutation;
VPM intentionally retains its integrity guarantees.

The current data includes 104 Upload Resumption Supported, and uses
Content Too Large (413) and Unprocessable Content (422).

## Existing HTTP callers

```js
const status = require('vstatuses/legacy');
status(404);           // 'Not Found'
status('not found');   // 404
status('404');         // 'Not Found'
status.message[413];   // 'Payload Too Large'
status.redirect[305];  // true
```

This entry preserves the statuses 2.0.2 callable API, reason phrases, code set,
reverse lookup and `empty`, `redirect`, `retry` flag tables. Numeric strings must
be exactly three ASCII digits; malformed prefixes and padded values are rejected.
Unknown numbers/phrases throw Error; other types throw TypeError without coercion.
Every table and reference remains frozen and prototype-free. Both entries use
the same independently written code/data layer, with explicit legacy differences.

VPM's Express, send, finalhandler and http-errors callers select `/legacy`.
This prevents a new status-data version from silently renaming their
`PayloadTooLarge`/`UnprocessableEntity` constructors or changing response bodies.
New consumers should use the current named API.

## Verification and performance

Nine focused tests cover every legacy phrase/flag, strict numeric strings,
mutation/prototype safety, 2,000 generated lookups and the current data/predicates.
The original statuses 3 suite passes 35 cases with two explicit immutability
adaptations. The statuses 2 suite passes all 23 cases unchanged. Both run on
Node 24.22.1 and Bun 1.4.4. [Conformance](../../scripts/statuses-conformance/README.md)
records the pinned source archives and assertions.

[Isolated benchmarks](bench/README.md) record both the current predicates and
legacy lookups, with separate workers, alternating orders and controls.
They do not establish an application speedup. Earlier measurements are retained
[as history](bench/HISTORY.md).

## Installation and provenance

Pack `packages/vstatuses` with `bun pm pack`, then install the resulting
`vstatuses-3.0.0.tgz`. It is not yet a consumer release.

Runtime code is independently written. Reason-phrase protocol data is attributed
to [statuses 3.0.0](https://github.com/jshttp/statuses/tree/46db24af66051764255f2f698182e5a407d71916),
with explicit 2.0.2 compatibility differences. Original executable code is only
used in test controls. [PROVENANCE.json](PROVENANCE.json) and [LICENSE](LICENSE)
retain the source record and MIT notices.
