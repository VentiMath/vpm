# vreact-apexcharts

A React 19.3 wrapper for family growth charts and dashboard widgets. The
application comparison uses react-apexcharts 1.7.0 with ApexCharts 4.5.0.
The current comparison uses 2.2.1 with ApexCharts 8.10.1. React and
ApexCharts are consumer peers. This package manages the chart lifecycle.
ApexCharts still draws the SVG.

~~~tsx
import Chart from "vreact-apexcharts"

<Chart
  type="line"
  height={320}
  options={{ xaxis: { type: "datetime" } }}
  series={[{ name: "Growth", data: [{ x: 1767225600000, y: 62 }] }]}
/>
~~~

Use the default import directly with Vite 8. The
[application trial](../../scripts/react-apexcharts-conformance#vite-application-trial)
covers the frozen package, real chart rendering and the original CommonJS
wrapper's nested default. Change test mocks to the same package name.

Pass immutable options and series. The wrapper copies ordinary chart data,
arrays and dates before handing them to the engine. Formatters retain their
identity. Width defaults to `100%`, height to `auto`, and type to `line`.
These props take precedence over the corresponding entries in `options.chart`.
Class, style, ARIA and other host attributes go to the containing div.

The engine loads after mount. The server emits a host div. While an update
is in flight, only the newest pending props are retained. Data changes use
`updateSeries`. A size, option or simultaneous data and option change uses
`updateOptions`. Changing chart type or ID recreates the chart. An optional
`chartRef` receives the instance and clears on unmount. A live engine
failure goes to the nearest React error boundary.

The tested scope covers line, area, donut, polar area and mixed line/column
charts. Treat data as acyclic and replace changed props. The server,
hydration and modular chart subpaths are outside this client wrapper.

[Browser and package checks](../../scripts/react-apexcharts-conformance/) ·
[Lifecycle measurements](bench/results/)
