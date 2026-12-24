"use strict";
const a = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path");
const fixture = process.env.VPM_CHART_INSTALL || __dirname;
const consumer = require("node:module").createRequire(
  path.join(fixture, "package.json"),
);
const react = consumer("react"),
  { renderToString } = consumer("react-dom/server");
const check = async () => {
  const tmp = process.env.VPM_CHART_INSTALL
    ? null
    : fs.mkdtempSync(path.join(__dirname, "node_modules/.ssr-"));
  try {
    let Chart;
    if (tmp) {
      const out = path.join(tmp, "chart.cjs");
      require("esbuild").buildSync({
        entryPoints: [
          path.resolve(__dirname, "../../packages/vreact-apexcharts/index.cjs"),
        ],
        platform: "node",
        format: "cjs",
        bundle: true,
        outfile: out,
        external: ["react", "apexcharts"],
      });
      Chart = require(out);
    } else {
      Chart = consumer("vreact-apexcharts");
      const esm = await import(
        require("node:url").pathToFileURL(
          path.join(fixture, "node_modules/vreact-apexcharts/index.mjs"),
        ).href
      );
      a.equal(esm.default, Chart);
    }
    a.equal(typeof window, "undefined");
    const chartRef = react.createRef();
    const html = renderToString(
      react.createElement(Chart, {
        series: [{ name: "Result", data: [2, 3] }],
        options: { chart: { type: "line" } },
        type: "line",
        height: 320,
        width: 550,
        className: "family",
        "aria-label": "Growth",
        chartRef,
      }),
    );
    a.equal(html, '<div class="family" aria-label="Growth"></div>');
    a.equal(chartRef.current, null);
    a.ok(
      !Object.keys(require.cache).some((file) =>
        file.includes("/node_modules/apexcharts/"),
      ),
    );
    console.log(
      "React " +
        react.version +
        " server host and deferred engine import passed",
    );
  } finally {
    if (tmp) fs.rmSync(tmp, { recursive: true, force: true });
  }
};
check().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
