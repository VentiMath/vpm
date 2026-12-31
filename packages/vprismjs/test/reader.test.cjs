"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict"),
  p = require("vprismjs");
const flat = (a) =>
  typeof a === "string"
    ? a
    : Array.isArray(a)
      ? a.map(flat).join("")
      : flat(a.content);
test("ES and CommonJS imports share the grammar registry", async () => {
  const esm = await import("vprismjs");
  assert.equal(esm.default, p);
  assert.equal(require("vprismjs/prism"), p);
  assert.equal(esm.languages.js, p.languages.javascript);
  assert.equal(p.languages.html, p.languages.markup);
  assert.throws(() => p.highlight("x", undefined, "js"), /grammar/);
});
test("language argument does not override the supplied grammar", () => {
  assert.equal(
    p.highlight("true", p.languages.json, "plain"),
    '<span class="token boolean">true</span>',
  );
  assert.equal(p.highlight("<a>&", p.languages.plain, "html"), "&lt;a>&amp;");
});
test("Bash and TSX are available without registration", () => {
  assert.match(
    p.highlight("npm install", p.languages.bash, "bash"),
    /token function">npm/,
  );
  const result = p.highlight(
    "const field = <Field value={name}/>;",
    p.languages.tsx,
    "tsx",
  );
  assert.match(result, /token class-name">Field/);
  assert.match(result, /token script language-javascript/);
});
test("nested expressions and incomplete input preserve source text", () => {
  const tick = String.fromCharCode(96);
  const sources = [
    tick + "a $" + "{1+n}" + tick,
    "<Panel render={x => <B>{x}</B>}>Hello</Panel>",
    "<Button {...props} title='hi' />",
    "<script>alert(0)</script>",
    '{"<a>":true,"n":null}',
    "<A title='x",
    "'\\",
    "<",
    "/*long",
    "<P>{".repeat(130) + "x",
    "   \r\n+abc\n",
    tick + "a $" + "{" + ",x".repeat(70000) + "}" + tick,
  ];
  for (const s of sources)
    assert.equal(flat(p.tokenize(s, p.languages.jsx)), s);
  assert.doesNotMatch(
    p.highlight(sources[3], p.languages.html, "html"),
    /<script>/,
  );
});
test("seeded punctuation, whitespace and non-ASCII round trips", () => {
  let state = 402;
  const chars =
    "aX9&/*.:,?<> \n\\\"'=#[]{}()$+-é🧮\t" + String.fromCharCode(96);
  for (let i = 0; i < 200; i++) {
    let s = "";
    for (let j = 0; j < 80; j++) {
      state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
      s += chars[state % chars.length];
    }
    for (const g of new Set(Object.values(p.languages)))
      assert.equal(flat(p.tokenize(s, g)), s);
  }
});

test("the reader can import themes without inserting or registering styles", async () => {
  const esm = await import("vprismjs/themes"),
    common = require("vprismjs/themes");
  for (const key of ["darkTheme", "lightTheme"]) {
    assert.equal(esm[key], common[key]);
    assert.match(esm[key], /\.token/);
    assert.match(esm[key], /forced-colors/);
  }
  assert.notEqual(esm.darkTheme, esm.lightTheme);
  assert.equal(p.languages.python, undefined);
  assert.throws(() => p.highlight("true", { name: "json" }, "json"), /grammar/);
});
test("JSX components with embedded render expressions retain tag highlighting", () => {
  const code =
    "<Panel action={enabled ? <Control value={2}/> : null}>Start</Panel>";
  const out = p.highlight(code, p.languages.jsx, "jsx");
  for (const tag of ["Panel", "Control"])
    assert(out.includes('class="token class-name">' + tag + "</span>"));
  assert.equal(flat(p.tokenize(code, p.languages.jsx)), code);
});
