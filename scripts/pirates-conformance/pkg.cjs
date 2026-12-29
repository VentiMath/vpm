"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { candidate, rebind } = require("../native-run-conformance/fixture.cjs");
const original = require("pkg-dir");
const subject = candidate("vpkg-dir");
const cache = require("find-cache-dir");
const withVpm = rebind(require.resolve("find-cache-dir"), {
  "pkg-dir": subject,
});
const workspace = require("./roots.cjs");

async function main() {
  const { root, app, nested, dispose } = workspace();
  try {
    let checks = 0;
    async function compare(start, expected) {
      const input = { name: "@babel/register", cwd: start };
      const answer = await original(start);
      assert.equal(original.sync(start), answer);
      if (expected !== undefined) assert.equal(answer, expected);
      assert.equal(subject.sync(start), answer);
      assert.equal(await subject(start), answer);
      assert.equal(withVpm(input), cache(input));
      checks++;
    }
    await compare(path.parse(root).root);
    await compare(root, root);
    const entry = path.join(nested, "build.cts");
    fs.writeFileSync(entry, "");
    await compare(entry, app);
    for (let i = 0; i < 12; i++) {
      const dir = path.join(app, "extra folder " + i, "β");
      fs.mkdirSync(dir, { recursive: true });
      const filename = path.join(dir, "package.json");
      let start = dir;
      for (let j = 0; j < i; j++) start = path.join(start, "child");
      await compare(start, app);
      fs.writeFileSync(filename, "{}");
      await compare(start, dir);
      await compare(path.relative(process.cwd(), start), dir);
      fs.unlinkSync(filename);
      await compare(start, app);
    }
    fs.mkdirSync(path.join(nested, "package.json"));
    assert.equal(original.sync(nested), nested);
    assert.equal(await original(nested), nested);
    assert.equal(subject.sync(nested), app);
    assert.equal(await subject(nested), app);
    assert.equal(
      withVpm({ name: "@babel/register", cwd: nested }),
      path.join(app, "node_modules", ".cache", "@babel", "register"),
    );
    console.log(
      checks,
      "sync, async and unchanged cache caller comparisons plus the directory regression passed",
    );
  } finally {
    dispose();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
