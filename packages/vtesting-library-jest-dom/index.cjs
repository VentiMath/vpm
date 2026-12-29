"use strict";
// Bun 1.5 binds a bare expect to bun:test even when the preload installed its own runner.
const runner =
  globalThis.expect ??
  (typeof process !== "undefined" && process.versions?.bun
    ? require("bun:test").expect
    : undefined);
if (typeof runner?.extend !== "function")
  throw new Error(
    "Install an expect runner first or import vtesting-library-jest-dom/matchers and call expect.extend(matchers).",
  );
runner.extend(require("./matchers.cjs"));
