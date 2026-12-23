import css = require("vacemir-cssom");
const sheet = css.parse("a{color:blue}");
const rule = sheet.cssRules.item(0);
if (rule instanceof css.CSSStyleRule) rule.style.backgroundColor = "red";
// @ts-expect-error text is required
sheet.insertRule(123);
