"use strict";
const assert = require("node:assert/strict");
const {
  cursorHost,
  source,
} = require("../../../scripts/tiptap-marks-conformance/cursor-host.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const host = cursorHost("dropcursor");
const options = { color: "currentColor", width: 1 };
run({
  root: source("dropcursor"),
  upstream: host.reference,
  vpm: host.subject,
  cleanup: host.close,
  files: [
    "index.cjs",
    "dropcursor.cjs",
    "PROVENANCE.json",
    "package.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/cursor-host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
  cases: [
    {
      name: "Create the drop plugin",
      make(line) {
        const { dropCursor } = host.load(line);
        return () => dropCursor(options);
      },
      validate(plugin) {
        assert.equal(typeof plugin.spec.view, "function");
      },
    },
    {
      name: "Attach and remove drag handlers",
      make(line) {
        const plugin = host.load(line).dropCursor(options);
        const listeners = new Map();
        const view = {
          dom: {
            addEventListener: (type, fn) => listeners.set(type, fn),
            removeEventListener: (type, fn) => {
              if (listeners.get(type) === fn) listeners.delete(type);
            },
          },
        };
        return () => {
          const ref = plugin.spec.view(view);
          const n = listeners.size;
          ref.destroy();
          return n * 10 + listeners.size;
        };
      },
      validate(n) {
        assert.equal(n, 40);
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
