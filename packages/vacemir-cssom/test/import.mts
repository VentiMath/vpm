import api, { CSSMediaRule, setup, CSSStyleSheet } from "vacemir-cssom";
const sheet: CSSStyleSheet = new (setup({ globalObject: {} }).CSSStyleSheet)();
sheet.replaceSync("a{}");
const media = api.parse("@media screen{p{}}").cssRules.item(0);
if (media instanceof CSSMediaRule) media.media.appendMedium("print");
