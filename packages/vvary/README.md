# vvary

Independent Vary header handling targeting vary 2.0.0. Zero runtime dependencies, Node 24 and Bun 1.4.4, named CommonJS/ESM exports and bundled types. Built and verified; no consumer release or app adoption is claimed.

```js
const { vary, append, parse, format } = require('vvary');
append('Accept', 'Origin,\tCookie'); // 'Accept, Origin, Cookie'
parse('Accept, ,\tOrigin');         // ['Accept', 'Origin']
format(['Origin', 'origin']);       // 'Origin, origin'
vary(response, 'Accept-Encoding');
```

`append(header, fields)` accepts a string header and a string list or readonly array of new names. It validates new names, merges case-insensitively, preserves existing casing/formatting and collapses wildcards to `*`. Empty new strings/lists are allowed. `vary(response, fields)` applies the same operation through `getHeader`/`setHeader`, preserving method receivers and avoiding redundant writes. Numeric zero headers become `'0'`, following the 2.0 contract.

`parse` returns nonempty comma members trimmed using HTTP SP/HTAB only. It deliberately does **not** validate names: malformed existing members stay visible. `format` validates a dense array of HTTP tokens, preserving case, order, duplicates and wildcard positions.

## Existing Express and CORS callers

```js
const vary = require('vvary/legacy');
vary(response, 'Origin');
vary.append('Accept', ['Origin']);
```

This callable entry preserves VPM's established legacy behavior for `vexpress` and `vcors`: empty string fields throw, and falsey stored header values are treated as absent. Both entries use the same independent merge implementation. The current entry provides the four named 2.0 functions.

## Correctness and provenance

New fields must be ASCII HTTP tokens. Wildcards and duplicate shortcuts do not bypass validation. Another component's malformed existing header remains intact, except characters Node cannot send (CR/LF, forbidden controls or non-Latin-1 characters) are rejected before response mutation. This is intentionally stricter than upstream append. Array elements and length are captured once; getters cannot substitute a different value after validation. Format also snapshots its input. Large lists switch to set membership, with prototype-shaped names handled as ordinary strings.

All runtime code is independently written. Comparison implementations and full upstream source archives are test-only and excluded from the package. [Provenance and hashes](PROVENANCE.json) retain source attribution and pinned control versions.

Verification covers all 78 unchanged current upstream tests on Node/Bun, 22 local tests with 3,000 generated current comparisons and 2,000 legacy cases, actual Express/CORS/Functions callers, packed installs, native ESM/CJS identity and TypeScript consumers (including Node's real ServerResponse).

```sh
node --test packages/vvary/test/*.test.cjs
bun test packages/vvary/test
npm --prefix scripts/vary-conformance ci --ignore-scripts
node scripts/vary-conformance/run.cjs --upstream
node scripts/vary-conformance/run.cjs
bun scripts/vary-conformance/run.cjs
```

[Isolated benchmark results](bench/README.md) show large-list improvements and remaining short-operation overhead. They supersede earlier mixed-process figures and do not establish an application-wide speedup.
