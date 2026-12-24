import Chart, { type Props } from "vreact-apexcharts";
import { createElement, createRef } from "react";
import type ApexCharts from "apexcharts";
import type { ApexOptions } from "apexcharts";
const options: ApexOptions = {
  chart: { type: "line", height: 320 },
  xaxis: { type: "datetime" },
};
const chartRef = createRef<ApexCharts>();
const props: Props = {
  options,
  series: [
    { name: "Skill", data: [{ x: 500, y: 123 }] },
    { name: "New", type: "column", data: [10] },
  ],
  type: options.chart?.type,
  height: options.chart?.height,
  className: "chart",
  chartRef,
};
createElement(Chart, props);
chartRef.current?.destroy();
// @ts-expect-error unsupported chart type
const wrong: Props = { type: "ring" };
