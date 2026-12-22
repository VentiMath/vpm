const a = require("node:assert/strict"),
  test = require("node:test"),
  t = require("vcsstools-css-tokenizer");
const scan = (css) => t.tokenize({ css });
test("source spans use UTF-16 and preserve CSS spelling", () => {
  const css = "🧮 #\\61 \r\n--p\\69 nk: -.12e+2px 10%;";
  const items = scan(css);
  a.equal(t.stringify(...items), css);
  for (const [, raw, start, end] of items.slice(0, -1))
    a.equal(css.slice(start, end + 1), raw);
  a.equal(items[0][3], 1);
  a.equal(items.find(t.isTokenHash)[4].value, "a");
  a.equal(items.filter(t.isTokenIdent)[1][4].value, "--pink");
  a.deepEqual(items.find(t.isTokenDimension)[4], {
    value: -12,
    signCharacter: "-",
    unit: "px",
    type: "number",
  });
});
test("unterminated strings recover at newlines and bad URLs do not swallow later rules", () => {
  const errors = [],
    items = t.tokenize(
      { css: '"bad\nurl(a(b\\)c) red /*' },
      { onParseError: (e) => errors.push(e) },
    );
  a.deepEqual(
    items.map((x) => x[0]),
    [
      "bad-string-token",
      "whitespace-token",
      "bad-url-token",
      "whitespace-token",
      "ident-token",
      "whitespace-token",
      "comment",
      "EOF-token",
    ],
  );
  a.deepEqual(
    errors.map((e) => [e.sourceStart, e.sourceEnd]),
    [
      [0, 4],
      [5, 15],
      [21, 22],
    ],
  );
  a.ok(errors.every((e) => e instanceof t.ParseError));
  a.ok(t.isTokenBadURL(scan("url(a\0b)")[0]));
});
test("Unicode ranges require opt-in, and a quoted URL is a function", () => {
  a.ok(t.isTokenIdent(scan("U+4??")[0]));
  a.deepEqual(t.tokenize({ css: "U+4??", unicodeRangesAllowed: true })[0][4], {
    startOfRange: 1024,
    endOfRange: 1279,
  });
  a.ok(t.isTokenFunction(scan('URL( "x")')[0]));
  a.equal(scan("url(a\\ b)")[0][4].value, "a b");
  a.equal(scan('"a\\\r\nb"')[0][4].value, "ab");
});
test("edited units cannot turn into scientific notation", () => {
  for (const name of ["e5", "E5", "E-3", "e+2", "3em", "-2x", "π"]) {
    const items = scan("2px"),
      [dim] = t.cloneTokens(items);
    t.mutateUnit(dim, name);
    a.equal(scan(dim[1])[0][4].unit, name);
    a.equal(scan(dim[1])[0][4].value, 2);
    a.equal(items[0][4].unit, "px");
  }
});
test("streams advance independently and EOF is stable", async () => {
  const m = await import("vcsstools-css-tokenizer");
  a.equal(m.tokenize, t.tokenize);
  const first = t.tokenizer({ css: "(a)" }),
    other = t.tokenizer({ css: "π" });
  a.equal(t.mirrorVariant(first.nextToken())[1], ")");
  a.equal(other.nextToken()[1], "π");
  a.ok(other.endOfFile());
  a.equal(first.nextToken()[1], "a");
  a.deepEqual(other.nextToken(), other.nextToken());
});
test("long invalid and escaped inputs remain recoverable", () => {
  const css = "\\41 ".repeat(25000) + " /*" + "x".repeat(100000);
  const list = scan(css);
  a.equal(list[0][4].value, "A".repeat(25000));
  a.equal(t.stringify(list), css);
});
