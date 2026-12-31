import React from "react";
import { createRoot } from "react-dom/client";
import { flushSync } from "react-dom";
import Chart from "react-apexcharts";

window.shape = typeof Chart;
// Use the inner control component to compare SVGs when the old CommonJS
// package yields a namespace. The archive check asserts the VPM shape.
const Component = typeof Chart === "function" ? Chart : Chart.default;
const root = createRoot(document.querySelector("main"));
window.closeCharts = () => root.unmount();
const dates = [0, 1, 2, 3].map((n) => Date.UTC(2026, n, 1));
const scores = [48, 60, 67, 76];
const points = (values) => values.map((v, i) => [dates[i], v]);
window.draw = (kind) => {
  const first = { name: "Level", data: points(scores) };
  const target = { name: "Expected", data: points([52, 55, 61, 64]).slice(1) };
  const extra = { name: "Strand", data: points([30, 41, 54, 58]) };
  const series = [[first, target], [first, extra, target], [extra]][kind];
  flushSync(() =>
    root.render(
      React.createElement(Component, {
        series,
        type: "line",
        height: [320, 360, 300][kind],
        options: {
          chart: { toolbar: { show: false }, animations: { enabled: false } },
          stroke: { curve: "straight" },
          xaxis: { type: "datetime" },
          legend: { position: "top" },
          colors: ["#b45309", "#2563eb", "#767676"],
        },
      }),
    ),
  );
};
