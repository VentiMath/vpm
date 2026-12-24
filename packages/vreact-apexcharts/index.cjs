"use strict";
const React = require("react"),
  session = require("./lifecycle.cjs");
const emptyOptions = Object.freeze({}),
  emptySeries = Object.freeze([]);
// The deployed 4.x engine touches window on import. Wait for a committed
// browser element so that server renders only need React.
async function load() {
  const module = await import("apexcharts");
  return module.default;
}
function ReactApexChart({
  options = emptyOptions,
  series = options.series ?? emptySeries,
  type = "line",
  height = "auto",
  width = "100%",
  chartRef,
  children,
  ...container
}) {
  const host = React.useRef(null);
  const current = React.useRef(null);
  const [failure, setFailure] = React.useState(null);
  React.useEffect(() => {
    const active = session(host.current, load, (error) =>
      setFailure({ error }),
    );
    current.current = active;
    return () => {
      current.current = null;
      active.dispose();
    };
  }, []);
  React.useEffect(() => {
    current.current.update({ options, series, type, height, width }, chartRef);
  }, [options, series, type, height, width, chartRef]);
  if (failure) throw failure.error;
  return React.createElement("div", { ...container, ref: host });
}
if (process.env.NODE_ENV !== "production") {
  const p = require("vprop-types");
  const dimension = p.oneOfType([p.number, p.string]);
  ReactApexChart.propTypes = {
    options: p.object,
    series: p.array,
    type: p.string,
    width: dimension,
    height: dimension,
    chartRef: p.object,
  };
}
module.exports = ReactApexChart;
module.exports.default = ReactApexChart;
