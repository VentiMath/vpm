import type { HTMLAttributes, ReactElement, RefObject } from "react";
import type ApexCharts from "apexcharts";
import type { ApexOptions } from "apexcharts";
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
export default function ReactApexChart(props: Props): ReactElement;
