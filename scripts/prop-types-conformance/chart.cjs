"use strict";
// Run in a fresh process per mode. React 19 does not run prop checks on
// function components, so validate the chart's actual declarations explicitly.
const assert = require("node:assert/strict");
const { createRequire } = require("node:module");
const path = require("node:path");
const fromApp = createRequire(
  path.join(process.env.VPM_CHART_INSTALL, "package.json"),
);
const fromChart = createRequire(fromApp.resolve("vreact-apexcharts"));
const validators = fromChart.resolve("vprop-types");
const chart = fromApp("vreact-apexcharts");
if (process.env.NODE_ENV === "production") {
  assert.equal(chart.propTypes, undefined);
  assert.equal(require.cache[validators], undefined);
} else {
  const types = fromChart("vprop-types");
  assert.equal(chart.propTypes.series, types.array);
  assert.equal(chart.propTypes.chartRef, types.object);
  const messages = [];
  const previous = console.error;
  try {
    console.error = (message) => messages.push(message);
    function check(width, height, series) {
      types.checkPropTypes(
        chart.propTypes,
        {
          type: "line",
          options: {},
          chartRef: { current: null },
          series,
          width,
          height,
        },
        "prop",
        "GrowthChart",
      );
    }
    check("100%", 320, [{ name: "Level", data: [[0, 72]] }]);
    check(320, "auto", []);
    assert.deepEqual(messages, []);
    check(false, 320, {});
    check(false, 320, {});
    assert.equal(messages.length, 2);
    for (const key of ["width", "series"])
      assert(
        messages.some(
          (text) => text.includes(key) && text.includes("GrowthChart"),
        ),
      );
  } finally {
    console.error = previous;
    types.resetWarningCache();
  }
}
console.log(process.env.NODE_ENV, "installed chart validator checks passed");
