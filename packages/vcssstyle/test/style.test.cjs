const test = require("node:test"),
  assert = require("node:assert/strict");
const { CSSStyleDeclaration: Style } = require("vcssstyle");
test("DOM callback observes a complete replacement once and no duplicate writes", async () => {
  assert.equal((await import("vcssstyle")).CSSStyleDeclaration, Style);
  const texts = [],
    s = new Style((t) => texts.push(t));
  s.cssText = "color:#fff; display:inline flex; --Theme: Navy";
  assert.deepEqual(texts, [
    "color: rgb(255, 255, 255); display: inline-flex; --Theme: Navy;",
  ]);
  s.color = "#fff";
  s.color = "not-a-color";
  assert.equal(texts.length, 1);
  assert.equal(s.getPropertyValue("--theme"), "");
  assert.equal(s.getPropertyValue("--Theme"), "Navy");
  assert.equal(s.removeProperty("display"), "inline-flex");
  assert.equal(s[1], "--Theme");
  assert.equal(s.item(2), "");
  assert.equal(s.length, 2);
  s.cssText = "";
  assert.equal(s.length, 0);
  assert.equal(texts.at(-1), "");
});
test("retain important on unresolved custom properties and update shorthand values", () => {
  const s = new Style();
  s.setProperty(
    "border-color",
    "var(--divider, rgba(0, 0, 0, 0.12))",
    "important",
  );
  assert.equal(s.getPropertyPriority("border-color"), "important");
  assert.ok(s.cssText.endsWith(" !important;"));
  s.cssText = "margin:1px 2px;margin-left:3px";
  assert.equal(s.margin, "1px 2px 1px 3px");
  assert.equal(s.marginLeft, "3px");
  assert.equal(s.cssText, "margin: 1px 2px 1px 3px;");
  s.marginTop = "4px";
  assert.equal(s.margin, "4px 2px 1px 3px");
  s.margin = null;
  assert.equal(s.marginLeft, "");
  assert.equal(s.length, 0);
});
test("grid, logical dimensions, colors, transform and numeric serialization", () => {
  const s = new Style();
  s.cssText =
    "grid-template-columns:repeat(7,minmax(0,1fr));grid-row:-1; transform:translateX(-20px); padding:0 2px; opacity:.4; min-width:0";
  assert.equal(s.gridRow, "-1");
  s.gridRow = "0";
  assert.equal(s.gridRow, "-1");
  assert.equal(s.paddingTop, "0px");
  assert.equal(s.paddingLeft, "2px");
  assert.equal(s.opacity, "0.4");
  assert.equal(s.minWidth, "0px");
  assert.equal(s.transform, "translateX(-20px)");
  s.setProperty("-webkit-transform", "rotate(45deg)");
  assert.equal(s.webkitTransform, "rotate(45deg)");
  s.backgroundColor = "#1976d2";
  assert.equal(s["background-color"], "rgb(25, 118, 210)");
});
test("shorthand parsing leaves URLs and function separators intact", () => {
  const s = new Style();
  s.background = "url(/img/3.png) center/cover no-repeat";
  assert.equal(s.backgroundImage, 'url("/img/3.png")');
  assert.equal(s.backgroundSize, "cover");
  s.border = "red solid 1px";
  assert.equal(s.border, "1px solid red");
  assert.equal(s.borderLeftColor, "red");
  s.flex = "1";
  assert.equal(s.flex, "1 1 0%");
  s.width = "calc(100% - 40px - 6px)";
  assert.equal(s.width, "calc(100% - 46px)");
  s.setProperty("constructor", "red");
  assert.equal(s.getPropertyValue("constructor"), "");
});
test("declaration instances do not share mutable state", () => {
  const one = new Style(),
    two = new Style();
  one.cssText = two.cssText = "padding: 4px 6px; --x: 'a;b'";
  one.paddingLeft = "2px";
  one.removeProperty("--x");
  assert.equal(two.paddingLeft, "6px");
  assert.equal(two.getPropertyValue("--x"), "'a;b'");
});

test("editing a border invalidates overlapping shorthands without losing siblings", () => {
  const s = new Style();
  s.border = "1px solid green";
  s.borderLeftColor = "blue";
  assert.equal(s.border, "");
  assert.equal(s.borderColor, "green green green blue");
  assert.equal(s.borderLeft, "");
  assert.equal(s.borderTop, "1px solid green");
  s.setProperty("border-color", "var(--line)", "important");
  assert.equal(s.borderTop, "");
  assert.equal(s.borderTopColor, "");
  assert.equal(s.borderRightWidth, "1px");
  assert.ok(!s.cssText.includes("green"));
  s.border = "2px solid red";
  s.borderLeft = null;
  assert.equal(s.borderColor, "");
  assert.equal(s.borderLeftWidth, "");
  assert.equal(s.borderRight, "2px solid red");
});

test("logical writing modes round-trip through markup, script and CSSOM", () => {
  const changes = [];
  const style = new Style((text) => changes.push(text));
  assert.equal(style.writingMode, "");
  style.cssText = "writing-mode: Vertical-RL !important";
  assert.equal(style.writingMode, "vertical-rl");
  assert.equal(style.getPropertyPriority("writing-mode"), "important");
  style.writingMode = "vertical";
  style["writing-mode"] = "horizontal-rl";
  assert.deepEqual(changes, ["writing-mode: vertical-rl !important;"]);
  style.writingMode = "sideways-lr";
  assert.equal(style[0], "writing-mode");
  assert.equal(style.getPropertyValue("writing-mode"), "sideways-lr");
  style["writing-mode"] = "var(--panelAxis)";
  assert.equal(style.writingMode, "var(--panelAxis)");
  assert.equal(style.removeProperty("writing-mode"), "var(--panelAxis)");
  assert.equal(style.writingMode, "");
  assert.equal(style.length, 0);
});
