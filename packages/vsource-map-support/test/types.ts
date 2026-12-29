import support = require("vsource-map-support");
support.install({
  environment: "node",
  handleUncaughtExceptions: false,
  retrieveSourceMap(file) {
    return file
      ? { url: null, map: { version: 3, sources: [], mappings: "" } }
      : null;
  },
});
const msg: string | null = support.getErrorSource(new Error());
// @ts-expect-error Browser interception is outside the worker contract.
support.install({ environment: "browser" });
// @ts-expect-error The mapping API is synchronous.
support.install({ retrieveSourceMap: async () => null });
