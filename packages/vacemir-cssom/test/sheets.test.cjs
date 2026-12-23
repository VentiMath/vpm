"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const css = require("vacemir-cssom");
test("nested rule ownership, live indexed rules and scoped class identity", async () => {
  const g = {},
    api = css.setup({ globalObject: g });
  assert.equal((await import("vacemir-cssom")).parse, css.parse);
  const doc = css.parse("@media screen {.a,.b{display:flex}}", {
    globalObject: g,
  });
  assert.ok(doc instanceof api.CSSStyleSheet);
  assert.ok(!(doc instanceof css.setup({ globalObject: {} }).CSSStyleSheet));
  const list = doc.cssRules,
    media = list.item(0),
    child = media.cssRules[0];
  assert.equal(media.type, css.CSSRule.MEDIA_RULE);
  assert.equal(child.selectorText, ".a, .b");
  assert.equal(child.parentStyleSheet, doc);
  assert.equal(child.parentRule, media);
  assert.equal(media.insertRule("a{opacity:.5}"), 0);
  assert.equal(media.cssRules[1], child);
  doc.deleteRule(0);
  assert.equal(list.item(0), null);
  assert.equal(child.parentStyleSheet, null);
  assert.equal(child.parentRule, media);
});
test("constructable replacements preserve list identity and reject invalid insertions atomically", async () => {
  const sheet = new css.CSSStyleSheet({ media: "screen,print" });
  assert.equal(sheet.media.mediaText, "screen, print");
  const list = sheet.rules;
  sheet.replaceSync("a{color:red}");
  const before = String(sheet);
  for (const bad of ["a{} b{}", "bad", '@import "bad.css";'])
    assert.throws(() => sheet.insertRule(bad), { name: "SyntaxError" });
  assert.throws(() => sheet.deleteRule(1), { name: "IndexSizeError" });
  assert.equal(String(sheet), before);
  assert.equal(await sheet.replace('@import "old.css";b{color:blue}'), sheet);
  assert.equal(sheet.cssRules, list);
  assert.equal(list[0].style.color, "blue");
  assert.throws(() => css.parse("a{}").replaceSync("b{}"), {
    name: "NotAllowedError",
  });
});
test("comments, escape sequences and punctuation in functions stay local", () => {
  const sheet = css.parse(
    String.raw`/*hi*/[role=tab]:not(.x,.y){--q:";/*raw*/}";--link:url(data:text/plain;a,b);border-color:var(--line)!important;display: grid}.\{x{height:3px}`,
  );
  const rule = sheet.cssRules[0];
  assert.equal(rule.selectorText, '[role="tab"]:not(.x, .y)');
  assert.equal(rule.style.getPropertyValue("--q"), '";/*raw*/}"');
  assert.equal(
    rule.style.getPropertyValue("--link"),
    "url(data:text/plain;a,b)",
  );
  assert.equal(rule.style.getPropertyPriority("border-color"), "important");
  assert.equal(sheet.cssRules[1].style.height, "3px");
});
test("nested declarations, layers, media and keyframes", () => {
  const sheet = css.parse(
    "@layer base, ui;@layer base{a{color:red;&:hover{color:blue}opacity:0.5}} @keyframes fade{from{opacity:0}to{opacity:1}}",
  );
  const [names, base, frames] = sheet.cssRules;
  assert.deepEqual(names.nameList, ["base", "ui"]);
  assert.equal(base.cssRules[0].cssRules[1].style.opacity, "0.5");
  assert.equal(frames.findRule("100%").style.opacity, "1");
  frames.appendRule("50% {opacity:.5}");
  assert.equal(frames.findRule("50%").parentStyleSheet, sheet);
  frames.deleteRule("50%");
  assert.equal(frames.findRule("50%"), null);
  const media = new css.MediaList();
  media.mediaText = "screen, (color: rgb(1,2,3)), print";
  media.appendMedium("screen");
  media.deleteMedium("print");
  assert.equal(media.length, 2);
});
test("invalid regions can be skipped while retaining neighboring rules", () => {
  const errors = [];
  const s = css.parse(
    "a{} bad; @unknown foo{.b{display:grid}} p{color:red}",
    {},
    (e) => errors.push(e.name),
  );
  assert.equal(s.cssRules.length, 2);
  assert.equal(s.cssRules[1].style.color, "red");
  assert.equal(errors.length, 2);
  assert.throws(() => css.parse("@media screen{".repeat(129)), RangeError);
});
