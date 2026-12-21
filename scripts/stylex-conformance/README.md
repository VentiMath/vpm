# Precompiled StyleX checks

Astryx 0.1.2 is a published component library used throughout VentiMath.
Its precompiled components call `props`. The comparison fixture installs
the app's StyleX 0.18.3 and the target 0.19.2 separately. The VPM runtime
depends only on `vstyleq`.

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

- The 16,000 comparisons per runtime cover class, inline style and source
  attributes across 4,000 generated inputs, two methods and both controls.
  A separate check covers a version difference. The 0.18.3 HTML serializer
  renames `--tokenName` to `--token-name`. The 0.19.2 control and VPM
  preserve the spelling. React props keep it in all three implementations.
- The server and browser fixtures bundle the same published Astryx Stack,
  Text and Button components with each runtime. Server tests compare
  32 HTML results. Chrome compares 14 render states including flex direction,
  focus, element identity, button actions and dynamic CSS variables using
  the Astryx stylesheet.
- The type fixture compiles the Astryx declarations and checks the resolved
  path. The archive fixture verifies offline npm and Bun installations of
  both VPM packages with CommonJS and ESM consumers.

## Consumer setup

Use a single exact resolution for `@stylexjs/stylex` in Astryx's JavaScript
and declaration imports. The site check uses an absolute path in Vite and
`./node_modules/vstylex/index.mjs` under TypeScript `paths`. Check the
resolved module in Bun, especially with symlinked dependencies. A linked
component library can pick up its own installation outside the test project.
Keep the existing CSS imports and build-time compiler.

## Application verification

An isolated checkout of VentiMath `26bd2561` used the packed pair with
Astryx 0.1.2 installed inside the checkout. Bun's module cache showed
`vstylex` and `vstyleq` when importing Stack. The production bundle included
209 Astryx core modules and both VPM packages, with no `@stylexjs/stylex` or
`styleq` module in the output. The site typecheck and 1,045 tests across
100 files passed, covering contest papers, registration, family workflows,
sign-in and contest tables. This is a local integration check. The application
lockfile and deployed runtime have not changed as part of this work.

## Measurements

```sh
D=packages/vstylex/bench
OUTPUT=$D/results/node-isolated.json node $D/compare.cjs
OUTPUT=$D/results/bun-isolated.json bun $D/compare.cjs
node scripts/render-bench-report.cjs packages/vstylex results compare.cjs
```

The [recordings](../../packages/vstylex/bench/results/README.md) use the app's
0.18.3 runtime as the control. The first two workloads consume existing Astryx
Stack rules. The third renders a complete Stack with Text and Button using
React 19.3.1 in production mode. Fixture bundling is outside the timed loop.

On this run, composing Stack props took 12–31% more time on Node and
35–41% less time on Bun. The complete HTML render did not establish a
direction on either runtime under the benchmark's control-spread criterion.
These measurements do not predict browser frame times.
