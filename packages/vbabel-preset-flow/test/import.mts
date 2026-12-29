import flow, { type Options, type Preset } from "vbabel-preset-flow";
const api = { version: "7.29.0", assertVersion() {} };
const options: Options = { all: true, allowDeclareFields: true };
const p: Preset = flow(api, options);
// @ts-expect-error extensions switch is boolean
flow(api, { ignoreExtensions: "false" });
