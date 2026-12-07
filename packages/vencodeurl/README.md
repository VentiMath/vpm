# vencodeurl

Independently written whole-URL encoding targeting **encodeurl 3.0.1**. Zero
runtime dependencies; Node 24+ and Bun. The package is not yet released.

```js
import {encodeUrl} from 'vencodeurl';
encodeUrl('/café?next=%2Fhome'); // '/caf%C3%A9?next=%2Fhome'
encodeUrl('%%20');              // '%25%20'
```

CommonJS uses `const {encodeUrl} = require('vencodeurl')`.

## Contract

`encodeUrl(url: string)` encodes controls, spaces, quotes, angle brackets,
backticks, braces and non-ASCII text as uppercase UTF-8 byte escapes. It preserves
URL delimiters, IPv6 brackets, backslashes, carets and vertical bars. Each valid
`%HH` escape is retained byte-for-byte, including case and non-UTF-8 byte values.
Other percent signs become `%25`. Unpaired UTF-16 surrogates become U+FFFD;
valid pairs remain intact. String inputs are idempotent.

The current API requires a primitive string. Arbitrary object methods are not
used as a substitute for that contract. Use `vencodeurl/legacy` when adapting the
older callable API: it applies `String(value)` exactly once, with the string
coercion hint, including Symbols and missing input. Custom coercion errors
propagate. Existing VPM HTTP callers explicitly use this entry.

```js
const encodeUrl = require('vencodeurl/legacy');
encodeUrl({toString: () => '/some path'}); // '/some%20path'
```

This encodes a whole URL; it does not validate its destination, normalize paths,
escape HTML or construct query parameters. Use query-component encoding for
individual query values.

## Implementation and verification

A native search skips unchanged spans. Unsafe spans are encoded in bounded
chunks, with surrogate pairs protected at chunk boundaries and valid percent
escapes treated as tokens. There is no recursive or nested-quantifier run matcher.

The [verification record](../../scripts/encodeurl-conformance/verification.json)
covers 24 local tests (all 65,536 UTF-16 code units, generated strings,
idempotence, coercion behavior and chunk boundaries) and all 33 current
upstream tests with unchanged assertions on Node and Bun. The original suite
includes 10-million-character runs. Express redirects, error pages, static
redirects and real Functions Framework callers are checked by the shared HTTP
integration and exact-archive gates, including ESM/CommonJS and TypeScript.

The historical fixes against encodeurl 2 remain: `%a` is repaired, `%%20`
preserves the second escape, and consecutive unpaired surrogates do not throw.
**Upstream 3.0.1 now fixes those cases too**; they are not exclusive VPM gains.

## Performance

```sh
node packages/vencodeurl/bench/compare.cjs
bun packages/vencodeurl/bench/compare.cjs
```

The isolated-process harness runs four implementation pairs and two same-upstream
controls. It validates output outside timing and records source hashes. Current
results compare the named API with encodeurl 3.0.1; `LEGACY=1` selects the callable
2.0.0 comparison. These are helper-call measurements, not application throughput.

See [Node results](bench/results/node-independent.json),
[Bun results](bench/results/bun-independent.json) and
[historical measurements](bench/HISTORY.md). The clearest gains in this run were Bun plain URLs (75 → 27 ns), already-encoded
URLs (128 → 46 ns), Unicode (555 → 408 ns), and 2 KB plain paths
(9,903 → 2,245 ns). Node's escape-heavy case improved (1,267 → 1,064 ns).
Other differences were not established beyond process/control noise; some
same-upstream controls varied substantially. No universal speedup is claimed.

## Provenance

Independent runtime; the MIT notices in [LICENSE](LICENSE) are retained.
[PROVENANCE.json](PROVENANCE.json) pins the current reference revision and original
upstream tests. Comparison runtimes, tests and benchmarks are excluded from packs.
