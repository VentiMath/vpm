"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, extension) {
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({ link: false });
  const out = [];
  for (const inclusive of [false, true]) {
    const link = extension
      .extend({ inclusive })
      .configure({ openOnClick: false });
    const s = getSchema([kit, link]),
      t = s.marks.link;
    const rule = extension.config.parseHTML.call(link)[0];
    out.push(link.name, t.spec.inclusive, rule.tag);
    for (const href of [
      null,
      "",
      "/family",
      "#steps",
      "../blog",
      "?year=2027",
      "mailto:user@example.org",
      "https://example.org/a(b)",
      "tel:911",
      "data:text/html,x",
      "javascript:1",
      "jav\nascript:1",
    ]) {
      out.push(rule.getAttrs({ getAttribute: () => href }));
      for (const attrs of [
        { href },
        {
          href,
          target: "_self",
          class: "result",
          rel: "author",
          title: "View",
        },
      ]) {
        const mark = t.create(attrs);
        const restored = s.markFromJSON(mark.toJSON());
        out.push(restored.toJSON(), t.spec.toDOM(restored));
      }
    }
  }
  return out;
}
contract("link", "Link", probe).catch(fail);
