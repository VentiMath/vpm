# Event and reminder picker checks

The controls are npm MUI X 8.7.0 with the application's VPM Material and
date-fns mappings, and MUI X 9.20.0 with npm Material 9.6.0. Fixtures use
React 19.3.1. They run in separate bundles and call the public API.

## Reproduce

Use Node 24, Bun 1.5.0 and Chrome. Set `CHROME_BIN` if necessary. From the
repository root, install the three locked comparison fixtures.

```sh
npm --prefix scripts/mui-system-conformance ci --ignore-scripts --no-audit --no-fund --legacy-peer-deps
npm --prefix scripts/date-fns-conformance ci --ignore-scripts --no-audit --no-fund
npm --prefix scripts/mui-x-date-pickers-conformance ci --ignore-scripts --no-audit --no-fund
TZ=America/Los_Angeles node --test packages/vmui-x-date-pickers/test/*.test.cjs
TZ=America/Los_Angeles bun test packages/vmui-x-date-pickers/test/*.test.cjs
NODE_ENV=production node scripts/mui-x-date-pickers-conformance/contract.cjs
NODE_ENV=production bun scripts/mui-x-date-pickers-conformance/contract.cjs
node scripts/mui-x-date-pickers-conformance/browser.cjs
VPM_REACT_MODE=development node scripts/mui-x-date-pickers-conformance/browser.cjs
node scripts/mui-material-conformance/archives.cjs --pickers
```

- Local date tests cover 2,000 day changes, month and leap-year bounds,
  invalid keyboard input, precision, the missing spring hour and both
  occurrences of the fall hour in Los Angeles. Run with `TZ=UTC` and
  `TZ=Asia/Kolkata` for additional ordinary and half-hour-offset coverage.
- Server checks exercise six scenes on each implementation, including a
  blank reminder, paired fields, noon, midnight and error text.
- Chrome runs nine scenarios in each of two layouts with the system clock
  fixed to February 14, 2028 at 1:12:45.345 p.m. Pacific. It compares date
  limits and exact change, acceptance and close callbacks, including Clear,
  Today, Cancel and Escape. Additional VPM checks exercise keyboard input,
  focus return, mobile minute editing and the same-day correction.
- The Material archive runner tests fresh npm and Bun installs, the three
  subpaths and package root in ESM and CommonJS, and strict TypeScript in
  NodeNext and bundler modes.

## Observed difference

With an empty controlled reminder and `disablePast`, both upstream versions
published `2028-02-14T08:00:00.000Z` when clicking day 14. The app saves
on change and closes the popup. VPM returns `2028-02-14T21:12:45.345Z`,
the current instant. Selecting day 20 yields `2028-02-20T08:00:00.000Z` in
all three. The Today action returns the current instant in all three.

## Partial edits

The original VPM field showed an error while retaining the last valid
timestamp in the parent form. Chrome tests cover clearing and repairing a
month, tabbing out, preserving seconds and milliseconds, editing a leap
day, rejecting a range violation, clearing the full input and cancelling
a draft. Enter followed by blur must report the same error only once.

An isolated copy of VentiMath at `bb968f17` used the packed picker with
the app's existing Material and date peers. The two EventDialog tests
cleared the month from a May end date and verified that Add and Save
stayed disabled. End restored December and each action submitted exactly
once with the repaired timestamp. A separate native-input probe checked
blur and stale submissions. Both reminder tests passed.

## Earlier application check

A separate checkout of VentiMath at `26bd2561` used the local package archive
and replaced six source and test imports, including the root providers,
event dialog and reminder. TypeScript, 15 existing tests and one extra
event save test passed. The extra test rendered the real EventDialog with
synthetic inputs and stubbed persistence. It changed both fields, checked
the reciprocal date limits and verified both saved timestamps down to
milliseconds. The Vite production build used VPM picker modules exclusively.
These application checks are local and use no live accounts or writes.
Mobile checks ran in a narrow Chrome viewport with the dialog forced.

[Node and Bun measurements](../../packages/vmui-x-date-pickers/bench/results/README.md)
compare the closed form against 8.7.0 with the same VPM theme and peer
libraries. They include React server rendering and field formatting.
The single text input emits less markup than the segmented fields. These
measurements do not estimate browser interaction latency.

For the [Chrome opening samples](../../packages/vmui-x-date-pickers/bench/results/chrome.json),
run the following from the repository root.

```sh
OUTPUT=packages/vmui-x-date-pickers/bench/results/chrome.json node scripts/mui-x-date-pickers-conformance/latency.cjs
```

The benchmark uses native browser time and frame scheduling. Each of four
pairs alternates which bundle goes first. On a fresh page for each bundle,
two warmups precede eight recorded opens per case. It times a click through
the first animation frame where the target day is enabled, laid out and
hit-testable. The event uses February 20, 2028 and the empty reminder uses
the last day of the current month. This measures readiness for a pointer
interaction in headless Chrome. Refresh rate and system load affect results.
The server measurements also ran under heavy load. Consult the identical-code
controls before interpreting percentage differences.
