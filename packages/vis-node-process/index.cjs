"use strict";
function isNodeProcess() {
  const runtime = globalThis.process;
  return (
    Boolean(runtime?.versions?.node) &&
    (!runtime.type || runtime.type === "browser")
  );
}
module.exports = { isNodeProcess };
