# Width lookup measurements

Compared with get-east-asian-width 1.7.0 using identical Unicode 18 data.
Four balanced isolated-process pairs and two identical-source controls run
separately on Node 24 and Bun 1.4.4. Raw samples, source hashes, order effects
and control noise are retained in `results/`. Validation and warmup are outside
sampling; each worker times only one implementation.

Each invocation performs **64 lookups** while rotating the starting code point.
The times below are nanoseconds per batch, not per code point. The explicit
ambiguous-as-wide case uses the same options and work on both implementations.
Category queries retain the returned category length so results remain observed.
These measure lookup costs, not whole CLI output or application speed.

| Runtime / 64-lookup case | Upstream ns | VPM ns | Paired change | Evidence |
| --- | ---: | ---: | ---: | --- |
| Node 24: ASCII width | 276 | 139 | -49.7% | Lower beyond controls |
| Node 24: CJK width | 591 | 273 | -53.8% | Lower beyond controls |
| Node 24: mixed width | 1486 | 304 | -80.0% | Lower beyond controls |
| Node 24: ambiguous wide | 2571 | 323 | -87.6% | Lower beyond controls |
| Node 24: mixed categories | 3519 | 243 | -93.1% | Lower beyond controls |
| Bun 1.4.4: ASCII width | 131 | 99 | -23.9% | Lower beyond controls |
| Bun 1.4.4: CJK width | 365 | 168 | -53.8% | Lower beyond controls |
| Bun 1.4.4: mixed width | 1500 | 187 | -87.4% | Lower beyond controls |
| Bun 1.4.4: ambiguous wide | 2584 | 199 | -92.3% | Lower beyond controls |
| Bun 1.4.4: mixed categories | 3815 | 217 | -94.3% | Lower beyond controls |

The lookup uses a single page/category read rather than separate category-range
searches. A safe-integer ASCII fast path avoids that read entirely. Exhaustive
checks guard the page compression, Unicode bounds and ambiguous-width behavior.
The generated data is 13,066 bytes; the directory occupies 8,704 bytes and the
mixed blocks 12,032 characters, plus ordinary module/object overhead. Startup,
peak memory and terminal rendering throughput are not measured here.
