"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, extension) {
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default;
  const records = [];
  for (const inline of [false, true])
    for (const allowBase64 of [false, true]) {
      const ext = extension.configure({
        inline,
        allowBase64,
        HTMLAttributes: { class: "preview", loading: "lazy" },
      });
      const s = getSchema([kit, ext]),
        node = s.nodes.image;
      records.push(
        ext.name,
        ext.options,
        node.isInline,
        node.isLeaf,
        node.spec.group,
        node.spec.draggable,
      );
      const run = ext.config.addCommands.call(ext);
      for (const attributes of [
        { src: "/images/placeholder-image.png", alt: "a.b", title: "a.b" },
        { src: "img.png", alt: "", width: 350, height: 200 },
        {
          src: "https://example.org/a?a=1&b=2",
          alt: 'π < "3"',
          title: "A & B",
        },
        { src: "blob:local" },
        { src: "data:image/png;base64,YQ==", alt: "test" },
      ]) {
        const content = run.setImage(attributes)({
          commands: { insertContent: (n) => n },
        });
        const img = s.nodeFromJSON(content);
        records.push(content, img.toJSON(), node.spec.toDOM(img));
      }
      const [rule] = ext.config.addInputRules.call({
        type: node,
        options: ext.options,
      });
      for (const text of [
        "![graph](u)",
        ' ![area](plot.svg "sample")',
        " ![](img 'test')",
        "![a b](u)",
        "![x](a(b)c)",
        "![](img.png",
        "![]()",
        "a![x](u)",
        "![](img.png 'two words')",
      ]) {
        const found = rule.find.exec(text);
        records.push(found ? [...found] : null);
      }
    }
  return records;
}
contract("image", "Image", probe).catch(fail);
