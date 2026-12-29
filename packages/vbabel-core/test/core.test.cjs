"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict"),
  fs = require("node:fs"),
  path = require("node:path"),
  os = require("node:os");
const b = require("vbabel-core");
const config = { configFile: false, babelrc: false };
test("state, hooks, caller and metadata are confined to the current pass", () => {
  const events = [];
  const plugin = (api, options) => {
    api.assertVersion(8);
    api.assertVersion("^8.1.0");
    assert.equal(
      api.caller((c) => c.name),
      "test",
    );
    assert.ok(api.env("test"));
    assert.equal(api.assumption("constantSuper"), true);
    assert.equal(api.targets().node, "24.0.0");
    api.addExternalDependency("/virtual/file");
    return {
      pre() {
        this.set("refs", 0);
        events.push("pre");
      },
      visitor: {
        ReferencedIdentifier(p, state) {
          assert.equal(this, state);
          this.set("refs", this.get("refs") + 1);
          if (p.node.name === "x") p.node.name = options.target;
        },
      },
      post(file) {
        file.metadata.refs = this.get("refs");
        events.push("post");
      },
    };
  };
  const opts = {
    ...config,
    envName: "test",
    caller: { name: "test" },
    targets: { node: "24" },
    assumptions: { constantSuper: true },
    plugins: [[plugin, { target: "score" }]],
  };
  const loaded = b.loadOptionsSync(opts);
  for (const count of [1, 2]) {
    const out = b.transformSync(count === 1 ? "use(x)" : "use(x,x)", loaded);
    assert.match(out.code, /use\(score/);
    assert.equal(out.metadata.refs, count + 1);
    assert.ok(out.externalDependencies.has("/virtual/file"));
  }
  assert.deepEqual(events, ["pre", "post", "pre", "post"]);
});
test("apply overrides, ignore and only before building plugins", () => {
  const only = [/\.tsx$/],
    ignore = [/skip/];
  const opts = {
    ...config,
    only,
    ignore,
    overrides: [
      { test: /\.tsx$/, parserOpts: { plugins: ["typescript", "jsx"] } },
    ],
  };
  for (const filename of ["skip.tsx", "main.js"])
    assert.equal(b.transformSync("?", { ...opts, filename }), null);
  assert.equal(
    b.parseSync("const view: T = <Card/>", { ...opts, filename: "ok.tsx" })
      .program.body[0].type,
    "VariableDeclaration",
  );
});
test("presets run in reverse order, plugin visitors run first", () => {
  const calls = [];
  const record = (x) => () => ({
    visitor: {
      Identifier() {
        calls.push(x);
      },
    },
  });
  const item = b.createConfigItemSync(record(1));
  b.transformSync("total", {
    ...config,
    plugins: [item],
    presets: [
      () => ({ plugins: [record(3)] }),
      () => ({ plugins: [record(2)] }),
    ],
  });
  assert.deepEqual(calls, [1, 2, 3]);
});
test("a precompiled tree is cloned unless explicitly shared", () => {
  const ast = b.parseSync("let before=1", config);
  const visitor = {
    Identifier(p) {
      p.node.name = "after";
    },
  };
  const opts = { ...config, ast: true, plugins: [{ visitor }] };
  assert.match(b.transformFromAstSync(ast, "", opts).code, /after/);
  assert.equal(ast.program.body[0].declarations[0].id.name, "before");
  b.transformFromAstSync(ast.program, "", { ...opts, cloneInputAst: false });
  assert.equal(ast.program.body[0].declarations[0].id.name, "after");
});
test("async hooks are awaited in sequence and rejected by sync transforms", async () => {
  const plugin = () => ({
    async pre(file) {
      await Promise.resolve();
      file.set("answer", 42);
    },
    visitor: {
      NumericLiteral(p) {
        p.node.value = this.file.get("answer");
      },
    },
  });
  const opts = { ...config, plugins: [plugin] };
  assert.throws(() => b.transformSync("1", opts), /async/);
  assert.equal((await b.transformAsync("1", opts)).code, "42;");
  assert.equal(
    await new Promise((resolve, reject) =>
      b.transform("1", opts, (err, r) => (err ? reject(err) : resolve(r.code))),
    ),
    "42;",
  );
});
test("file transform embeds the same source in both maps", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-core-"));
  try {
    const filename = path.join(dir, "field.js"),
      text = "export const answer = 7;";
    fs.writeFileSync(filename, text);
    const out = await b.transformFileAsync(filename, {
      ...config,
      sourceMaps: "both",
    });
    assert.deepEqual(out.map.sources, ["field.js"]);
    assert.deepEqual(out.map.sourcesContent, [text]);
    assert.deepEqual(
      JSON.parse(Buffer.from(out.code.split("base64,")[1], "base64")),
      JSON.parse(JSON.stringify(out.map)),
    );
    assert.equal(
      b.transformFileSync(filename, { ...config, code: false, ast: true }).ast
        .type,
      "File",
    );
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
test("preserve directives when prepending declarations and deduplicate helpers", () => {
  const plugin = ({ types: t }) => ({
    visitor: {
      Program(p) {
        assert.equal(
          this.addHelper("defineProperty").name,
          this.addHelper("defineProperty").name,
        );
        assert.equal(this.availableHelper("missing"), false);
        p.unshiftContainer("body", t.expressionStatement(t.numericLiteral(1)));
      },
    },
  });
  const out = b.transformSync('"use client";const x=1', {
    ...config,
    plugins: [plugin],
  });
  assert.match(out.code, /^"use client";/);
  assert.equal(out.code.match(/function _defineProperty/g).length, 1);
});
test("a registry helper works after generation and has no ambient dependencies", () => {
  const code = b.buildExternalHelpers(
    ["classPrivateFieldGet2", "classPrivateFieldInitSpec"],
    "var",
  );
  const h = Function(code + ";return babelHelpers")(),
    o = {},
    store = new WeakMap();
  h.classPrivateFieldInitSpec(o, store, 7);
  assert.equal(h.classPrivateFieldGet2(store, o), 7);
  assert.throws(() => h.classPrivateFieldGet2(store, {}), TypeError);
});
test("reject unsupported filesystem config, unsupported versions and parse failures", () => {
  assert.throws(() => b.transformSync("a", { configFile: true }), /config/);
  assert.throws(
    () => b.transformSync("a", { plugins: [(api) => api.assertVersion(9)] }),
    { code: "BABEL_VERSION_UNSUPPORTED" },
  );
  assert.throws(
    () => b.transformSync("let = ?", { filename: "broken.js" }),
    (e) => e.code === "BABEL_PARSE_ERROR" && e.message.includes("broken.js"),
  );
  assert.throws(
    () =>
      b.transformSync("bad", {
        plugins: [
          {
            visitor: {
              Identifier(p) {
                throw p.buildCodeFrameError("invalid name");
              },
            },
          },
        ],
      }),
    /invalid name/,
  );
});
test("ESM and CJS expose the same entry points", async () => {
  const mod = await import("vbabel-core");
  assert.equal(mod.transformSync, b.transformSync);
  const node = b.template.statement("const NAME=VALUE;")({
    NAME: b.types.identifier("n"),
    VALUE: b.types.numericLiteral(3),
  });
  assert.match(mod.generate(node).code, /n = 3/);
});
