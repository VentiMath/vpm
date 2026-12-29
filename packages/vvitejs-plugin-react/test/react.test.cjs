"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const react = require("vvitejs-plugin-react");
const file = path.resolve("src", "Score.tsx"),
  source = 'function Score() {}\n$RefreshReg$(Score, "Score");';
function setup(opts = {}, command = "serve", hmr = true, isProduction = false) {
  const [plugin, post] = react(opts);
  const config = plugin.config({ server: { hmr } }, { command });
  plugin.configResolved({
    ...config,
    base: "/quiz/",
    root: process.cwd(),
    server: { hmr },
    isProduction,
  });
  return { plugin, post, config };
}
test("public entry points and application JSX options", async () => {
  const { default: esm } = await import("vvitejs-plugin-react");
  assert.equal(esm, react);
  const { config } = setup({
    jsxImportSource: "vemotion-react",
    refreshInclude: ["src/**", /extra/],
    refreshExclude: /test/,
  });
  assert.deepEqual(config.oxc.jsx, {
    runtime: "automatic",
    importSource: "vemotion-react",
    refresh: true,
  });
  assert.deepEqual(config.oxc.jsxRefreshInclude, ["src/**{?*,}", /extra/]);
  assert.deepEqual(config.oxc.jsxRefreshExclude, /test/);
  assert.deepEqual(config.optimizeDeps.include, [
    "react",
    "react-dom",
    "vemotion-react/jsx-dev-runtime",
    "vemotion-react/jsx-runtime",
  ]);
  assert.equal(
    setup({ jsxRuntime: "classic" }).config.oxc.jsx.runtime,
    "classic",
  );
});
test("reject unsupported transforms and invalid options", () => {
  for (const opts of [
    { jsxRuntime: "next" },
    { compiler: {} },
    { babel: {} },
    { reactRefreshHost: "https://other.invalid" },
    { refreshInclude: 42 },
  ])
    assert.throws(() => react(opts), TypeError);
});
test("builds, disabled HMR, and production have neither a preamble nor a boundary", () => {
  for (const { plugin, post, config } of [
    setup({}, "build"),
    setup({}, "serve", false),
    setup({}, "serve", true, true),
  ]) {
    assert.equal(config.oxc.jsx.refresh, false);
    assert.equal(plugin.transformIndexHtml.handler(), undefined);
    assert.equal(post.transform(source, file), undefined);
    assert.equal(
      plugin.load(plugin.resolveId("vvitejs-plugin-react/preamble")),
      "export {};",
    );
    assert.equal(plugin.resolveId("/@react-refresh"), undefined);
  }
});
test("preamble follows the base and the virtual import points to the same runtime", () => {
  const { plugin } = setup();
  assert.equal(
    plugin.transformIndexHtml.handler()[0].children,
    'import "/quiz/@react-refresh";',
  );
  assert.equal(
    plugin.load(plugin.resolveId("vvitejs-plugin-react/preamble")),
    'import "/@react-refresh";',
  );
  assert.match(
    plugin.load(plugin.resolveId("/@react-refresh")),
    /function register/,
  );
});
test("attach to generated calls only and avoid collisions and server modules", () => {
  const { post } = setup();
  for (const code of [
    'const x = "$RefreshReg$(Foo)";',
    "// $RefreshSig$()",
    "export const x = 1",
  ])
    assert.equal(post.transform(code, file), undefined);
  assert.equal(post.transform(source, file, { ssr: true }), undefined);
  assert.equal(
    post.transform.call(
      { environment: { config: { consumer: "server" } } },
      source,
      file,
    ),
    undefined,
  );
  assert.equal(post.transform(source, "\0generated"), undefined);
  const input = "// @refresh reset\nconst __vpmReact = 1;\n" + source;
  const { code } = post.transform(input, file);
  assert.ok(code.startsWith(input));
  assert.match(code, /__vpmReact_\.signature\(true\)/);
  assert.match(code, /"src\/Score\.tsx"/);
  assert.match(
    post.transform("var _s = $RefreshSig$();", file).code,
    /import\.meta\.hot\.accept/,
  );
});
let count = 0;
async function runtime() {
  const text = setup().plugin.load("/@react-refresh");
  const mod = await import(
    "data:text/javascript;base64," +
      Buffer.from(text + "\n// test " + ++count).toString("base64")
  );
  let commits = 0,
    lookup;
  const rendered = [],
    root = { current: { memoizedState: { element: {} } } };
  const host = {
    __REACT_DEVTOOLS_GLOBAL_HOOK__: {
      inject() {
        return 9;
      },
      onCommitFiberRoot() {
        commits++;
      },
    },
  };
  mod.install(host);
  mod.install(host);
  const hook = host.__REACT_DEVTOOLS_GLOBAL_HOOK__;
  const id = hook.inject({
    scheduleRefresh(r, batch) {
      assert.equal(r, root);
      rendered.push(batch);
    },
    setRefreshHandler(fn) {
      lookup = fn;
    },
  });
  assert.equal(id, 9);
  hook.onCommitFiberRoot(id, root);
  assert.equal(commits, 1);
  return {
    mod,
    rendered,
    lookup: (type) => lookup(type),
    unmount() {
      root.current.memoizedState = null;
      hook.onCommitFiberRoot(id, root);
    },
  };
}
test("stable families batch one refresh, chain DevTools and forget unmounted roots", async () => {
  const { mod, rendered, lookup, unmount } = await runtime();
  const a = { Score: function Score() {}, label: "Quiz" },
    b = { ...a, Score: function Score() {} };
  mod.exportsFor("file", a);
  assert.equal(mod.accept("file", a, b), true);
  assert.equal(mod.accept("file", b, b), true);
  await Promise.resolve();
  assert.equal(rendered.length, 1);
  assert.equal(rendered[0].updatedFamilies.size, 1);
  assert.equal(lookup(a.Score).current, b.Score);
  unmount();
  assert.ok(mod.accept("file", b, a));
  await Promise.resolve();
  assert.equal(rendered.length, 1);
});
test("changed, removed or new non-component exports invalidate", async () => {
  const { mod } = await runtime();
  const a = { Score() {}, value: 2 };
  for (const next of [
    { Score() {} },
    { ...a, value: 3 },
    { ...a, added: null },
    { ...a, Score: 0 },
    { Score() {}, other: 2 },
  ]) {
    assert.equal(mod.accept("file", a, next), false);
  }
});
test("custom hook edits, explicit resets and class replacements remount", async () => {
  const { mod, rendered } = await runtime();
  function make(key, force = false) {
    function useScore() {}
    function Score() {}
    mod.signature()(useScore, key);
    const sig = mod.signature(force);
    sig(Score, "outer", false, () => [useScore]);
    sig();
    return { Score };
  }
  const a = make("a"),
    b = make("b"),
    c = make("b", true);
  for (const pair of [
    [a, b],
    [b, c],
  ]) {
    mod.exportsFor("f", pair[0]);
    assert.ok(mod.accept("f", ...pair));
    await Promise.resolve();
    assert.equal(rendered.at(-1).staleFamilies.size, 1);
  }
  const klass = () => {
    class Page {}
    Page.prototype.isReactComponent = {};
    return { Page };
  };
  const before = klass();
  mod.exportsFor("cls", before);
  assert.ok(mod.accept("cls", before, klass()));
  await Promise.resolve();
  assert.equal(rendered.at(-1).staleFamilies.size, 1);
});
test("memo and forwardRef refresh the wrapped implementation", async () => {
  const { mod, rendered, lookup } = await runtime();
  const wrap = () => ({
    Score: {
      $$typeof: Symbol.for("react.memo"),
      type: {
        $$typeof: Symbol.for("react.forward_ref"),
        render: function Score() {},
      },
    },
  });
  const a = wrap(),
    b = wrap();
  mod.exportsFor("f", a);
  assert.ok(mod.accept("f", a, b));
  await Promise.resolve();
  assert.equal(rendered[0].updatedFamilies.size, 3);
  assert.equal(lookup(a.Score.type.render).current, b.Score.type.render);
});
