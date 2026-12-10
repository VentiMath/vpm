# vmime-types measurements

Recorded December 10, 2026 on Node 24.22.1 and Bun 1.4.4. Control: official
mime-types 3.0.2 with mime-db 1.54.0; VPM uses the same data.

The shared process harness isolates implementations in separate workers. Four
balanced comparison pairs, two identical-upstream control pairs, twelve samples
per worker, validated outputs and consumed results. Raw records retain every
sample, iteration count, process identity, source hash and order. No samples are
discarded. These replace the earlier October mixed-process measurements.

Medians in nanoseconds, **upstream / VPM**:

| Operation | Node | Bun |
| --- | ---: | ---: |
| bare extension | 82 / 21 | 111 / 14 |
| dotted extension | 86 / 56 | 127 / 105 |
| file path | 138 / 145 | 134 / 210 |
| header from extension | 190 / 45 | 197 / 26 |
| header from type | 109 / 28 | 80 / 16 |
| parameterized header | 119 / 260 | 119 / 252 |
| default charset | 78 / 36 | 59 / 26 |
| default extension | 71 / 42 | 57 / 36 |

Bare extensions, default headers, charset and extension queries are faster in
every measured pair. Full-path lookup remains slower (about 7% Node and 55% Bun);
parameterized headers take about twice as long. The latter preserves exact
parameter recognition and quoted values that upstream does not parse. Inputs
without any charset spelling bypass that scanner without changing recovery.
The Node parameterized-header control varied by as much as 62%; treat its exact
percentage cautiously. All four comparison pairs nevertheless took longer than
their controls. These measurements are not HTTP throughput estimates.

## First require

One module load per fresh process, including the database. Twenty balanced
comparison pairs and ten identical-upstream control pairs; process creation is
excluded and filesystem caches are warm. No timing samples are discarded.

| Runtime | Upstream ms | VPM ms | Paired median change | Control median change |
| --- | ---: | ---: | ---: | ---: |
| Node | 7.152 | 7.074 | -4.8% | +1.3% |
| Bun | 3.261 | 3.728 | +12.4% | -2.4% |

Startup includes freezing the dataset/tables and preparing default headers.
Control ranges overlap the comparison ranges; this run does not establish a
reliable startup improvement. There is no retained-memory measurement.

## Reproduce

```sh
npm --prefix scripts/mime-types-conformance ci --ignore-scripts
OUTPUT=packages/vmime-types/bench/node24-process.json node packages/vmime-types/bench/compare.cjs
OUTPUT=packages/vmime-types/bench/bun-process.json bun packages/vmime-types/bench/compare.cjs
OUTPUT=packages/vmime-types/bench/startup-node24.json node packages/vmime-types/bench/startup.cjs
OUTPUT=packages/vmime-types/bench/startup-bun.json bun packages/vmime-types/bench/startup.cjs
```

Run these sequentially without other heavy checks. Raw records:
[Node](node24-process.json), [Bun](bun-process.json),
[Node startup](startup-node24.json), [Bun startup](startup-bun.json).
