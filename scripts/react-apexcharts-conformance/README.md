# React chart checks

From this directory, run `npm ci --ignore-scripts` and then
`npm --prefix current ci --ignore-scripts`. The VPM workspace supplies
vprop-types and vreact-fast-compare. Both controls use React 19.3.1.

| Pair | Wrapper | ApexCharts |
| --- | --- | --- |
| Application | react-apexcharts 1.7.0 | 4.5.0 |
| Current comparison | react-apexcharts 2.2.1 | 8.10.1 |

- `node contract.cjs` and `bun contract.cjs` check the server host without
  loading a browser engine.
- `node browser.cjs` compares the two wrapper implementations against each
  engine in development and production Chrome. It checks eight rendered
  states per comparison, including the family progress lines, a new learner,
  a theme and height change, a width change, an area chart, a mixed
  line/column chart, a donut and a polar area chart. The comparison reads
  SVG paths, colors, labels, dimensions and host attributes. It also checks
  cleanup and adds ref and Strict Mode checks for the VPM component.
- `node archives.cjs` packs the modules and the locked peer dependencies for
  offline fresh and frozen npm and Bun installs. The checks render on both
  runtimes and compile strict TypeScript consumers with NodeNext and
  bundler resolution. TypeScript 7 flags the older 4.5.0 engine declaration
  for spelling a namespace with the module keyword (TS1540). The gate
  compares the complete diagnostic against that peer alone and also
  compiles with the app's skipLibCheck setting. The 8.10.1 check requires
  clean library declarations.

The [timings](../../packages/vreact-apexcharts/bench/results/) use real
production React commits in jsdom 27.4.0 with a recording engine on both
sides. The control is the application's wrapper. Each case starts after
mount and checks the resulting data, size and theme. Timings include the
React update, the adapter's change detection, data preparation and a common
mock engine. They exclude SVG drawing, network loading and browser paint.
The browser tests above use the actual engines.

In the recorded run, an unchanged parent rerender took 7.7% less time on
Node and cloned series took 69.2% less time on Bun. The Node learner-change
case measured 8.04 µs against 4.77 µs for the control. The wrapper detaches
incoming points from the chart's mutable data. The change overlapped the
control spread, so its size is uncertain. The recording does not establish
a general speedup.

A temporary consumer install passed the application type check and
production build along with 14 focused family growth, analytics and reminder
tests. The family and analytics tests mock the adapter. The separate browser
checks exercise the rendered charts, including type-only changes in Strict
Mode and the final state after rapid unmount.
