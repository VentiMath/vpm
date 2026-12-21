"use strict";

function enabled(key) {
  try {
    const value = globalThis.localStorage?.[key];
    return (
      value === true ||
      (typeof value === "string" && value.toLowerCase() === "true")
    );
  } catch {
    // Both access to storage and a subsequent key read can be denied.
    return false;
  }
}

module.exports = function deprecate(target, message) {
  if (enabled("noDeprecation")) return target;

  let pending = true;
  function wrapped(...args) {
    if (pending) {
      // Throwing does not consume the warning. A later call can retry.
      if (enabled("throwDeprecation")) throw new Error(message);
      const reporter = globalThis.console;
      const useTrace =
        enabled("traceDeprecation") && typeof reporter?.trace === "function";
      pending = false;
      if (useTrace) reporter.trace(message);
      else reporter?.warn?.(message);
    }
    if (new.target)
      return Reflect.construct(
        target,
        args,
        new.target === wrapped ? target : new.target,
      );
    return Reflect.apply(target, this, args);
  }
  if (target.prototype) wrapped.prototype = target.prototype;
  return wrapped;
};
