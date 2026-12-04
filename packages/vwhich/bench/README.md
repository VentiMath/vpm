# PATH lookup measurements

Node 24.22.1 and Bun 1.4.4 on macOS. Four balanced isolated process pairs
and two identical-source control pairs; raw samples and source hashes retained.
Numbers are nanoseconds per lookup on warm filesystem metadata.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| bun | first PATH hit | 4815 | 3638 | lower time in every pair, beyond control spread |
| bun | second PATH hit | 8574 | 7193 | unestablished at this precision |
| bun | missing six directories | 19325 | 19449 | unestablished at this precision |
| bun | all six matches | 31578 | 21773 | unestablished at this precision |
| bun | async first hit | 18557 | 17173 | unestablished at this precision |
| node24 | first PATH hit | 5712 | 4107 | lower time in every pair, beyond control spread |
| node24 | second PATH hit | 14579 | 11949 | unestablished at this precision |
| node24 | missing six directories | 50085 | 49512 | unestablished at this precision |
| node24 | all six matches | 32268 | 23079 | lower time in every pair, beyond control spread |
| node24 | async first hit | 16664 | 13443 | unestablished at this precision |

The first PATH hit improves beyond the control spread on both runtimes; all
six matches improve on Node. Other comparisons are unestablished at this
precision. No whole-build, cold-disk or native-Windows performance claim.

Reproduce from the repo root with `OUTPUT=packages/vwhich/bench/results/node24.json
node packages/vwhich/bench/compare.cjs` (on one line), and repeat with Bun.
Verify recorded source hashes through `scripts/bench-process.cjs` before using
these results after implementation changes.
