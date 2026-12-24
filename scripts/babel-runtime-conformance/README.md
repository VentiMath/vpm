# Babel runtime caller checks

The production module graph at the recorded VentiMath revision included
64 MUI X picker modules importing the helpers. There were 62 import sites
for `extends` and 39 for `objectWithoutPropertiesLoose`, with overlap.

After `npm ci --ignore-scripts` in this directory, run `node contract.cjs`
and `bun contract.cjs`. Each run checks all 4,096 subsets of a 12-key prop bag
against each of Babel 7.28.6 and 8.1.8. The package tests cover getters, symbols,
inherited fields, null sources and keys named `__proto__` separately.

Run the browser comparison from the repository root with the locked
`date-fns-conformance` and `mui-system-conformance` fixtures installed.

~~~sh
VPM_PICKER_RUNTIME=1 node scripts/mui-material-conformance/pickers-browser.cjs
VPM_PICKER_RUNTIME=1 VPM_REACT_MODE=development node scripts/mui-material-conformance/pickers-browser.cjs
~~~

The two browser bundles use the same npm Material, React and unmodified
MUI X 8.7.0 DatePicker and DateTimePicker. Only the two helper mappings
change. The build verifies that the picker imports resolve to the selected
implementations and that both contribute bytes. Chrome checks popups and
dialogs, including selection, clock navigation, focus and Escape.

The [isolated timings](../../packages/vbabel-runtime/bench/results/) compare
the helper operations with the application's Babel 7.28.6. They exclude DOM,
React and calendar rendering.
