"use strict";
const { stage, pkg, original, pinned } = require("./host.cjs");
const { createRequire } = require("node:module"),
  path = require("node:path");
const { build } = require("esbuild");
const { compare } = require("./browser.cjs");
const assert = require("node:assert/strict");
async function contract(name, symbol, inspect, tiers = ["app", "current"]) {
  for (const tier of process.argv[2] ? [process.argv[2]] : tiers) {
    const ctx = stage(tier, [name], process.env.VPM_INSTALL);
    try {
      const ref = createRequire(path.join(pinned(tier), "package.json"))(
        original(name),
      );
      const inspectPackage = (api) =>
        inspect(ctx.load, symbol ? api.default : api, tier);
      const expected = inspectPackage(ref);
      for (const candidate of [ctx.load(pkg(name)), await ctx.esm(name)]) {
        if (symbol) assert.equal(candidate.default, candidate[symbol]);
        assert.deepEqual(inspectPackage(candidate), expected);
      }
      console.log(tier, name, "ESM and CommonJS matched on the same host");
    } finally {
      ctx.close();
    }
  }
}
function browser(
  name,
  program,
  observe,
  companions = {},
  tiers,
  namespace = false,
) {
  const extensions = [name, ...Object.keys(companions)];
  return compare(
    extensions,
    async (instance, root, names, candidate, tier) => {
      const peers = Object.entries(companions)
        .map(
          ([peer, symbol]) =>
            `import ${symbol} from "${candidate ? pkg(peer) : original(peer)}";`,
        )
        .join("\n");
      const contents =
        peers +
        "\n" +
        (namespace ? 'import * as Subject from "' : 'import Subject from "') +
        (candidate ? pkg(name) : original(name)) +
        '";\n' +
        'import {Editor,getMarkRange} from "@tiptap/core";\nimport StarterKit from "@tiptap/starter-kit";\n' +
        "const kit=StarterKit.configure({link:false});\n" +
        program;
      const result = await build({
        stdin: { contents, resolveDir: root },
        bundle: true,
        write: false,
        platform: "browser",
        format: "iife",
      });
      const page = await instance.newPage();
      const errors = [];
      page.on("pageerror", (e) => errors.push(e.message));
      try {
        await page.setContent("<!doctype html><nav></nav><main></main>");
        await page.addScriptTag({ content: result.outputFiles[0].text });
        assert.deepEqual(errors, []);
        const rows = await observe(page, tier, candidate);
        await page.evaluate(() => editor.destroy());
        assert.deepEqual(errors, []);
        return rows;
      } finally {
        await page.close();
      }
    },
    tiers,
  );
}
function fail(e) {
  console.error(e);
  process.exitCode = 1;
}
module.exports = { browser, contract, fail };
