import strip, {
  type Options,
  type FlowTransform,
} from "vbabel-plugin-transform-flow-strip-types";
const opts: Options = {
  requireDirective: true,
  all: true,
  allowDeclareFields: false,
};
const tr: FlowTransform = strip(
  { version: "7.29.0", assertVersion() {} },
  opts,
);
tr.inherits({ version: "7.29.0", assertVersion() {} }, { all: false });
// @ts-expect-error non-boolean
strip({ version: "7.29.0", assertVersion() {} }, { allowDeclareFields: "yes" });
