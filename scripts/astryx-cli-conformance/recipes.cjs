"use strict";
// Capture the public, redistributable design examples as inert template inputs.
// This never loads their source as JavaScript or reads CLI implementation files.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { promisify } = require("node:util");
const command = promisify(require("node:child_process").execFile);
const { brotliCompressSync, constants } = require("node:zlib");
const base = path.resolve(__dirname, "../../packages/vastryxdesign-cli");
const cli = path.join(
  __dirname,
  "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
const ref = require("./package-lock.json").packages[
  "node_modules/@astryxdesign/cli"
];
const recipes = require(base).query("template").data;
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");
async function capture({ id, type }) {
  const { stdout } = await command(
    process.execPath,
    [cli, "--json", "template", id],
    { cwd: __dirname, timeout: 30000, maxBuffer: 8 << 20 },
  );
  const { data, meta, type: output } = JSON.parse(stdout);
  assert.equal(output, "template.show");
  assert.equal(meta.answeredBy.cli, ref.version);
  assert.equal(data.template, id);
  assert.equal(data.type, type);
  assert(data.source.trim().length > 0 && !data.source.includes(__dirname));
  return [id, data];
}
async function build() {
  const records = [],
    pending = recipes.entries();
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (const [idx, item] of pending) {
        records[idx] = await capture(item);
        if (idx % 100 === 99) console.log(idx + 1, "of", recipes.length);
      }
    }),
  );
  const raw = Buffer.from(JSON.stringify(Object.fromEntries(records)));
  const output = path.join(base, "recipes.br");
  const sum = hash(raw);
  if (process.argv.includes("--write")) {
    fs.writeFileSync(
      output,
      brotliCompressSync(raw, {
        params: { [constants.BROTLI_PARAM_QUALITY]: 7 },
      }),
    );
  } else {
    assert.equal(
      sum,
      require(path.join(base, "PROVENANCE.json")).data.templatesSha256,
    );
  }
  console.log(records.length, "licensed template records", raw.length, sum);
}
build().catch((error) => {
  console.error(error.message.slice(0, 400), error.stdout?.slice(0, 200));
  process.exitCode = 1;
});
