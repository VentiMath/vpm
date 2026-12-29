import syntax, {
  type FlowOptions,
  type FlowPlugin,
} from "vbabel-plugin-syntax-flow";
const opts: FlowOptions = { all: true };
const plugin: FlowPlugin = syntax(
  { version: "7.29.0", assertVersion() {} },
  opts,
);
plugin.manipulateOptions({}, { plugins: [] });
// @ts-expect-error the transform owns this option
syntax({ version: "7.29.0", assertVersion() {} }, { requireDirective: true });
