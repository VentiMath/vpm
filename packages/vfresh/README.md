# vfresh

Independently implemented HTTP validators targeting **fresh 3.0.0**, with no
runtime package dependencies. Node 24+ and Bun. Not yet released.

```js
import {fresh, preconditionFailed, allowsRange} from 'vfresh';
// req.headers has lowercase names; res provides getHeader(name).
if (preconditionFailed(req.headers, res)) { /* return 412 */ }
else if (fresh(req.headers, res)) { /* return 304 */ }
else if (allowsRange(req.headers, res)) { /* evaluate Range, if present */ }
```

CommonJS uses named properties from `require('vfresh')`. Callers must still check
request method, response status and cache policy and perform range parsing.

## Current API

- `fresh(headers, res)` uses weak ETag comparison for If-None-Match, which takes
  precedence over If-Modified-Since, including an empty string. Without a tag
  condition, Last-Modified must be at or before the request's HTTP date.
- `preconditionFailed(headers, res)` checks If-Match with strong comparison
  before If-Unmodified-Since. A failed tag condition or a newer valid date calls
  for a 412 on an eligible GET/HEAD response.
- `allowsRange(headers, res, options?)` permits an absent If-Range or an exact
  strong ETag match. Date equality is eligible only when the caller explicitly
  supplies `{lastModifiedIsStrong: true}`. Weak tags never permit a range.

`res.getHeader` is called with `res` as its receiver, only when needed. A wildcard
assumes the representation exists and needs no response header. Repeated tag
fields accept string arrays; singleton dates/response tags accept one string
only. Unsupported field values are treated as absent, matching the current API.
Web `Headers` objects and mixed-case dictionary keys are not this API.

HTTP dates accept IMF-fixdate, RFC 850 and asctime syntax, case-insensitive English
tokens, years from 1900, field ranges and leap-second ordering. RFC 850 applies
the moving 50-year cutoff through the full date/time. Like fresh 3, this checks
field ranges, not month-length or weekday consistency, and accepts second 60 in
any minute. ISO dates and permissive `Date.parse` extensions are not accepted by
the current API.

## Preserved correctness and compatibility

All APIs preserve VPM's strict entity-tag character checks: quoted spaces,
controls, DEL and characters above U+00FF make a tag invalid. Valid commas,
backslashes, empty tags and obs-text bytes work. Invalid trailing list members
invalidate the entire condition even when an earlier token matches. Scans are
linear, including long whitespace and malformed inputs.

Six upstream acceptance rows intentionally differ because fresh 3 permits tag
contents VPM rejects: four If-None-Match rows and two If-Range rows. No valid tag
syntax is excluded and no tests are omitted.

The callable **`vfresh/legacy`** entry retains the older request/response-header
object API for Express/send. It preserves permissive Date.parse semantics,
empty If-None-Match fallback, whitespace around wildcard `*`, string-array lists
and case-insensitive `no-cache` directives outside quoted extension values.
The current API leaves cache policy to its caller; it does not inspect
Cache-Control. These paths are explicit so a current upgrade does not silently
change existing HTTP responses.

```js
const fresh = require('vfresh/legacy');
fresh({'if-none-match':'W/"a,b"'}, {etag:'"a,b"'}); // true
```

## Verification

[15 focused tests](test/fresh.test.cjs) cover the original compatibility matrix,
2,000 generated lists, current API cross-checks, invalid syntax, date ordering,
header getter behavior, linear scans and cache/cutoff behavior. All **204 current acceptance cases**
pass on Node and Bun with the six documented stricter expectations. The original
suite also covers real Node header parsing and repeated date fields.

[Verification record](../../scripts/fresh-conformance/verification.json) includes
actual Express/Functions Framework HTTP callers, unchanged legacy validators,
fresh npm/Bun archives, ESM/CommonJS entries and TypeScript consumers.

## Performance

```sh
node packages/vfresh/bench/compare.cjs
bun packages/vfresh/bench/compare.cjs
LEGACY=1 node packages/vfresh/bench/compare.cjs
LEGACY=1 bun packages/vfresh/bench/compare.cjs
```

Current and legacy APIs are compared separately against their matching upstream
versions using isolated processes, four pairs, two same-upstream controls,
source hashes and untimed output validation. See [current Node](bench/results/node-current.json),
[current Bun](bench/results/bun-current.json), [legacy Node](bench/results/node-legacy.json),
[legacy Bun](bench/results/bun-legacy.json) and [historical figures](bench/HISTORY.md).
The date parser caches at most two four-digit date strings/results. Repeated
pairs and rotating uncached pairs are measured separately. RFC 850 dates never
enter the cache because their year interpretation changes with the clock.
Final median times in nanoseconds per call are **upstream / VPM**:

| API and case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| Current single tag | 10 / 20 | 12 / 13 |
| Current 32 tags, last matches | 681 / 1,646 | 470 / 1,306 |
| Current repeated date pair | 87 / 12 | 47 / 13 |
| Current rotating uncached date pairs | 91 / 473 | 63 / 461 |
| Legacy single tag | 23 / 27 | 14 / 14 |
| Legacy 32 tags, last matches | 1,538 / 1,796 | 744 / 1,285 |
| Legacy no-cache | 25 / 32 | 23 / 27 |
| Legacy modified-since | 372 / 368 | 307 / 301 |

Long lists retain character-validation overhead. The current uncached date parser
also remains slower than upstream's specialized scanner; repeated-date gains do
not erase that cost. Legacy date timings and Bun single-tag differences were not
established beyond process/control variation. These are helper-call measurements;
no application throughput gain is claimed.

## Provenance

Independent runtime. [PROVENANCE.json](PROVENANCE.json) pins the original
comparison source and acceptance suite. [LICENSE](LICENSE) retains MIT notices.
Fixtures, tests and benchmarks are excluded from the package archive.
