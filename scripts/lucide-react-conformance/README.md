# Reading, contests and Campus Quest icons

The [application list](names.cjs) contains 64 import names from 21 source
files at revision `70f97bab` and 18 more for Astryx’s neutral theme. The test controls are lucide-react 1.24.0,
the installed app version, and 1.94.0. Neither ships with vlucide-react.

## Checks

- On Node and Bun, each build mode compares 656 sets of outer SVG attributes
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
- Chrome checks all 82 names at 16 pixels, 1em and 32 pixels with both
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

## Neutral theme

The neutral theme 0.1.2 imports 26 icons from lucide-react 1.23.0.
Eight names already occur in the application list. `ChevronDown` and
`MoreHorizontal` reuse existing geometry. The other 16 have new drawings.

The optional command below exercises the installed registry without changing
its source. It compares the outer SVG attributes, excluding built-in class
aliases, for all 26 entries at the theme's 1em size.

```sh
NODE_ENV=production node scripts/lucide-react-conformance/neutral.cjs /path/to/node_modules/@astryxdesign/theme-neutral
```

A focused Vite production build using the application's configuration, all
64 direct names and the theme's built registry included `vlucide-react` and
zero npm Lucide modules with the [exact mapping](../../packages/vlucide-react#including-the-neutral-theme).
The 196-test run covered the direct import switch before the registry mapping.
A full application build with the mapping remains an adoption check.

## Packed package

Clean and frozen installs with
npm and Bun loaded every app name on Node and Bun, checked that aliases
refer to the same components across ESM and CommonJS, and rendered all
77 shapes. Strict TypeScript consumers passed in NodeNext and Bundler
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

Run `node scripts/check-app-release.cjs <release-directory> --published`
from the repository root to repeat public byte, installation, typing and
rendering checks. Set `VPM_LUCIDE_INSTALL` to a consumer project directory
to exercise its installed package with `neutral.cjs`.
