import Chart = require("vreact-apexcharts");
import React = require("react");
const props: Chart.Props = {
  type: "polarArea",
  height: "100%",
  series: [12, 54],
  options: { labels: ["Team A", "Team B"] },
};
React.createElement(Chart, props);
