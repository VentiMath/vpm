"use strict";
function objectWithoutPropertiesLoose(props, omit) {
  const rest = {};
  if (props == null) return rest;
  // Inspect names before fetching a value. A skipped prop can have a getter.
  for (const key in props) {
    if (omit.includes(key) || !Object.hasOwn(props, key)) continue;
    const value = props[key];
    if (key === "__proto__") {
      Object.defineProperty(rest, key, {
        value,
        enumerable: true,
        writable: true,
        configurable: true,
      });
    } else rest[key] = value;
  }
  return rest;
}
objectWithoutPropertiesLoose.__esModule = true;
objectWithoutPropertiesLoose.default = objectWithoutPropertiesLoose;
module.exports = objectWithoutPropertiesLoose;
