import flow = require("vbabel-preset-flow");
const api = { version: "7.29.0", assertVersion() {} };
const config = flow.default(api, { ignoreExtensions: false });
if ("overrides" in config) config.overrides[0].test("source.js");
// @ts-expect-error the preset has no typescript options
flow.default(api, { isTSX: false });
