# Accessibility role comparisons

VentiMath's frontend test setup loads Testing Library DOM 10.4.1. It pins
`aria-query` 5.3.0, which calls `dequal/lite` while constructing and looking
up its implicit roles. The application's separate `aria-query` 5.3.2 install
under Jest DOM does not depend on this module.

## Reproduce

Use Node 24, Bun 1.4.4 and Chrome. Set `CHROME_BIN` if necessary.

```sh
npm --prefix scripts/dequal-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vdequal/test/*.test.cjs
bun test packages/vdequal/test/*.test.cjs
node scripts/dequal-conformance/contract.cjs
bun scripts/dequal-conformance/contract.cjs
node scripts/dequal-conformance/archives.cjs
```

Each comparison runs the unchanged caller in a fresh process with either
dequal 2.0.3 or VPM installed at its comparison boundary. The test checks
all 113 table entries, all lookup results with cloned descriptions and the
outcome of each comparison. Both VPM entries also compare each description
and its attributes with all 113 cloned descriptions (25,538 checks per entry).
Separate cases demonstrate three upstream map and set errors and check the
corrected results.

The archive gate checks the file list, fresh and frozen installs with npm
and Bun, ESM and CommonJS, and strict TypeScript resolution. It bundles
Testing Library DOM twice for Chrome. The VPM build redirects only
`dequal/lite` and the bundle manifest confirms that the full comparison
module is absent. Ten observations cover named buttons, changing labels,
hidden controls, dialog, checkbox, combobox, heading and textbox queries.

On application revision `70f97bab`, the scratchpad's 17 tests and the
WARML signup's four tests passed on Bun with the original dependency and
again with the packed VPM module resolved just for `aria-query` 5.3.0.

## What the benchmark measures

[Measurements and commands](../../packages/vdequal/bench/results/README.md)
cover just the comparator. Each worker records upstream calls outside the
timer and replays the same inputs with the selected implementation.
Both workers validate the results before timing. No site rendering or
test runner startup time is included.

- During initialization, 5.3.0 compares a two-item entry array to an element
  description 6,328 times. These calls all return false. Rejecting different
  shapes early saves about 68 microseconds on Node and 26 microseconds on
  Bun per replay. The role table and its ordering stay intact.
- The 329 attribute checks include 113 matches. Node took 7.5% less time
  here. The first Bun measurement was inconclusive because identical-code
  controls varied. A [second recording](../../packages/vdequal/bench/results/bun-recheck.json)
  with `BENCH_FIRST=vpm` measured 18.7% less time for attributes and 54.2%
  less time for initialization. Both recordings use balanced run order.
