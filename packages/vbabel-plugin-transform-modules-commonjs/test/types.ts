import api = require("vbabel-plugin-transform-modules-commonjs");
const host = { version: "7.29.0", types: {}, assertVersion() {} };
const selected: api.TransformPlugin = api.default(host, {
  lazy: ["lib"],
  importInterop: (id) => (id === "node" ? "node" : "babel"),
});
selected.pre(new Map<string, string>());
api.defineCommonJSHook(
  {},
  {
    name: "fixture",
    getWrapperPayload(_source, info) {
      return info.name;
    },
  },
);
// @ts-expect-error invalid interop
api.default(host, { importInterop: "invalid" });
