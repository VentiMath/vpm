# Process preparation measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source controls; raw samples and source hashes are retained.
Values are nanoseconds per operation.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | POSIX dispatch only | 275 | 161 | lower time in every pair, beyond control spread |
| node24 | Windows executable quoting | 1410 | 997 | lower time in every pair, beyond control spread |
| node24 | Windows batch quoting | 892 | 416 | lower time in every pair, beyond control spread |
| node24 | real process spawnSync | 33703313 | 32123635 | unestablished at this precision |
| bun | POSIX dispatch only | 101 | 69 | lower time in every pair, beyond control spread |
| bun | Windows executable quoting | 1819 | 1077 | lower time in every pair, beyond control spread |
| bun | Windows batch quoting | 1415 | 345 | lower time in every pair, beyond control spread |
| bun | real process spawnSync | 11921552 | 12160990 | unestablished at this precision |

Dispatch uses a stub native spawn to isolate wrapper cost. Quoting measures
string preparation on macOS, not cmd execution. These cases take less time
beyond measured control spread on both runtimes. Real process startup does
not show an established change on either runtime. This is not a build-speed claim.

Reproduce with `OUTPUT=packages/vcross-spawn/bench/results/node24.json node
packages/vcross-spawn/bench/compare.cjs` on one line, and repeat with Bun.
