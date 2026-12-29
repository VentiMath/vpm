import api = require("vbabel-helper-compilation-targets");
const input: api.InputTargets = {
  node: "current",
  browsers: ["defaults", "not dead"] as const,
};
const targets: api.Targets = api.default(input, {
  ignoreBrowserslistConfig: true,
});
const required: boolean = api.isRequired(
  "transform-template-literals",
  targets,
);
const key: "chrome" = api.TargetNames.chrome;
// @ts-expect-error An invalid runtime spelling should fail at the call site.
api.default({ chrom: "120" });
