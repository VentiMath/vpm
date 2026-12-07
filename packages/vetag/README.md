# vetag

Independently implemented HTTP entity tags targeting **etag 2.0.0**. No runtime
package dependencies. Requires Node 24+ or Bun. Not yet released.

```js
import {etag} from 'vetag';
etag('hello');
etag(new DataView(new Uint8Array([1, 2, 3]).buffer));
etag({size: 123n, mtime: new Date(1000)});
```

CommonJS uses `const {etag} = require('vetag')`.

## Current and compatibility formats

The current `etag(entity, options?)` API generates SHA-256/base64url body tags
with a base32 byte count separated by `~`, matching etag 2. Strings use UTF-8;
all ArrayBuffer views hash only their visible bytes. Raw ArrayBuffers are not
accepted. File metadata uses base32 size and millisecond time and defaults to a
weak tag. Body tags default to strong. Only boolean `options.weak` overrides that.

`vetag/legacy` is an explicit callable entry preserving etag 1.8.1's SHA-1/base64
and hexadecimal size/time format, including its empty tag. It accepts strings,
Uint8Arrays (including Buffers and cross-realm views), and file metadata. Existing
Express/send callers use this entry, so their validators do not silently change.

```js
const etag = require('vetag/legacy');
etag('hello'); // existing HTTP tag format
```

Both entries require non-negative safe integer or bigint sizes and a genuine,
valid Date. Minimal `{size, mtime}` objects and real/bigint Stats work. Invalid
sizes or times throw instead of generating misleading validators. Dates from
other realms work; spoofed `getTime()` objects do not. Input and option getters
are read once. Size/option getter errors propagate; unreadable modification times
reject with TypeError. Strings are not implicitly coerced.

The public declarations require no Node types. SHA-1 is retained only for
compatible legacy HTTP validators; neither format is an authentication scheme.

## Verification

[10 local tests](test/etag.test.cjs) cover generated text/bytes, sliced and
cross-realm views, typed-array/DataView byte windows, real/bigint stats, strict
validation and getter behavior. All **32 current upstream tests** pass on Node
and Bun with one explicit assertion adjustment: VPM rejects an invalid Date
where upstream emits `NaN` in its tag. No tests are omitted.

The [verification record](../../scripts/etag-conformance/verification.json) also
covers actual HTTP callers, ESM/CommonJS entries, TypeScript consumers and fresh
npm/Bun archives. Upstream fixtures are excluded from packs.

## Performance

```sh
node packages/vetag/bench/compare.cjs
bun packages/vetag/bench/compare.cjs
```

Current measurements use independent processes, four pairs and two same-upstream
controls; output checks are outside timing. `LEGACY=1` compares the old wire
format separately. See [Node](bench/results/node-current.json),
[Bun](bench/results/bun-current.json) and [historical results](bench/HISTORY.md).
Metadata tags measured 97 → 62 ns on Node and 70 → 57 ns on Bun. Most
nonempty body hashing differences were within control variation. Empty-string
tags measured 4 → 12 ns on Node and 9 → 8 ns on Bun. The current format is
compared with current upstream; legacy SHA-1 is never timed against SHA-256 as
if they were identical work. These are tag-generation timings, not HTTP throughput.

## Provenance

Independent executable implementation; [PROVENANCE.json](PROVENANCE.json) pins
the original comparison sources and acceptance suite. MIT notices are retained
in [LICENSE](LICENSE).
