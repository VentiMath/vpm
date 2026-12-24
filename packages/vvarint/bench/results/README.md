# Varint wire operations

The fixture writes, reads and sizes IDs ranging from one byte to the maximum safe integer using the Sass host’s Buffer API. Individual timings cover codec operations. The Sass integration check measures correctness separately.

| Operation | Node 24 upstream → VPM (ns) | Paired change | Bun 1.4.4 upstream → VPM (ns) | Paired change |
|---|---:|---:|---:|---:|
| write compilation ID to Buffer | 93 → 9 | -90.6% | 8 → 37 | +340.6% |
| read compilation ID from Buffer | 15 → 15 | -3.6% † | 14 → 11 | -21.6% |
| size outgoing compilation ID | 7 → 9 | +35.7% | 7 → 5 | -22.1% † |

Four comparison pairs alternate execution order in fresh processes. Two identical-source pairs measure run-to-run variation. † marks differences unresolved at this precision.

[Node samples](node24.json) · [Bun samples](bun.json)
