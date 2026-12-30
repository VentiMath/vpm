"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { query, version } = require("vastryxdesign-cli");
const fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
test("guard lookups cover components, hooks, tokens and semantic colors", () => {
  assert.equal(version, "0.7.36");
  const button = query("component", ["Button"]);
  assert.equal(button.data.import, "@astryxdesign/core/Button");
  assert.ok(button.data.props.some((p) => p.name === "label" && p.required));
  button.data.props.length = 0;
  assert.ok(query("component", ["Button"], { props: true }).data.length);
  assert.equal(query("component", ["Stack", "Table"]).data.count, 2);
  assert.equal(query("hook", ["useImperativeAlertDialog"]).type, "hook.detail");
  const tokens = query("docs", ["tokens"]).data;
  for (const item of tokens.slots.flatMap((s) => s.children))
    assert.ok(query("docs", [item.route]).data.title);
  assert.equal(query("docs", ["color", "overview"]).data.sections.length, 1);
  assert.equal(query("theme").data.title, query("docs", ["theme"]).data.title);
});
test("build suggests a real starting point and all recipes are addressable", () => {
  const plan = query("build", ["contest results table"]).data;
  assert.equal(plan.start.name, "table");
  assert.ok(plan.domain.some((x) => x.name === "Table"));
  assert.equal(query("build").type, "build.help");
  const templates = query("template").data;
  assert.equal(new Set(templates.map((t) => t.id)).size, 809);
  for (const item of templates) {
    const answer = query("template", [item.id], { type: item.type }).data;
    assert.equal(answer.template, item.id);
    assert.equal(typeof answer.skeleton, "string");
    assert.ok(!Object.hasOwn(answer, "source"));
  }
  assert.throws(
    () => query("template", ["dashboard"], { type: "block" }),
    /Unknown/,
  );
  assert.throws(
    () => query("template", ["dashboard", "src/App.tsx"]),
    /read-only/,
  );
});
test("search is deterministic and empty results do not invent components", () => {
  const one = query("search", ["table"], { limit: 1 });
  assert.equal(one.data.results.length, 1);
  assert.equal(one.data.results[0].name, "Table");
  assert.equal(
    query("search", ["useImperativeAlertDialog"]).data.results[0].domain,
    "hook",
  );
  assert.equal(query("build", ["zzzzzzzqvio"]).data.start, null);
  assert.throws(() => query("search", ["x"], { limit: 101 }), RangeError);
  assert.throws(() => query("search", [" "]), RangeError);
  assert.throws(() => query("component", Array(101).fill("Text")), RangeError);
  for (const key of [
    "__proto__",
    "constructor",
    "../package.json",
    "toString",
  ]) {
    for (const command of ["docs", "component", "template", "hook"])
      assert.throws(() => query(command, [key]), RangeError);
  }
});
test("project checks respect aliases, theme declarations and public re-exports without running code", (t) => {
  const cwd = fs.mkdtempSync(path.join(os.tmpdir(), "vastryxdesign-cli-"));
  t.after(() => fs.rmSync(cwd, { recursive: true, force: true }));
  fs.writeFileSync(
    path.join(cwd, "package.json"),
    JSON.stringify({
      dependencies: {
        "@astryxdesign/core": "^0.7.36",
        "@astryxdesign/theme-neutral": "0.7.36",
      },
      astryx: { theme: "@astryxdesign/theme-neutral" },
    }),
  );
  fs.writeFileSync(
    path.join(cwd, "panel.tsx"),
    [
      "import {Button as Action, type ButtonProps} from '@astryxdesign/core/Button';",
      "import {HStack,VStack} from '@astryxdesign/core/Stack';",
      "import {Heading} from '@astryxdesign/core/Text';",
      "import type {Table} from '@astryxdesign/core/Table';",
      "throw Error('never evaluate this module');",
    ].join("\n"),
  );
  const d = query("doctor", ["panel.tsx"], { cwd }).data;
  assert.deepEqual(d.warnings, []);
  assert.deepEqual(
    d.imports.map((i) => i.local),
    ["Action", "HStack", "VStack", "Heading"],
  );
  assert.equal(d.imports[3].line, 3);
  fs.writeFileSync(
    path.join(cwd, "package.json"),
    JSON.stringify({ astryx: { theme: "@missing/theme" } }),
  );
  assert.equal(query("doctor", [], { cwd }).data.warnings.length, 2);
});
