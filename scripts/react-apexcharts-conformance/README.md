# React chart checks

From this directory, run `npm ci --ignore-scripts` and then
`npm --prefix current ci --ignore-scripts`. For the installed Vite check, also run
`npm --prefix ../tailwind-build-conformance/vite ci --ignore-scripts`
from this directory. The VPM workspace supplies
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

The [isolated results](../../packages/vreact-apexcharts/bench/results)
separate object points from the family page's timestamp pairs. Switching learners with
28 level points and 25 targets took a median 5.6 microseconds on Node and
3.2 on Bun. Neither the sparse-target case nor the object-point change gave
a consistent direction beyond the controls. Repeating a cloned series
took 43.8% less time on Node and 68.3% less on Bun in the paired runs.
The adapter protects React data by copying each point before an engine
update. It also preserves holes and skips inherited option getters.

## Vite application trial

The Vite 8.4.6 production fixture checks the application peer combination
after a frozen Bun install. It imports the packed wrapper by name, with
no workspace alias. The 1.7.0 CommonJS control yielded an object with a
default property. Rendering that object as a component failed with React
error 130 in a local build of the family page. Only the comparison uses the
inner component to obtain reference output. The VPM import must itself be
a function.

The [Vite check](vite.cjs) compares SVG paths and colors for level, strand
and skill data. Its single mounted chart changes height from 320 to 360
to 300 and back to 320 pixels. The control stayed at 300 on the last
change. The packed version restores the original height and paths. The
real page uses separate chart hosts, so the resize example is a component
regression test.

A disposable application install changed the 20 default imports and three
test mocks, retaining React 19.3.1 and ApexCharts 4.5.0. The frozen install,
type check, production build and 20 family and dashboard tests passed.
Those tests stub the chart. A separate Chrome run mounted the family
page with synthetic learners and the real engine. Across six states
(math, science, language arts, social studies, a return to math and a
second learner), line paths, strokes, series labels, tick text and heights
matched the working control. Unmount removed the chart canvases.
These are local checks. They make no claim about a deployed site.

The frozen Bun check now exercises both engine versions. To check another
installed consumer, run `VPM_CHART_INSTALL=/absolute/path node vite.cjs`
here. Vite reads an in-memory entry from the consumer root and resolves
bare imports against the installed dependencies. The reference must match
the candidate's React, React DOM and engine versions.

The wrapper restored the final 320-pixel height with both engines. Keep
the application on 4.5.0 for the wrapper switch. A separate trial changing
only the engine to 8.10.1 removed six dependencies and added apex-commons,
but exposed six application type errors. Four dashboard tooltip callbacks
need updated signatures. Two more errors concern a nullable value and a
string-or-number argument in a chart formatter.
