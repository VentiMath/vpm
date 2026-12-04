# Package metadata measurements

Node 24.22.1 and Bun 1.4.4 on macOS (Apple M1 Pro). Four balanced isolated
process pairs and two identical-source control pairs. Nanoseconds per operation;
raw samples, process order, controls and source hashes are retained.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | source fallback | 288 | 438 | higher time in every pair, beyond control spread |
| node24 | scoped install | 526 | 481 | unestablished at this precision |
| node24 | store install | 468 | 501 | unestablished at this precision |
| node24 | file URL | 579 | 682 | higher time in every pair, beyond control spread |
| node24 | fresh JSON read | 17238 | 17394 | unestablished at this precision |
| bun | source fallback | 200 | 323 | higher time in every pair, beyond control spread |
| bun | scoped install | 401 | 267 | lower time in every pair, beyond control spread |
| bun | store install | 332 | 313 | lower time in every pair, beyond control spread |
| bun | file URL | 366 | 408 | higher time in every pair, beyond control spread |
| bun | fresh JSON read | 13881 | 14153 | unestablished at this precision |

Source fallback and file-URL lookup take longer in both runtimes. Normalizing
path segments before locating package boundaries adds work absent upstream;
this protects relative and Windows slash-style correctness. The source-fallback
median adds roughly 0.12–0.15 microseconds. Bun scoped/store lookup improves.
Other path comparisons on Node are unestablished at this precision.

The real caller operation, a fresh JSON read and parse, shows no established
change on either runtime. This is a metadata helper used at CLI startup; these
results do not establish any application or build-speed improvement.

Reproduce with `OUTPUT=packages/vpackage-json-from-dist/bench/results/node24.json
node packages/vpackage-json-from-dist/bench/compare.cjs` on one line; repeat with
Bun. Do not run the two benchmarks concurrently.
