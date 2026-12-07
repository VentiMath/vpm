# vescape-html

Independently written HTML text escaping targeting **escape-html 1.0.3**.
Zero runtime dependencies, TypeScript declarations, CommonJS and ES module default
imports. Node 24+ and Bun. The package is not yet released.

```js
import escapeHtml from 'vescape-html';
escapeHtml('a & b < c'); // 'a &amp; b &lt; c'
escapeHtml("it's");     // 'it&#39;s'
```

CommonJS uses `const escapeHtml = require('vescape-html')`.

## Contract

`escapeHtml(value)` applies `'' + value` once, then replaces five characters:

| Character | Entity |
| --- | --- |
| `&` | `&amp;` |
| `<` | `&lt;` |
| `>` | `&gt;` |
| `"` | `&quot;` |
| `'` | `&#39;` |

Every other UTF-16 code unit is preserved, including unmatched surrogates,
whitespace and controls. Existing entities are escaped again; the function is
not idempotent. Missing input yields `'undefined'`. The default coercion hint,
`valueOf`/`toString` ordering, Symbol rejection and custom conversion errors match
upstream. Arbitrary conversion finishes before the search cursor is used, so
nested calls from conversion cannot corrupt an outer call.

Use for HTML text and ordinary quoted attribute values. Script, style, event
handler, unquoted attribute and URL contexts require their own handling. This
function is not an HTML sanitizer or destination validator.

## Implementation and validation

The private entity table emits consecutive escapes directly, carrying each
lookup into the next iteration. A native search skips literal spans; no match arrays are allocated. This independently written
runtime preserves the exact upstream output. No upstream escaping defect was
identified or claimed.

[19 focused tests](test/escape.test.cjs) cover every UTF-16 code unit, exhaustive
short combinations, 2,000 generated strings, literal-span boundaries, coercion,
nested calls and million-character mixed inputs. The original upstream runtime
is compared with both VPM and an independent character mapper. The original
1.0.3 source release contains no upstream test suite; the verified differential
control and source hash are recorded in [PROVENANCE.json](PROVENANCE.json).

The [verification record](../../scripts/escape-html-conformance/verification.json)
also covers real HTTP redirect/error/static callers on Node and Bun, and fresh
npm/Bun installs of the complete Express closure with TypeScript consumers.
Comparison fixtures, tests and benchmarks are excluded from package archives.

## Performance

```sh
node packages/vescape-html/bench/compare.cjs
bun packages/vescape-html/bench/compare.cjs
```

The isolated-process harness records four implementation pairs, two
same-upstream controls, source hashes, output validation outside timing and
order sensitivity. See [Node results](bench/results/node-independent.json),
[Bun results](bench/results/bun-independent.json) and the
[historical shared-process measurements](bench/HISTORY.md).

These measure escaping calls, not application throughput. Current median times
are **upstream / VPM**, in nanoseconds per call:

| Case | Node 24 | Bun 1.4.4 |
| --- | ---: | ---: |
| Short plain text | 19 / 17 | 13 / 17 |
| Short redirect text | 70 / 57 | 51 / 47 |
| Short markup | 213 / 235 | 161 / 203 |
| 2 KB, early escape | 4,847 / 155 | 2,647 / 150 |
| 2 KB, sparse escapes | 5,176 / 553 | 2,942 / 497 |
| 1 KB, dense escapes | 7,121 / 7,512 | 5,705 / 5,499 |
| Unicode with escapes | 2,806 / 3,444 | 1,927 / 2,901 |

Sparse-text gains are established across process pairs. Remaining regressions
include short Node markup (about 22 ns), Bun plain text (about 4 ns), and Unicode
with repeated escapes (about 23% on Node and 50% on Bun). Other small differences
are not established beyond control/process variation. The run emitter retains
more work per short Unicode gap than upstream's simple scan. An attempted local
short-gap scan made the balance worse and was removed. This is independent runtime
ownership with preserved output, not a universal performance improvement.

## Provenance

Independent runtime. [LICENSE](LICENSE) retains the MIT notices for the original
reference; [PROVENANCE.json](PROVENANCE.json) records its pinned source revision.
