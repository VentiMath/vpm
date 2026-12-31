# Precompiled StyleX checks

The fixture installs Astryx 0.7.36, React 19.3.1 and StyleX 0.19.2.
The published components call `props` on compiled rules. VPM implements
that path with `vstylex` and `vstyleq`.

```sh
npm --prefix scripts/stylex-conformance ci --ignore-scripts --no-audit --no-fund
node scripts/stylex-conformance/check.cjs
bun scripts/stylex-conformance/check.cjs
node --test packages/vstylex/test/*.test.cjs
bun test packages/vstylex/test/*.test.cjs
NODE_ENV=production node scripts/stylex-conformance/server.cjs
NODE_ENV=production bun scripts/stylex-conformance/server.cjs
node scripts/stylex-conformance/types.cjs
node scripts/stylex-conformance/browser.cjs
node scripts/stylex-conformance/archives.cjs
```

- Each runtime compares `props` and `attrs` on 4,000 generated inputs
  and 128 layout cases from the installed Astryx Stack helper. A separate
  check distinguishes `--tokenName` from `--token-name`.
- The server and Chrome fixtures render Stack, Card, VStack, HStack, Text
  and Button with both implementations. They compare 16 server renders and
  seven browser states, including changes to flex direction, retained focus,
  button identity, disabled clicks and a live CSS variable.
- The strict TypeScript fixture follows the published theme and press-state
  declarations with library checks enabled. It verifies that both resolve
  the VPM types, including the group identity and typed numeric token.
- Offline npm and Bun checks install the archives, repeat with frozen
  lockfiles and verify ESM and CommonJS. An additional Bun fixture isolates
  the peer range declared by Astryx and checks resolved names and counts.

## Using the pair with Bun

For an application where only Astryx imports StyleX, remove the direct
`@stylexjs/stylex` dependency. Resolve Astryx's `@stylexjs/stylex` peer
to the `vstylex` archive through Bun overrides. Resolve `vstyleq` to its own
archive as well. Adding a second direct `vstylex` dependency installed two
copies in this configuration. The peer key remains the name Astryx imports.
The installed manifest at that path must identify itself as `vstylex`.

The isolated application build needed no Vite or TypeScript path changes.
Keep the component and theme CSS imports. Source styles still need their
compiler.

## Application verification

Bun 1.5.0 installed one copy of each packed package. TypeScript passed.
Vite bundled the same 757 Astryx modules and all 41 CSS files matched
byte for byte. All 86 focused tests across 11 files passed on each side.

A wider comparison of 154 files recorded 1,170 passes and the same 124
failures in 23 files on both the original application and the candidate.
The failures include missing `CSS.escape` and computed `writingMode` in the
test environment. These results establish parity on the cases exercised.
The application has not adopted this pair.

## Measurements

```sh
D=packages/vstylex/bench
OUTPUT=$D/results/node-isolated.json node $D/compare.cjs
OUTPUT=$D/results/bun-isolated.json bun $D/compare.cjs
node scripts/render-bench-report.cjs packages/vstylex results compare.cjs
```

The [recordings](../../packages/vstylex/bench/results/README.md) compare
the published 0.19.2 runtime with VPM. The first two workloads compose Stack
rules. The third renders the complete nested panel in production mode.
Fixture bundling happens outside the timed loop.

The dynamic Stack workload took 48% less time on Bun. Control variation
was too large to establish a difference for the full panel on either
runtime or for the other composition cases. These are isolated workloads.
