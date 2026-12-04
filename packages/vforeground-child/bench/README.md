# Foreground lifecycle measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source control pairs. Nanoseconds per operation; raw samples
and source hashes retained. Complete lifecycle includes a real parent, child,
watchdog and cleanup returning false.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | normalize invocation | 20 | 16 | lower time in every pair, beyond control spread |
| node24 | signal proxy install/remove | 90518 | 82077 | unestablished at this precision |
| node24 | complete foreground lifecycle | 71304084 | 74877969 | unestablished at this precision |
| bun | normalize invocation | 23 | 22 | unestablished at this precision |
| bun | signal proxy install/remove | 17873 | 17739 | unestablished at this precision |
| bun | complete foreground lifecycle | 22166416 | 22016250 | unestablished at this precision |

Node argument normalization improves; other comparisons are unestablished at
this precision. The complete Node lifecycle has a higher median, with mixed
process-pair directions; Bun is approximately equal. No build-speed improvement
is claimed. IPC preservation, shutdown cleanup and watchdog behavior remain
tested independently of these measurements.

Reproduce with `OUTPUT=packages/vforeground-child/bench/results/node24.json node
packages/vforeground-child/bench/compare.cjs` on one line; repeat with Bun.
