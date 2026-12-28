"use strict";

function unsupported(version, request) {
  let range;
  if (typeof request === "string") range = request;
  else if (Number.isInteger(request)) range = "^" + request + ".0.0-0";
  else throw new TypeError("Expected a Babel major version or version range");
  const message =
    "Babel " +
    (version ?? "(unknown version)") +
    " cannot check plugin compatibility with " +
    range +
    ". Load a Babel core with assertVersion support.";
  throw Object.assign(new Error(message), {
    code: "BABEL_VERSION_UNSUPPORTED",
    version,
    range,
  });
}
function noValue() {}
function emptyTargets() {
  return {};
}

// Install shims first, so a frozen missing slot never needs redefining.
// Build on a null prototype to avoid inherited setters during the copy.
function compatible(api) {
  const copy = Object.create(null);
  if (typeof api.assertVersion !== "function")
    copy.assertVersion = (requested) => unsupported(api.version, requested);
  if (typeof api.targets !== "function") copy.targets = emptyTargets;
  if (typeof api.assumption !== "function") copy.assumption = noValue;
  if (typeof api.addExternalDependency !== "function")
    copy.addExternalDependency = noValue;
  for (const key of Reflect.ownKeys(api)) {
    if (Object.hasOwn(copy, key)) continue;
    const prop = Object.getOwnPropertyDescriptor(api, key);
    if (!prop) continue;
    if (prop.configurable && prop.enumerable && prop.writable)
      copy[key] = prop.value;
    else Object.defineProperty(copy, key, prop);
  }
  return Object.setPrototypeOf(copy, Object.getPrototypeOf(api));
}
function declare(factory) {
  if (typeof factory !== "function")
    throw new TypeError("Expected a Babel factory");
  return function plugin(api, options, directory) {
    const complete =
      typeof api.assertVersion === "function" &&
      typeof api.targets === "function" &&
      typeof api.assumption === "function" &&
      typeof api.addExternalDependency === "function";
    return factory(complete ? api : compatible(api), options || {}, directory);
  };
}
module.exports = { declare, declarePreset: declare };
