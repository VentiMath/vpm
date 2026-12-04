# CLI layout measurements

Node 24.22.1 and Bun 1.4.4 on macOS (Apple M1 Pro). Four balanced isolated
process pairs and two identical-source control pairs. Nanoseconds per operation;
raw samples, source hashes and control spreads are retained.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | single paragraph | 22511 | 5140 | lower time in every pair, beyond control spread |
| node24 | DSL table | 30952 | 11556 | lower time in every pair, beyond control spread |
| node24 | options table | 290192 | 76925 | lower time in every pair, beyond control spread |
| node24 | colored options | 320940 | 263713 | unestablished at this precision |
| bun | single paragraph | 19526 | 5518 | lower time in every pair, beyond control spread |
| bun | DSL table | 28857 | 12584 | lower time in every pair, beyond control spread |
| bun | options table | 259402 | 87643 | lower time in every pair, beyond control spread |
| bun | colored options | 283485 | 250243 | lower time in every pair, beyond control spread |

Plain paragraph, DSL and options-table rendering took less time in every
process pair, beyond the control spread. Bun colored output also improves in
this run; Node colored output remains unestablished because the identical-source
control spread reached 44%. These are layout timings, not complete CLI startup.
The zero-width indentation guard fix is included in the measured source.

Run `OUTPUT=packages/visaacs-cliui/bench/results/node24.json node
packages/visaacs-cliui/bench/compare.cjs` on one line; repeat with Bun separately.
