# CLI layout measurements

Node 24.22.1 and Bun 1.4.4 on macOS (Apple M1 Pro). Four balanced isolated
process pairs and two identical-source control pairs. Nanoseconds per render;
all samples, source hashes and control spreads are retained. Output is compared
with the target before and after timing.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | single paragraph | 24735 | 5671 | lower time in every pair, beyond control spread |
| node24 | DSL table | 33414 | 12009 | lower time in every pair, beyond control spread |
| node24 | options table | 308178 | 81555 | lower time in every pair, beyond control spread |
| node24 | colored options | 326008 | 272817 | unestablished at this precision |
| bun | single paragraph | 21883 | 6188 | lower time in every pair, beyond control spread |
| bun | DSL table | 31849 | 14642 | lower time in every pair, beyond control spread |
| bun | options table | 275888 | 94413 | lower time in every pair, beyond control spread |
| bun | colored options | 294650 | 279541 | unestablished at this precision |

Plain paragraph, DSL and options-table rendering took less time in every
process pair, beyond the measured control spread. Node controls were noisy
(up to 53%), so the medians are descriptive, not promises of precise speedups.
Colored output has no established improvement on either runtime. There is no
application/build-speed claim: these are help-layout operations, not complete
CLI startup measurements.

Run `OUTPUT=packages/visaacs-cliui/bench/results/node24.json node
packages/visaacs-cliui/bench/compare.cjs` on one line; repeat with Bun separately.
