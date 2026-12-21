# Reading, contests and Campus Quest icons

The [application list](names.cjs) contains 64 import names from 21 source
files at revision `70f97bab`. The test controls are lucide-react 1.24.0,
the installed app version, and 1.94.0. Neither ships with vlucide-react.

## Checks

- On Node and Bun, each build mode compares 512 sets of outer SVG attributes
  with each control. The app version uses different built-in class aliases.
  Only the built-in aliases are removed for the 1.24.0 comparison. Caller
  classes are checked, and the 1.94.0 comparison includes all classes.
- A single chevron import must emit exactly one drawing. Aliases should share
  component identity. Relative sizes and a zero width must keep a finite
  stroke. With absolute scaling and both `width` and `size` present, 1.24.0
  scales by size. The current version and VPM scale by width.
- The 1.94.0 control hides a standalone SVG even when it contains a title
  child with no other accessibility attributes. VPM keeps that title
  available and respects an explicit `aria-hidden`.
- Chrome checks all 64 names at 16 pixels, 1em and 32 pixels with both
  controls. It verifies computed colors, fills, strokes and sizes, SVG bounds,
  ref attachment and cleanup, preserved nodes, pointer and keyboard operation.
  Set `ICON_PREVIEW` to a PNG path to inspect the VPM gallery. The comparison
  checks behavior and layout, with distinct artwork expected.
- The isolated application copy switched all 21 imports and used local test
  data. The first run passed 193 of 196 tests. Two Napkin waits and an AMC
  archive navigation test timed out under load. All three passed individually.
  The full 13-file rerun passed all 196 with a 60-second Bun timeout and the
  original application assertions and Testing Library timeouts. It included
  the scratch pad, Napkin, Campus Quest, AMC archives, practice and toolbar.

## Packed package

The local archive measured 10,310 bytes. Clean and frozen installs with
npm and Bun loaded every app name on Node and Bun, checked that aliases
refer to the same components across ESM and CommonJS, and rendered all
61 shapes. Strict TypeScript consumers passed in NodeNext and Bundler
modes. The installed package needs only the app's React peer.

## Reproduce

Use Node 24, Bun 1.4.4 and Chrome. Run from the repository root.

```sh
npm --prefix scripts/lucide-react-conformance ci --ignore-scripts --no-audit --no-fund
node --test packages/vlucide-react/test/*.test.cjs
bun test packages/vlucide-react/test/*.test.cjs
for mode in production development
do
  NODE_ENV=$mode node scripts/lucide-react-conformance/contract.cjs
  NODE_ENV=$mode bun scripts/lucide-react-conformance/contract.cjs
done
node scripts/lucide-react-conformance/browser.cjs
node scripts/lucide-react-conformance/archives.cjs
```

The [measurements](../../packages/vlucide-react/bench/results/README.md)
compare server rendering with React 19.3.1 using the app version as the
baseline. Both implementations run in separate processes. Bundling and
module loading happen outside the timed sections.
