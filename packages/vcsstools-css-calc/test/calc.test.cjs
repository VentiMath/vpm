const test = require("node:test"),
  a = require("node:assert/strict"),
  css = require("vcsstools-css-calc");
const { calc } = css,
  t = require("vcsstools-css-tokenizer"),
  p = require("vcsstools-css-parser-algorithms");
test("precedence and units in layout values", async () => {
  a.equal((await import("vcsstools-css-calc")).calc, calc);
  a.equal(calc("calc((10px + 2px) * 4 - 3px / 2)"), "46.5px");
  a.equal(calc("calc(1in + 12pt)", { toCanonicalUnits: true }), "112px");
  a.equal(calc("min(2rem, 1rem + .5rem)"), "1.5rem");
  a.equal(calc("clamp(1in, 20px, 2in)"), "1in");
  a.equal(calc("calc(100% - 2 * 25%)"), "50%");
  a.equal(calc("calc(1 / 3)", { precision: 3 }), "0.333");
});
test("keeps values requiring layout or substitution", () => {
  for (const x of [
    "calc(100% - 2rem)",
    "calc(var(--inset) + 2px)",
    "calc(100dvh - env(safe-area-inset-top))",
    "clamp(1em,2vw,3em)",
    "calc(2px * 2px)",
    "calc(1px + )",
    "calc(5-1)",
    "min(10%, 20%)",
    'url("calc(1 + 2)")',
  ])
    a.equal(calc(x), x);
  a.equal(calc("var(--x, calc(2px * 3))"), "var(--x, 6px)");
  a.equal(calc("min(10%, 20%)", { rawPercentages: true }), "10%");
});
test("color arithmetic and function semantics", () => {
  a.equal(
    calc("hsl(calc(0.5turn + 10deg) 30% 60%)", { toCanonicalUnits: true }),
    "hsl(190deg 30% 60%)",
  );
  a.equal(calc("calc(r / 2)", { globals: new Map([["r", "100"]]) }), "50");
  a.equal(calc("mod(-5px, 3px) rem(-5px, 3px)"), "1px -2px");
  a.equal(calc("round(down, 2.9rem, 0.5rem)"), "2.5rem");
  a.equal(calc("sqrt(9) hypot(3px,4px) sin(90deg)"), "3 5px 1");
  a.equal(calc("calc(1 / 0)"), "calc(infinity)");
});
test("escaped dimension units survive serialization and a second parse", () => {
  for (const [spelling, unit] of [
    ["\\45 5", "E5"],
    ["\\+", "+"],
    ["\\65-3", "e-3"],
  ]) {
    const out = calc("calc(2" + spelling + " * 3)");
    const [item, eof] = t.tokenize({ css: out });
    a.ok(t.isTokenDimension(item));
    a.equal(item[4].value, 6);
    a.equal(item[4].unit, unit);
    a.ok(t.isTokenEOF(eof));
  }
});
test("in-place edits, token spans and diagnostics", () => {
  const input = p.parseCommaSeparatedListOfComponentValues(
    t.tokenize({ css: "calc(1px + 2px), var(--keep)" }),
  );
  a.equal(css.calcFromComponentValues(input), input);
  a.equal(p.stringify(input), "3px, var(--keep)");
  a.deepEqual(p.sourceIndices(input[0]), [5, 13]);
  let err;
  a.equal(
    calc("calc(1 + 2px)", { onParseError: (e) => (err = e) }),
    "calc(1 + 2px)",
  );
  a.ok(err instanceof css.ParseErrorWithComponentValues);
  a.deepEqual([err.sourceStart, err.sourceEnd], [5, 11]);
});
test("nested functions use an explicit stack", () => {
  a.equal(calc("calc(".repeat(5000) + "2px + 1px" + ")".repeat(5000)), "3px");
});
