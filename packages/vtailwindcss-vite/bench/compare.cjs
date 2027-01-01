"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const fixture = "../../scripts/tailwind-build-conformance/vite/";
const upstream = "@tailwindcss/vite",
  vpm = "vtailwindcss-vite";
const assert = require("node:assert/strict");
const cleanup = [];
async function setup(line) {
  const { scene, reference, adapter, vite } =
    await import("../../../scripts/tailwind-build-conformance/vite/scene.mjs");
  const input = scene();
  cleanup.push(input.close);
  return {
    input,
    vite,
    plugin: line === upstream ? reference : await adapter(),
  };
}
function validate(text) {
  assert.ok(
    text.includes("--ink") &&
      text.includes(".mark") &&
      text.includes(".sm\\:flex") &&
      text.includes("13px") &&
      text.includes(".aspect-video") &&
      text.includes(".touch-none"),
  );
}
const cases = [
  {
    name: "Vite production CSS build",
    async: true,
    async make(line) {
      const { input, vite, plugin } = await setup(line);
      return async () => {
        const output = await vite.build(input.config(plugin));
        return output.output
          .find((asset) => asset.fileName.endsWith(".css"))
          .source.toString();
      };
    },
    validate,
  },
  {
    name: "Repeat dev transform",
    async: true,
    async make(line) {
      const { input, vite, plugin } = await setup(line);
      const server = await vite.createServer(input.config(plugin));
      cleanup.push(() => server.close());
      const id = "/sheet.css?direct";
      await server.transformRequest(id);
      const mod = await server.moduleGraph.getModuleByUrl(id);
      return async () => {
        server.moduleGraph.invalidateModule(mod);
        return (await server.transformRequest(id)).code;
      };
    },
    validate,
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    async cleanup() {
      for (const close of cleanup.reverse()) await close();
    },
    files: [
      "index.cjs",
      "index.mjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vtailwindcss-node/index.cjs",
      fixture + "package-lock.json",
      fixture + "scene.mjs",
    ],
  })
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
