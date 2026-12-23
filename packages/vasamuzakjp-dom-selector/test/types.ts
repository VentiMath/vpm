import dom = require("vasamuzakjp-dom-selector");
declare const document: { documentElement: { id: string } };
const select = new dom.DOMSelector({ document }, document);
const found: boolean = select.matches(":valid", document.documentElement, {
  noexcept: true,
});
const parent: string | undefined = select.closest(
  "form",
  document.documentElement,
)?.id;
// @ts-expect-error the subject must be an element
select.check("a", 23);
