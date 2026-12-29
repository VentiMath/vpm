import isPlainObject = require("vis-plain-object");
declare const config: unknown;
const result: boolean = isPlainObject(config);
if (isPlainObject(config)) {
  const field: unknown = config.presets;
  // @ts-expect-error A record check does not validate its contents.
  const value: boolean = config.cache;
}
// @ts-expect-error A value is required.
isPlainObject();
