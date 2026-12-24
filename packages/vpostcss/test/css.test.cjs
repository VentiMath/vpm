"use strict";
const { test } = require("node:test"),
  a = require("node:assert/strict"),
  css = require("vpostcss");
test("ESM and CommonJS share the same classes and processor", async () => {
  const esm = await import("vpostcss");
  a.equal(css, esm.default);
  a.equal(esm.parse, css.parse);
  a.ok(css().process("body{}").root instanceof esm.Root);
});
test("preserves custom tokens, comments, quoted delimiters and escaped semicolons", () => {
  const input =
    '@supports (display: grid) {\r\n.a\\:x{--x:{color:red; a:b;};content:"\\\";{}";color: red!important;}}';
  const root = css.parse(input);
  a.equal(root.toString(), input);
  const d = root.first.first.last;
  a.equal(d.important, true);
  a.equal(d.value, "red");
  a.equal(d.source.start.line, 2);
  a.equal(d.prev().value, '"\\";{}"');
  d.value = "blue";
  a.equal(root.toString(), input.replace("red!", "blue!"));
});
test("URL pass sees the location and mutations of async imports, once per result", async () => {
  let calls = 0;
  const lazy = css([
    {
      postcssPlugin: "load",
      async Once(tree, { postcss, result }) {
        calls++;
        const file = "/src/parts/base.css";
        const inner = await postcss([]).process("a{background:url(./a.svg)}", {
          from: file,
        });
        tree.first.remove();
        tree.append(inner.root.nodes);
        result.messages.push({ type: "dependency", file });
      },
    },
    {
      postcssPlugin: "rewrite",
      Once(root) {
        root.walkDecls((d) => {
          a.match(d.source.input.file, /parts[\\/]base\.css$/);
          d.value = "url(/assets/1.svg)";
        });
      },
    },
  ]).process('@import "./parts/base.css";', { from: "/src/main.css" });
  a.throws(() => lazy.css, /async plugins/);
  const [x, y] = await Promise.all([lazy, lazy]);
  a.equal(x, y);
  a.equal(x.css, "a{background:url(/assets/1.svg)}");
  a.equal(calls, 1);
  a.equal(x.messages.length, 1);
});
test("errors from async imports propagate through catch and block later passes", async () => {
  let later = false;
  const lazy = css([
    {
      postcssPlugin: "bad",
      async Once() {
        throw Error("missing import");
      },
    },
    {
      postcssPlugin: "after",
      Once() {
        later = true;
      },
    },
  ]).process("a{}");
  a.equal(await lazy.catch((e) => e.message), "missing import");
  a.equal(later, false);
});
test("walk keeps consecutive removals and clone edits independent", () => {
  const root = css.parse(".a{a:b;b:c;z:q}");
  const copy = root.clone();
  copy.walkDecls(/^[ab]$/, (d) => {
    d.remove();
  });
  a.equal(copy.toString(), ".a{z:q}");
  a.equal(root.toString(), ".a{a:b;b:c;z:q}");
  a.throws(() => copy.first.append(copy.first), /Cyclic/);
  a.throws(() => copy.append(copy), /itself/);
  a.equal(copy.first.first.root(), copy);
});
test("invalid input fails at the source, before the plugins", () => {
  let ran = false;
  const r = css([
    {
      postcssPlugin: "observe",
      Once() {
        ran = true;
      },
    },
  ]).process("a{\n x:1;\n bad\n}", { from: "example.css" });
  a.throws(
    () => r.css,
    (e) =>
      e instanceof css.CssSyntaxError &&
      e.line === 3 &&
      e.column === 2 &&
      e.file.endsWith("example.css"),
  );
  a.equal(ran, false);
  a.throws(() => css.parse("a{".repeat(520) + "}".repeat(520)), /nested rules/);
  a.throws(() => css().process("a{}", { parser() {} }).css, /standard CSS/);
});
test("a mutated declaration retains its original mapping and unmodified inline source", () => {
  const input = "h1{color:red}";
  const res = css([
    {
      postcssPlugin: "test",
      Declaration(d) {
        d.value = "green";
      },
    },
  ]).process(input, { from: "a.css", map: { inline: true } });
  const map = JSON.parse(
    Buffer.from(res.css.split("base64,")[1].split(" ")[0], "base64"),
  );
  a.equal(map.version, 3);
  a.deepEqual(map.sourcesContent, [input]);
  a.equal(map.mappings, "AAAA,GAAG,WAAS");
  a.equal(res.map, undefined);
});
