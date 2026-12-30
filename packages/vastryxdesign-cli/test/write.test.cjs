"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"),
  os = require("node:os"),
  path = require("node:path");
const { execute } = require("vastryxdesign-cli");
const { commit, plan } = require(
  path.join(
    path.dirname(require.resolve("vastryxdesign-cli/package.json")),
    "files.cjs",
  ),
);
function workspace(t) {
  const base = fs.mkdtempSync(path.join(os.tmpdir(), "vastryx-"));
  t.after(() => fs.rmSync(base, { recursive: true, force: true }));
  const cwd = path.join(base, "app");
  const file = (f) => path.join(cwd, f);
  const write = (f, t) => fs.writeFileSync(file(f), t);
  const read = (f) => fs.readFileSync(file(f), "utf8");
  fs.mkdirSync(file("src"), { recursive: true });
  write("package.json", '{"private":true}');
  const run = (cmd, args, opts) => execute(cmd, args, { cwd, ...opts }).data;
  const upgrade = (opts) => run("upgrade", [], { from: "0.1.2", ...opts });
  return { cwd, file, read, write, run, upgrade };
}
test("migration respects aliases, shadowing, raw text and CSS context across repeat runs", (t) => {
  const { write, read, upgrade, file } = workspace(t);
  const source = `import { Avatar as A, Table, TextArea } from "@astryxdesign/core";
import {Avatar} from "third-party";
function Other({A}) { return <A size="small"/> }
const copy = '<A size="small"/>';
const el = <><A size={'large'}/><Avatar size="small"/>
<Table tableProps={{'aria-label':'scores', id}} />
<TextArea className="editor" style={style} xstyle={css} /></>;`;
  write("src/V.tsx", source);
  const css = `/* .astryx-radio */ [id=".astryx-checkbox"] .astryx-radio-dot:not(.astryx-radio) { content: ".astryx-checkbox"; background:url(.astryx-radio); }
.astryx-radio-alt, .astryx-checkbox { }`;
  write("src/C.css", css);
  fs.chmodSync(file("src/V.tsx"), 0o640);
  const result = upgrade();
  assert.equal(result.filesChanged, 2);
  assert.equal(result.transformsApplied, 4);
  assert.equal(result.applied, false);
  assert.equal(read("src/V.tsx"), source);
  assert.equal(read("src/C.css"), css);
  upgrade({ apply: true });
  assert.equal(
    read("src/V.tsx"),
    source
      .replace("'large'", "'xl'")
      .replace(
        "tableProps={{'aria-label':'scores', id}}",
        "aria-label={'scores'} id={id}",
      )
      .replace(
        'className="editor" style={style} xstyle',
        'controlClassName="editor" controlStyle={style} controlXstyle',
      ),
  );
  assert.equal(fs.statSync(file("src/V.tsx")).mode & 0o777, 0o640);
  assert.equal(
    read("src/C.css"),
    css
      .replace(
        ".astryx-radio-dot:not(.astryx-radio)",
        ".astryx-radio-indicator-dot:not(.astryx-radio-indicator)",
      )
      .replace(".astryx-checkbox {", ".astryx-checkbox-indicator {"),
  );
  assert.equal(upgrade({ apply: true }).filesChanged, 0);
});
test("scope by starting release, source directory and named migrations", (t) => {
  const { upgrade, run, write } = workspace(t);
  const name = "rename-avatar-size-scale";
  const rules = upgrade({ list: true });
  assert.equal(rules.length, 4);
  rules[0].name = "mutated";
  assert.notEqual(upgrade({ list: true })[0].name, "mutated");
  assert.equal(upgrade({ list: true, from: "0.1.8" }).length, 2);
  write(
    "src/a.tsx",
    `import {Avatar} from "@astryxdesign/core/Avatar"; const v=<Avatar size="small"/>`,
  );
  write("src/a.css", ".astryx-radio {}");
  assert.deepEqual(upgrade({ codemod: name }).modifiedFiles, ["src/a.tsx"]);
  assert.deepEqual(upgrade({ skipCodemod: [name] }).modifiedFiles, [
    "src/a.css",
  ]);
  assert.equal(upgrade({ from: "0.7.36" }).filesChanged, 0);
  assert.equal(upgrade({ path: "." }).filesChanged, 2);
  for (const options of [
    { apply: true },
    { from: "0.1.1" },
    { from: "broken" },
    { from: "1.0.0" },
    { from: "0.1.2", path: ".." },
    { from: "0.1.2", codemod: "no" },
    { from: "0.1.2", apply: "false" },
    { list: true, apply: true },
  ])
    assert.throws(() => run("upgrade", [], options));
});
test("conflicts and invalid TSX prevent all edits", (t) => {
  const { write, read, upgrade } = workspace(t);
  const css = ".astryx-radio {}";
  write("src/a.css", css);
  for (const sample of [
    '<Table id="first" tableProps={{id: other}}/>',
    "<Table tableProps={props}/>",
    "<Table tableProps={{id}} {...props}/>",
    "<Table tableProps={{ /* keep */ id}}/>",
    "<TextInput style={x} controlStyle={y}/>",
  ]) {
    write(
      "src/b.tsx",
      'import {Table,TextInput} from "@astryxdesign/core";const el=' + sample,
    );
    assert.equal(upgrade().declinedCandidates.length, 1, sample);
    assert.throws(() => upgrade({ apply: true }), { code: "ERR_CONFLICT" });
    assert.equal(read("src/a.css"), css);
  }
  write(
    "src/b.tsx",
    'import {Avatar} from "@astryxdesign/core";const el=<Avatar size=',
  );
  assert.throws(() => upgrade({ apply: true }), { code: "ERR_PARSE" });
  assert.equal(read("src/a.css"), css);
});
test("write a page or a block, preserve edits, refuse links and out-of-project paths", (t) => {
  const { run, file, write, read } = workspace(t);
  const source = run("template", ["table"]).source;
  const copy = run("template", ["table", "src/pages"]);
  assert.ok(copy.missingPackages.includes("@astryxdesign/core"));
  assert.equal(read("src/pages/page.tsx"), source);
  write("src/pages/page.tsx", "my work");
  assert.throws(() => run("template", ["table", "src/pages"]), {
    code: "ERR_FILE_EXISTS",
  });
  assert.equal(read("src/pages/page.tsx"), "my work");
  run("template", ["table", "src/pages/page.tsx"], { overwrite: true });
  assert.equal(read("src/pages/page.tsx"), source);
  run("template", ["ButtonWithEndSlot", "src"]);
  assert.equal(
    read("src/ButtonWithEndSlot.tsx"),
    run("template", ["ButtonWithEndSlot"]).source,
  );
  fs.symlinkSync(file(".."), file("src/linked"), "dir");
  fs.symlinkSync(file("package.json"), file("src/link.tsx"));
  for (const f of [
    "src/linked/file.tsx",
    "src/link.tsx",
    "../x.tsx",
    "src/../.git/x.tsx",
    "node_modules/pkg",
    "package.json",
    "",
  ])
    assert.throws(() => run("template", ["table", f], { overwrite: true }));
  assert.equal(read("package.json"), '{"private":true}');
  assert.equal(fs.existsSync(file("../file.tsx")), false);
  assert.throws(() => run("template", ["table", "src"], { skeleton: true }));
});
test("protect user themes, reject invalid slugs and avoid overwriting another project file", (t) => {
  const { read, write, run } = workspace(t);
  assert.throws(() => run("theme", ["template"], { name: "../x" }));
  assert.equal(run("theme", ["template"], { name: "club-dark" }).written, true);
  assert.match(read("theme.template.ts"), /export const clubDarkTheme/);
  write("theme.template.ts", "manual");
  assert.equal(run("theme", ["template"]).written, false);
  assert.throws(() => run("theme", ["template"], { overwrite: true }));
  assert.equal(read("theme.template.ts"), "manual");
});
test("stage files as a batch, catch intervening edits, roll back a late write failure", (t) => {
  const { cwd, file, read, write } = workspace(t);
  write("src/a", "a");
  write("src/b", "b");
  const batch = [
    plan(cwd, "src/a", "updated", true),
    plan(cwd, "src/c", "new"),
    plan(cwd, "src/b", "updated", true),
  ];
  write("src/b", "newer");
  assert.throws(() => commit(cwd, batch), { code: "ERR_CONFLICT" });
  assert.equal(read("src/a"), "a");
  assert.equal(read("src/b"), "newer");
  write("src/b", "b");
  const rename = fs.renameSync;
  try {
    fs.renameSync = (src, dest) => {
      if (dest === file("src/b")) throw Error("simulated failure");
      return rename(src, dest);
    };
    assert.throws(() => commit(cwd, batch), /simulated failure/);
  } finally {
    fs.renameSync = rename;
  }
  assert.deepEqual(fs.readdirSync(file("src")).sort(), ["a", "b"]);
  assert.equal(read("src/a"), "a");
  assert.equal(read("src/b"), "b");
});
