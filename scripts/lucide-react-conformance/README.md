# Reading, contests and Campus Quest icons

The [application list](names.cjs) contains 79 import names from 37 source
files at revision `bb968f17`, 20 additional names for the theme and the prior
`LogIn` import. The test controls are lucide-react 1.24.0,
the installed app version, and 1.94.0. Neither ships with vlucide-react.

## Checks

- On Node and Bun, each build mode compares 800 sets of outer SVG attributes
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
- Chrome checks all 100 names at 16 pixels, 1em and 32 pixels with both
  controls. It verifies computed colors, fills, strokes and sizes, SVG bounds,
  ref attachment and cleanup, preserved nodes, pointer and keyboard operation.
  Set `ICON_PREVIEW` to a PNG path to inspect the VPM gallery. The comparison
  checks behavior and layout, with distinct artwork expected.
- The initial application trial at `70f97bab` switched all 21 imports and used local test
  data. The first run passed 193 of 196 tests. Two Napkin waits and an AMC
  archive navigation test timed out under load. All three passed individually.
  The full 13-file rerun passed all 196 with a 60-second Bun timeout and the
  original application assertions and Testing Library timeouts. It included
  the scratch pad, Napkin, Campus Quest, AMC archives, practice and toolbar.

## Neutral theme

The 0.7.36 registry uses 30 icons. Its comparison with lucide-react 1.96.0
includes `ChevronsLeft`, `ChevronsRight`, `Upload` and `GripVertical`.
The fixture also supports the 26 slots in the earlier 0.1.2 registry.

The optional command below exercises the installed registry without changing
its source. It compares the outer SVG attributes, excluding built-in class
aliases, for every entry at the theme's 1em size.

```sh
NODE_ENV=production node scripts/lucide-react-conformance/neutral.cjs /path/to/node_modules/@astryxdesign/theme-neutral
```

The original focused Vite production build using the application's configuration, all
64 direct names and the theme's built registry included `vlucide-react` and
zero npm Lucide modules with the [exact mapping](../../packages/vlucide-react#including-the-neutral-theme).
The 196-test run covered the direct import switch before the registry mapping.
A full application build with the mapping remains an adoption check.

## Packed package

Clean and frozen installs with
npm and Bun loaded every app name on Node and Bun, checked that aliases
refer to the same components across ESM and CommonJS, and rendered all
94 shapes. Strict TypeScript consumers passed in NodeNext and Bundler
modes. The installed package needs only the app's React peer.

## Reproduce

Use Node 24, Bun 1.5.0 and Chrome. Run from the repository root.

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

Run `node scripts/check-app-release.cjs <release-directory> --published`
from the repository root to repeat public byte, installation, typing and
rendering checks. Set `VPM_LUCIDE_INSTALL` to a consumer project directory
to exercise its installed package with `neutral.cjs`.

## Expanded application trial

At `bb968f17`, all 79 direct names typechecked in an isolated app after
switching to the local archives. The sign-in, toolbar, contest landing and
paper warm-up suites passed 34 tests with the same CSS.escape preload in
both runs. Without it, seven warm-up tests failed in both copies when the
theme dialog read the absent global. The registry comparison exercised
the actual theme bundle separately.
