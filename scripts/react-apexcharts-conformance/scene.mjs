import React from "react";
import { flushSync } from "react-dom";
import { createRoot } from "react-dom/client";
import Adapter from "react-apexcharts";
const Chart = Adapter.default ?? Adapter;
const root = createRoot(document.querySelector("main"));
const ref = React.createRef();
const day = 86400000;
const score = (x) => Math.round(x) + "%";
const base = Date.UTC(2026, 10, 15);
const mounted = () => window.mounts++;
const updated = () => window.changes++;
window.mounts = 0;
window.changes = 0;
window.readRef = () => !!ref.current;
let lastSeries;
window.draw = function (
  kind,
  {
    rev = 0,
    dark = false,
    height = 252,
    width = "100%",
    strict = false,
    reuse = false,
    overrideType,
  } = {},
) {
  if (kind == null) {
    flushSync(() => root.render(null));
    return;
  }
  const round = ["donut", "polarArea"].includes(kind);
  const records = [30, 54 + rev, 72, 81].map((y, i) => ({
    x: base + day * i,
    y,
  }));
  const series = round
    ? [32, 15 + rev, 7]
    : kind === "mixed"
      ? [
          { name: "Cumulative", type: "line", data: [1, 5, 6, 9] },
          { name: "New", type: "column", data: [1, 4, 1, 3] },
        ]
      : [
          { name: "Result", data: records },
          { name: "Expected", data: records.map(({ x }) => ({ x, y: 65 })) },
        ];
  const options = {
    chart: {
      id: "sample",
      type: kind === "mixed" ? "line" : kind,
      background: "transparent",
      foreColor: dark ? "#dddddd" : "#222222",
      toolbar: { show: false },
      zoom: { enabled: false },
      animations: { enabled: false },
      events: { mounted, updated },
    },
    colors: dark
      ? ["#e0cb00", "#318afe", "#ca8023"]
      : ["#0d6641", "#b32372", "#4071b8"],
    legend: { position: "bottom" },
    dataLabels: { enabled: false },
    ...(round
      ? { labels: ["Confirmed", "Considering", "Unavailable"] }
      : {
          xaxis:
            kind === "mixed"
              ? { categories: ["A", "B", "C", "D"] }
              : { type: "datetime" },
          yaxis: {
            min: 0,
            max: kind === "mixed" ? 10 : 100,
            labels: { formatter: score },
          },
          stroke: { curve: "straight", width: 2 },
          tooltip: { shared: true, intersect: false },
        }),
  };
  if (!reuse) lastSeries = series;
  const item = React.createElement(Chart, {
    options,
    series: lastSeries,
    ...(kind === "mixed" ? {} : { type: overrideType ?? kind }),
    height,
    width,
    className: "w-full chart",
    id: "trend",
    "aria-label": "Progress",
    ...(CHECK_REF ? { chartRef: ref } : {}),
  });
  flushSync(() =>
    root.render(
      strict ? React.createElement(React.StrictMode, null, item) : item,
    ),
  );
};
