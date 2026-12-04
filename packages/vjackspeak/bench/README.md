# Argument parser measurements

Node 24.22.1 and Bun 1.4.4 on macOS (Apple M1 Pro). Four balanced isolated
process pairs and two identical-source control pairs. Nanoseconds per operation;
raw samples, source hashes and control spreads are retained.

| Runtime | Case | Upstream | VPM | Evidence |
| --- | --- | ---: | ---: | --- |
| node24 | build and parse | 9690 | 14947 | higher time in every pair, beyond control spread |
| node24 | reused parser | 7773 | 10884 | higher time in every pair, beyond control spread |
| node24 | environment parse | 6155 | 3805 | lower time in every pair, beyond control spread |
| node24 | reject unknown | 10228 | 10086 | unestablished at this precision |
| node24 | build and help | 65222 | 36032 | lower time in every pair, beyond control spread |
| bun | build and parse | 5989 | 6565 | higher time in every pair, beyond control spread |
| bun | reused parser | 4849 | 3997 | lower time in every pair, beyond control spread |
| bun | environment parse | 4865 | 3288 | lower time in every pair, beyond control spread |
| bun | reject unknown | 3237 | 2594 | lower time in every pair, beyond control spread |
| bun | build and help | 59203 | 33776 | lower time in every pair, beyond control spread |

Setup plus parse costs more in both runtimes: about 5.3 microseconds extra on
Node and 0.6 microseconds on Bun. Reusing the parser remains about 3.1 microseconds
slower on Node, but improves on Bun. Environment parsing and fresh help rendering
improve in both. Unknown-option rejection improves on Bun and is unestablished
on Node. These are bounded parser/helper costs, not full build or application
speedups. The independent validation, detached configuration and transactional
registration remain enabled in all cases; this run does not isolate which of
those operations contributes to the remaining Node overhead.

Run `OUTPUT=packages/vjackspeak/bench/results/node24.json node
packages/vjackspeak/bench/compare.cjs` on one line; repeat with Bun separately.
