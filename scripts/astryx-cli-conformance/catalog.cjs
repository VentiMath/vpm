"use strict";
// Extract documentation from the public JSON interface only. Never load
// templates as modules or include their executable source in the package.
const { execFile } = require("node:child_process");
const { promisify } = require("node:util");
const { join, resolve } = require("node:path");
const { createHash } = require("node:crypto");
const fs = require("node:fs");
const assert = require("node:assert/strict");
const { brotliCompressSync, constants } = require("node:zlib");
const dest = resolve(__dirname, "../../packages/vastryxdesign-cli");
const cli = join(
  __dirname,
  "node_modules/@astryxdesign/cli/clients/cli/bin/astryx.mjs",
);
const cache = process.env.ASTRYX_DATA_CACHE;
async function read(...args) {
  const digest = createHash("sha256")
    .update(JSON.stringify(["0.7.36", ...args]))
    .digest("hex");
  const file = cache && join(cache, digest + ".json");
  if (file && fs.existsSync(file)) return JSON.parse(fs.readFileSync(file));
  const { stdout } = await promisify(execFile)(
    process.execPath,
    [cli, "--json", ...args],
    { cwd: __dirname, maxBuffer: 16 << 20, timeout: 30000 },
  );
  const { type, data, apiVersion } = JSON.parse(stdout);
  assert.equal(apiVersion, 1);
  const record = { type, data };
  if (file) fs.writeFileSync(file, JSON.stringify(record));
  return record;
}
async function collect(items, work) {
  const ordered = [],
    queue = items.entries();
  await Promise.all(
    Array.from({ length: 3 }, async () => {
      for (const [i, key] of queue) {
        ordered[i] = await work(key);
        if (i % 100 === 99) console.log(i + 1, "of", items.length);
      }
    }),
  );
  return ordered;
}
async function main() {
  const lists = {},
    hashes = {};
  function save(section, value) {
    const raw = Buffer.from(JSON.stringify(value));
    assert(
      !raw.includes(Buffer.from(process.cwd())) &&
        !raw.includes(Buffer.from(__dirname)),
    );
    hashes[section] = createHash("sha256").update(raw).digest("hex");
    console.log(section, raw.length, hashes[section]);
    if (process.argv.includes("--write"))
      fs.writeFileSync(
        join(dest, section + ".br"),
        brotliCompressSync(raw, {
          params: { [constants.BROTLI_PARAM_QUALITY]: 7 },
        }),
      );
  }
  const components = (await read("component")).data;
  const names = Object.values(components.components)
    .flat()
    .map((x) => x.name);
  const details = [];
  for (let i = 0; i < names.length; i += 40) {
    const result = await read("component", ...names.slice(i, i + 40));
    for (const row of result.data.results) {
      assert.equal(row.status, "found", row.selector);
      details.push(row.result.data);
    }
  }
  assert.equal(details.length, 180);
  lists.components = components;
  lists.summary = details.map(({ name, keywords, usage, group, category }) => ({
    name,
    keywords,
    description: usage?.description,
    group,
    category,
  }));
  save("components", details);
  lists.hooks = (await read("hook")).data;
  const hooks = await collect(
    Object.values(lists.hooks.components).flat(),
    async (name) => (await read("hook", name)).data,
  );
  lists.hookSummary = hooks.map(({ name, keywords, usage, group }) => ({
    name,
    keywords,
    description: usage?.description,
    group,
  }));
  save("hooks", hooks);
  lists.docs = (await read("docs")).data;
  const routes = [
    ...new Set([
      ...lists.docs.map((x) => x.topic),
      "tokens",
      "styling",
      "migration",
    ]),
  ];
  for (const ns of ["tokens", "migration", "styling"]) {
    const topic = await read("docs", ns);
    for (const slot of topic.data.slots)
      for (const child of slot.children)
        if (!routes.includes(child.route)) routes.push(child.route);
  }
  const docs = await collect(routes, async (name) => [
    name,
    await read("docs", name),
  ]);
  lists.routes = docs.map(([name, { data }]) => ({
    name,
    description: data.summary || data.description || data.title,
  }));
  save("topics", Object.fromEntries(docs));
  lists.templates = (await read("template")).data;
  assert.equal(lists.templates.length, 809);
  // The discovery group is not necessarily the import path. Include public
  // re-exports such as Heading from Text, without evaluating any UI code.
  const { parse } = require("../../packages/vbabel-parser");
  const core = join(__dirname, "node_modules/@astryxdesign/core");
  lists.imports = {};
  for (const item of details) lists.imports[item.name] = [item.import];
  for (const [key, entry] of Object.entries(
    require(join(core, "package.json")).exports,
  )) {
    if (!/^\.\/[A-Z]/.test(key) || !entry.default?.endsWith(".js")) continue;
    const source = fs.readFileSync(join(core, entry.default), "utf8");
    for (const statement of parse(source, { sourceType: "module" }).program
      .body) {
      if (statement.type !== "ExportNamedDeclaration") continue;
      for (const spec of statement.specifiers || []) {
        const paths = lists.imports[spec.exported.name],
          route = "@astryxdesign/core" + key.slice(1);
        if (Array.isArray(paths) && !paths.includes(route)) paths.push(route);
      }
    }
  }
  save("catalog", lists);
  const layouts = await collect(lists.templates, async (item) => {
    const { type, data } = await read("template", item.id, "--skeleton");
    assert.equal(type, "template.skeleton");
    assert.equal(data.template, item.id);
    assert(!Object.hasOwn(data, "source"));
    return [item.id, data];
  });
  save("layouts", Object.fromEntries(layouts));
  const checks = join(__dirname, "catalog-sha256.json");
  if (process.argv.includes("--write"))
    fs.writeFileSync(checks, JSON.stringify(hashes, null, 2) + "\n");
  else assert.deepEqual(hashes, require(checks));
}
main().catch((e) => {
  console.error(
    e.message.slice(0, 650),
    e.stdout?.slice(0, 400),
    e.stack?.slice(-500),
  );
  process.exitCode = 1;
});
