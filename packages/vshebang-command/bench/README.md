# Shebang extraction measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source control pairs; raw samples and source hashes retained.
Numbers are nanoseconds per extraction.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | env node | 285 | 99 | lower time in every pair, beyond control spread |
| node24 | direct flag | 298 | 107 | lower time in every pair, beyond control spread |
| node24 | ordinary text | 16 | 16 | unestablished at this precision |
| node24 | deep path | 29716 | 3676 | lower time in every pair, beyond control spread |
| bun | env node | 193 | 83 | lower time in every pair, beyond control spread |
| bun | direct flag | 201 | 98 | lower time in every pair, beyond control spread |
| bun | ordinary text | 4 | 3 | unestablished at this precision |
| bun | deep path | 21940 | 3647 | lower time in every pair, beyond control spread |

The env/direct shebang and deep-path cases improve beyond measured control
spread on both runtimes. Ordinary text is unestablished at this precision.
These are helper calls, not whole-build or process-launch improvements.

Reproduce with `OUTPUT=packages/vshebang-command/bench/results/node24.json node
packages/vshebang-command/bench/compare.cjs` on one line; repeat with Bun.
