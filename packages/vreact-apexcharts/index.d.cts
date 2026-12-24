import type { HTMLAttributes, ReactElement, RefObject } from "react";
import type ApexCharts from "apexcharts";
import type { ApexOptions } from "apexcharts";
declare namespace ReactApexChart {
  export interface Props
    extends Omit<
      HTMLAttributes<HTMLDivElement>,
      "children" | "dangerouslySetInnerHTML"
    > {
    type?: NonNullable<ApexOptions["chart"]>["type"];
    series?: ApexOptions["series"];
    options?: ApexOptions;
    height?: number | string;
    width?: number | string;
    chartRef?: RefObject<ApexCharts | null>;
  }
}
declare function ReactApexChart(props: ReactApexChart.Props): ReactElement;
export = ReactApexChart;
