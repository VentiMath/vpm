"use strict";
const { cursorHost } = require("./cursor-host.cjs");
const assert = require("node:assert/strict");
async function main() {
  const ctx = cursorHost("dropcursor");
  try {
    for (const api of [ctx.load(ctx.subject), await ctx.esm()]) {
      for (const opts of [
        undefined,
        {},
        { color: false, width: 3, class: "example" },
      ]) {
        const plugin = api.dropCursor(opts);
        assert.deepEqual(
          Object.keys(plugin.spec),
          Object.keys(ctx.load(ctx.reference).dropCursor(opts).spec),
        );
        const handlers = new Map();
        const hooks = plugin.spec.view({
          dom: {
            ownerDocument: {},
            addEventListener: (name, fn) => handlers.set(name, fn),
            removeEventListener: (name, fn) =>
              assert.ok(handlers.get(name) === fn && handlers.delete(name)),
          },
        });
        assert.deepEqual([...handlers.keys()].sort(), [
          "dragend",
          "dragleave",
          "dragover",
          "drop",
        ]);
        hooks.destroy();
        assert.equal(handlers.size, 0);
      }
    }
  } finally {
    ctx.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
