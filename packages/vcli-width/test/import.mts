import cliWidth, { type Options } from "vcli-width";
const opts: Options = {
  output: { getWindowSize: () => [40, 10] as const },
  defaultWidth: 80,
};
const columns: number = cliWidth(opts);
void columns;
// @ts-expect-error numeric defaults
cliWidth({ defaultWidth: "auto" });
