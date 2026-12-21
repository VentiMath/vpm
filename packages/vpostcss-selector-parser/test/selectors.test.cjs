"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const parser = require("vpostcss-selector-parser");
const read = parser().astSync;

test("Typography can move shared markers without losing spacing or ownership", () => {
  const root = read("ol > li::marker, ul > li::marker");
  const marker = root.first.last;
  const suffix = parser.selector().prepend(marker.remove());
  root.last.last.remove();
  assert.equal(String(root), "ol > li, ul > li");
  assert.equal(String(suffix), "::marker");
  assert.equal(marker.parent, suffix);
  assert.equal(marker.sourceIndex, 7);
  assert.equal(root.last.sourceIndex, 16);
  assert.equal(root.last.first.spaces.before, " ");
  assert.equal(root.first.last.prev().next(), root.first.last);
  assert.equal(root.first.next(), root.last);
});

test("commas inside attributes, strings and nested functions do not split the outer list", () => {
  const s =
    ':where(h1, :not(.a, [title="a,b::after"])), a:lang("fr,en")::before';
  const root = read(s);
  assert.equal(root.length, 2);
  const where = root.first.first;
  assert.equal(where.type, "pseudo");
  assert.equal(where.length, 2);
  const attr = where.last.first.last.first;
  assert.equal(attr.attribute, "title");
  assert.equal(attr.value, "a,b::after");
  assert.equal(String(root), s);
  where.last.first.first.remove();
  assert.equal(String(root), s.replace(".a,", ""));
});

test("escape decoding keeps source spelling and boundaries", () => {
  const s = String.raw`.sm\:prose.\31 0#id\,part[data-v="x\"],y" i]::after`;
  const root = read(s);
  assert.deepEqual(
    root.first.nodes.map((n) => n.value),
    ["sm:prose", "10", "id,part", 'x"],y', "::after"],
  );
  assert.equal(root.first.at(3).insensitive, true);
  assert.equal(String(root), s);
  assert.equal(read(String.raw`.\110000 `).first.first.value, "\ufffd");
  assert.equal(read(String.raw`.\1f4d6 `).first.first.value, "📖");
});

test("attribute flags, comments, whitespace, chains and relative selectors round trip", () => {
  const s =
    '> ol[type="A" s] > li:first-child::before,\n&:hover/* note */ + *::after';
  const root = read(s);
  assert.equal(root.first.at(2).operator, "=");
  assert.equal(root.first.at(2).insensitive, false);
  assert.equal(root.last.at(2).type, "comment");
  assert.equal(String(root), s);
  for (const text of [
    "",
    "  ",
    "a,",
    " a   b   ",
    ":nth-child(2n + 1 of li, dt)",
    ":is()",
    "[data-x^='::']::part(tab)::after",
  ])
    assert.equal(String(read(text)), text);
});

test("moving live children detaches them and rejects cycles without damaging the tree", () => {
  const source = read("a::before");
  const target = parser.selector({ nodes: source.first.nodes });
  assert.equal(source.first.length, 0);
  assert.equal(String(target), "a::before");
  const wrapper = parser.pseudo({ value: ":is", nodes: [target] });
  assert.throws(() => target.prepend(wrapper), /cycle/);
  assert.equal(String(wrapper), ":is(a::before)");
  assert.throws(() => target.append(parser.selector()), TypeError);
  const token = target.first;
  target.removeAll();
  assert.equal(token.parent, undefined);
  assert.equal(target.length, 0);
});

test("processing is synchronous and each parse owns a fresh tree", async () => {
  assert.equal((await import("vpostcss-selector-parser")).default, parser);
  const proc = parser((root) => {
    root.last.last.value = "::after";
  });
  assert.equal(proc.processSync("p::before"), "p::after");
  const first = read("p::before");
  first.last.last.remove();
  assert.equal(String(read("p::before")), "p::before");
  assert.throws(() => parser(async () => {}).astSync("p"), /synchronous/);
});

test("unclosed and unsupported input fails explicitly with positions", () => {
  for (const s of [
    "a[",
    ":not(a",
    "a)",
    "p::",
    "a/**",
    "a[title='x]",
    "a]",
    "a\\",
    "a(",
  ]) {
    assert.throws(
      () => read(s),
      (e) => e instanceof SyntaxError && /offset/.test(e.message),
      s,
    );
  }
  assert.throws(() => read({}), TypeError);
  assert.throws(() => read("a", { lossless: false }), TypeError);
});

test("length and nesting budgets apply independently to parsing and serialization", () => {
  const nested = (n) => ":is(".repeat(n) + "p" + ")".repeat(n);
  assert.equal(String(read(nested(256))), nested(256));
  assert.throws(() => read(nested(257)), RangeError);
  assert.throws(() => read("span", { maxInputLength: 3 }), RangeError);
  assert.equal(String(read("span", { maxInputLength: 4 })), "span");
  assert.throws(() => read("p", { maxNestingDepth: -1 }), RangeError);
  const deep = nested(5000);
  const proc = parser(undefined, { maxNestingDepth: 5000 });
  assert.equal(proc.processSync(deep, { maxInputLength: deep.length }), deep);
  assert.throws(() => proc.astSync(deep).toString(), RangeError);
});
