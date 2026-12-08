# vrange-parser

Independent HTTP range parsing, formatting and combining for Node 24 and Bun 1.4.4. Targets `range-parser` 2.0.0; no runtime dependencies. Built and verified, not yet released for app installation.

```js
const { parse, format, combineRanges } = require('vrange-parser');
const result = parse(1000, 'bytes=0-99,900-');
// { code: 0, type: 'bytes', ranges: [{ start: 0, end: 99 }, { start: 900, end: 999 }] }
format(result); // 'bytes=0-99,900-999'
combineRanges(result.ranges); // copies with earliest contributing input index
```

ES modules use the same named exports. `parse(size, header)` requires a nonnegative safe-integer representation size and a string. It lowercases the unit and retains satisfiable members in input order. `code` is a bit mask: 1 means malformed members, 2 means unsatisfiable members, and 3 means both. SP/HTAB and empty comma members are permitted around actual ranges. A nonzero suffix on an empty representation returns an empty successful result, matching the 2.0 contract.

`format({ type, ranges })` requires a valid HTTP token unit and a nonempty array of safe, nonnegative, ordered bounds. `combineRanges(ranges)` merges overlapping/adjacent ranges, returns new objects with `index`, and orders groups by their earliest contributing index. Both snapshot getters once and leave input arrays untouched. Combining also validates bounds and rejects sparse arrays; upstream assumes valid inputs there.

## Existing HTTP callers

```js
const rangeParser = require('vrange-parser/legacy');
const ranges = rangeParser(1000, 'bytes=0-99,100-199', { combine: true });
// [{ start: 0, end: 199 }, type: 'bytes']
```

The explicit legacy entry serves `vsend` and `vexpress`. It returns -2 for malformed syntax, -1 when no range is satisfiable, and an array with `.type` otherwise. Reversed bounds remain unsatisfiable here; current `parse` marks them malformed. Invalid members reject the whole legacy header, preserving VPM's existing strict behavior. These adaptations change no HTTP caller to the 2.0 result shape.

## Correctness and provenance

Decimal scanning saturates beyond safe integer precision while checking every remaining character. Arbitrarily long endpoints cannot create `Infinity` arithmetic or accept trailing junk. Oversized suffixes select the entire nonempty representation. Invalid range-unit tokens are rejected, unlike upstream's permissive parser. Formatting and combining cannot emit unsafe positions. All runtime code is independently written; upstream implementations and source archives are test-only fixtures, excluded from packages. Attribution remains in LICENSE and [PROVENANCE.json](PROVENANCE.json).

Verification includes all 117 unchanged current upstream tests on Node and Bun, 14 local tests with 5,000 current differential headers and 2,000 byte-set model cases, current/legacy TypeScript consumers, installed ESM/CJS entries, and real Express/send/Functions callers. The shared HTTP archive gate installs the complete closure with fresh and frozen npm/Bun installs.

```sh
node --test packages/vrange-parser/test/*.test.cjs
bun test packages/vrange-parser/test
npm --prefix scripts/range-parser-conformance ci --ignore-scripts
node scripts/range-parser-conformance/run.cjs --upstream
node scripts/range-parser-conformance/run.cjs
bun scripts/range-parser-conformance/run.cjs
```

## Measurements

[Isolated-process results](bench/README.md) supersede the old mixed-process figures. These measure the current 2.0 API, not end-to-end HTTP throughput. Raw samples retain control spread and source hashes.
