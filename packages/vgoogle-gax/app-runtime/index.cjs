"use strict";
// Keep workspace compatibility adapters isolated from the Functions entry.
const application = require("./application.cjs");
const api = { ...application };
const fallback = { ...application.fallback };
api.fallback = fallback;
function createApiCall(func, defaults, descriptor, ...args) {
  if (descriptor && !descriptor.streaming && !(descriptor instanceof api.PageDescriptor))
    return require("../build/src/createApiCall").createApiCall(func, defaults ?? new api.CallSettings(), descriptor);
  return application.createApiCall(func, defaults, descriptor, ...args);
}
api.createApiCall = fallback.createApiCall = createApiCall;
// Administration/LROs are retained compatibility, loaded only when explicitly used.
for (const name of [
  "OperationsClient",
  "IamClient",
  "LongrunningDescriptor",
  "Operation",
])
  api[name] = class {
    constructor(...args) {
      return new (require("../build/src/index.js")[name])(...args);
    }
  };
for (const name of ["operation", "lro"])
  api[name] = (...args) => require("../build/src/index.js")[name](...args);
for (const name of ["OperationsClient","IamClient","LongrunningDescriptor","Operation","operation"])
  fallback[name] = api[name];
fallback.lro = (...args) => require("../build/src/fallback.js").lro(...args);
module.exports = api;

for (const name of ["LocationProtos", "IamProtos", "operationsProtos"])
  for (const target of [api, fallback])
    Object.defineProperty(target, name, {
      enumerable: true,
      value: new Proxy(
        {},
        { get: (_target, key) => require("../build/src/index.js")[name][key] },
      ),
    });
