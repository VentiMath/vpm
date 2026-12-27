"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path"),
  os = require("node:os");
const { execFileSync } = require("node:child_process");
const api = require("vionic-utils-terminal");
test("named and default imports expose the same CLI helpers", async () => {
  const entry = await import("vionic-utils-terminal");
  assert.equal(entry.default, api);
  for (const name of Object.keys(api)) assert.equal(entry[name], api[name]);
});
test("target labels align by visible columns, including new emoji and ANSI", () => {
  const rows = Object.freeze([
    Object.freeze(["\x1b[32m測試\x1b[0m", "35"]),
    Object.freeze(["A🫠", "36"]),
    Object.freeze(["E\u0301", "37"]),
  ]);
  const lines = api
    .columnar(rows, { headers: ["Name", "API"], vsep: " " })
    .split("\n");
  assert.deepEqual(
    lines.map((s) => api.stripAnsi(s)),
    ["Name   API", "----------", "測試   35", "A🫠    36", "E\u0301      37"],
  );
  assert.equal(api.sliceAnsi("a測試", 1, 3), "測");
  assert.equal(api.indent(), "    ");
  assert.deepEqual(api.generateFillSpaceStringList(["abc", "中"], 4, "."), [
    ".",
    "..",
  ]);
});
test("tables honor empty separators, no rows and absent values", () => {
  assert.equal(api.columnar([], { headers: ["Name"] }), "");
  assert.equal(
    api.columnar([["x", "y"]], { headers: ["AAA", "B"], vsep: "", hsep: "" }),
    "AAA B\nx   y",
  );
  assert.equal(
    api.columnar([["only"]], { headers: ["Name", "id"], hsep: "" }),
    "Name | id\nonly | ",
  );
});
test("log wrapping reserves the tag and suffix and preserves hard breaks", () => {
  assert.equal(
    api.wordWrap("ab cd ef\ngh", { width: 8, append: "..", indentation: 2 }),
    "ab..\n  cd..\n  ef..\n  gh",
  );
  assert.equal(api.wordWrap("longdeviceid a", { width: 6 }), "longdeviceid\na");
  assert.equal(api.wordWrap("A\nB", { indentation: 4 }), "A\n    B");
});
test("paths resolve exactly, including a sibling with the same prefix", () => {
  assert.equal(api.prettyPath(process.cwd()), ".");
  assert.equal(api.prettyPath("dist"), "." + path.sep + "dist");
  assert.equal(api.expandPath("~/dist"), path.join(os.homedir(), "dist"));
  for (const file of [
    process.cwd() + "2",
    path.join(process.cwd() + "2", "dist"),
    path.join(process.cwd(), "dir", "nested", "web"),
    path.join(process.cwd(), "..files", "a"),
    path.join(process.cwd(), "../abc"),
    os.homedir() + "s",
    path.join(os.homedir(), "dist"),
  ])
    assert.equal(api.expandPath(api.prettyPath(file)), file);
});
test("erase and cursor output restore visibility and leave redirected logs clean", () => {
  const { Cursor, EscapeCode: E } = api,
    prev = Cursor.stream;
  const out = [];
  try {
    Cursor.stream = {
      isTTY: false,
      write(s) {
        out.push(s);
      },
    };
    Cursor.show();
    Cursor.hide();
    assert.deepEqual(out, []);
    Cursor.stream.isTTY = true;
    Cursor.toggle();
    Cursor.toggle();
    assert.deepEqual(out, ["\x1b[?25l", "\x1b[?25h"]);
    assert.equal(E.eraseLines(2), "\x1b[2K\x1b[1A\x1b[2K\x1b[G");
  } finally {
    Cursor.stream = prev;
  }
});
function child(script, env = {}) {
  const file = JSON.stringify(require.resolve("vionic-utils-terminal"));
  return execFileSync(process.execPath, ["-e", script.replace("LIB", file)], {
    encoding: "utf8",
    env: { ...process.env, ...env },
    timeout: 10000,
  });
}
test("restore cursor exactly once if the CLI exits while drawing", () => {
  const out = child(
    "const {Cursor}=require(LIB);Cursor.stream={isTTY:true,write:s=>process.stdout.write(s)};Cursor.hide();Cursor.hide();",
  );
  assert.equal(out, "\x1b[?25l\x1b[?25l\x1b[?25h");
});
test("CI detection and width constraints work without an interactive terminal", () => {
  for (const cols of [42, 98, 200]) {
    const out = child(
      'Object.defineProperty(process.stdout,"columns",{value:' +
        cols +
        "});const t=require(LIB);process.stdout.write(JSON.stringify([t.TTY_WIDTH,t.TERMINAL_INFO.ci,t.TERMINAL_INFO.tty]))",
      { GITHUB_ACTIONS: "true" },
    );
    assert.deepEqual(JSON.parse(out), [
      Math.min(120, Math.max(cols, 80)),
      true,
      false,
    ]);
  }
});

test("paths from a filesystem root keep the first component", () => {
  const out = child(
    'const p=require("node:path"),t=require(LIB);process.chdir(p.parse(process.cwd()).root);process.stdout.write(t.prettyPath("apps/mobile/www"))',
  );
  assert.equal(out, "." + path.sep + path.join("apps", "mobile", "www"));
});
