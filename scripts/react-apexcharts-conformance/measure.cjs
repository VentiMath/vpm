"use strict";
const path = require("node:path"),
  fs = require("node:fs"),
  { JSDOM } = require("jsdom");
let dom, scratch, fixture;
function setup(own) {
  dom = new JSDOM("<!doctype html><body></body>");
  globalThis.window = dom.window;
  globalThis.document = window.document;
  const React = require("react"),
    { flushSync } = require("react-dom"),
    { createRoot } = require("react-dom/client");
  scratch = fs.mkdtempSync(path.join(__dirname, "node_modules/.chart-bench-"));
  const outfile = path.join(scratch, "runtime.cjs");
  require("esbuild").buildSync({
    bundle: true,
    platform: "node",
    format: "cjs",
    outfile,
    external: ["react"],
    entryPoints: [
      own
        ? path.resolve(__dirname, "../../packages/vreact-apexcharts/index.cjs")
        : require.resolve("react-apexcharts"),
    ],
    alias: { apexcharts: path.join(__dirname, "recording-engine.cjs") },
    define: { "process.env.NODE_ENV": '"production"' },
  });
  const mod = require(outfile);
  fixture = {
    createRoot,
    React,
    flushSync,
    Chart: mod.default || mod,
    roots: [],
  };
}
function workload(own, kind) {
  if (!fixture) setup(own);
  const { createRoot, React, flushSync, Chart, roots } = fixture;
  const parent = document.body.appendChild(document.createElement("div"));
  const root = createRoot(parent);
  roots.push(root);
  const data = Array.from({ length: 28 }, (_, i) => ({
    x: i * 86400000,
    y: (i * 3) % 100,
  }));
  let left = [
    { name: "Score", data },
    { name: "Target", data: data.map((d) => ({ ...d, y: 70 })) },
  ];
  let right = [
    { name: "Score", data: data.map((d) => ({ ...d, y: d.y + 1 })) },
    left[1],
  ];
  // The family page uses timestamp tuples and skips missing targets.
  const family = kind === "family";
  if (family) {
    const target = {
      name: "Target",
      data: data.slice(3).map(({ x }) => [x, 70]),
    };
    const learner = (delta) => [
      { name: "Level", data: data.map(({ x, y }) => [x, y + delta]) },
      target,
    ];
    left = learner(0);
    right = learner(2);
  }
  const make = (color) => ({
    chart: { toolbar: { show: false }, foreColor: color },
    xaxis: { type: "datetime" },
    stroke: { curve: "straight" },
    legend: { position: "top" },
  });
  const light = make("#222"),
    dark = make("#eee");
  const render = (options, series) =>
    flushSync(() =>
      root.render(
        React.createElement(Chart, {
          type: "line",
          height: 320,
          options,
          series,
        }),
      ),
    );
  render(light, left);
  let ready = false,
    turn = false;
  return async () => {
    if (!ready) {
      await new Promise((resolve) => setImmediate(resolve));
      ready = true;
    }
    turn = !turn;
    const options = kind === "theme" && turn ? dark : light;
    const series =
      (family || kind === "data") && turn
        ? right
        : kind === "clone"
          ? left.map((s) => ({ ...s, data: s.data.map((d) => ({ ...d })) }))
          : left;
    render(options, series);
    await Promise.resolve();
    const config = parent.firstChild.engine.w.config;
    return (
      (family
        ? config.series[0].data[27][1] === series[0].data[27][1] &&
          config.series[1].data.length === 25 &&
          config.series[1].data[0][0] === data[3].x
        : config.series[0].data[0].y === series[0].data[0].y) &&
      config.chart.foreColor === options.chart.foreColor &&
      config.chart.height === 320
    );
  };
}
function cleanup() {
  if (fixture) for (const root of fixture.roots) root.unmount();
  if (dom) dom.window.close();
  if (scratch) fs.rmSync(scratch, { recursive: true, force: true });
}
module.exports = { workload, cleanup };
