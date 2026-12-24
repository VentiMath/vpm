import p = require("vprop-types");
import check = require("vprop-types/checkPropTypes");
const schema = {
  type: p.oneOf(["line", "bar"]).isRequired,
  options: p.shape({ open: p.bool }),
  width: p.oneOfType([p.number, p.string]),
};
const chart: p.InferProps<typeof schema> = { type: "line", width: 64 };
check(schema, chart, "prop", "Chart");
p.checkPropTypes.resetWarningCache();
// @ts-expect-error invalid chart type
const invalid: p.InferProps<typeof schema> = { type: "unknown" };
