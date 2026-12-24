import p, { checkPropTypes, type InferProps, shape, string } from "vprop-types";
import check from "vprop-types/checkPropTypes";
const schema = {
  text: string.isRequired,
  field: shape({ label: p.string, open: p.bool.isRequired }),
};
const field: InferProps<typeof schema> = {
  text: "Date",
  field: { open: false },
};
checkPropTypes(schema, field, "prop", "Picker");
check.resetWarningCache();
// @ts-expect-error text is required
const missing: InferProps<typeof schema> = {};
