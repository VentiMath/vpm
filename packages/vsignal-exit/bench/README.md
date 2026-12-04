# Exit-hook measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source control pairs. Nanoseconds per operation; source hashes
and raw samples retained. The first case retains a baseline callback so repeated
subscriptions do not reinstall process listeners.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | subscribe/remove while loaded | 109 | 67 | lower time in every pair, beyond control spread |
| node24 | load/unload signals | 37970 | 38301 | unestablished at this precision |
| bun | subscribe/remove while loaded | 47 | 43 | unestablished at this precision |
| bun | load/unload signals | 7521 | 8805 | unestablished at this precision |

Loaded registration/removal improves on Node. Other comparisons are
unestablished at this precision. Bun full load/unload has a higher median
(about 1.3 microseconds) with a process-order outlier, so it is not a measured
speedup. Its native exit bridge fixes cleanup omitted by upstream. These are
hook operations, not shutdown or build-time claims.

Reproduce with `OUTPUT=packages/vsignal-exit/bench/results/node24.json node
packages/vsignal-exit/bench/compare.cjs` on one line; repeat with Bun.
