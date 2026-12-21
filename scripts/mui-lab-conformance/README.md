# Lab application checks

These fixtures compare `vmui-lab` against the app's `@mui/lab` 7.0.0-beta.14
with VPM Material and against 9.0.0-beta.11 with npm Material 9.6.0.
The npm packages are test controls only. The build shares React 19.3.1 with
the System fixtures. Use Node 24 and Bun 1.4.4 from the repository root.

```sh
npm --prefix scripts/mui-system-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
npm --prefix scripts/mui-lab-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
node --test packages/vmui-lab/test/*.test.cjs
bun test packages/vmui-lab/test/*.test.cjs
NODE_ENV=production node scripts/mui-lab-conformance/contract.cjs
NODE_ENV=production bun scripts/mui-lab-conformance/contract.cjs
node scripts/mui-lab-conformance/browser.cjs
VPM_REACT_MODE=development node scripts/mui-lab-conformance/browser.cjs
node scripts/mui-material-conformance/archives.cjs --lab
```

- 600 generated layouts check stable shortest-column selection. Unit tests
  also cover fractional heights, sequential order, dismissed nodes, hidden
  cards, pending frames and observer teardown.
- 56 server comparisons per runtime check elements, classes, style attributes
  and text with and without the theme. The comparison removes generated style
  elements and hashes. Browser checks cover the resulting geometry and styles.
- Chrome runs offline. Set `CHROME_BIN` if Chrome is outside its usual location.
  Each mode compares 36 scenarios across the two controls, including breakpoint
  boundaries, a custom sixth column, card growth, focus after dismissal, dark
  mode, row direction and the missing-content spacer. A separate hydration
  check retains a card through an image load and an active transform, then
  clears the grid.
- Fresh npm and Bun installs use packed Lab and its local Material closure.
  Both runtimes load the barrel and each subpath. Strict TypeScript checks
  exercise ESM, CommonJS and bundler consumers, including invalid props.

## VentiMath smoke test

In an isolated checkout at `26bd2561`, the only source change was to replace
`@mui/lab` with `vmui-lab` in NoteListView, NotificationsAppView, ActivitiesPageView
and ActivityTimelineItem. The packed library used the app's Material r4.
TypeScript passed and the Vite production build included 11 Lab modules from
VPM and zero from npm Lab. Nine existing tests passed. Three additional
local tests rendered the actual views with synthetic data and stubbed shell,
routing and service hooks. They checked opening a note, newest-first
notification dismissal and one fewer connector than activity rows.
These local app checks are separate from the public fixtures.

## Measurements

The [isolated server measurements](../../packages/vmui-lab/bench/results/README.md)
compare the app control and candidate on the same VPM theme. For the
[Chrome samples](../../packages/vmui-lab/bench/results/chrome.json), run

```sh
OUTPUT=packages/vmui-lab/bench/results/chrome.json node scripts/mui-lab-conformance/latency.cjs
```

Four pairs alternate execution order. Each fresh page resizes the first of
48 cards between 110 and 530 pixels twice for warmup and ten times for record.
The test counts animation frames until every card has the expected CSS order
and the grid has the expected height. In Chrome 159 the app control took two
frames (median 33.4 ms) and VPM took one (16.8 ms) in this scene. This measures
scheduled layout latency. Screen refresh rate and system load affect the time,
and the measurement excludes image decoding and painting.
