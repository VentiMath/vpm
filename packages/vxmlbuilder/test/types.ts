import { create, stringWriter, type Element } from "vxmlbuilder";
const writer = stringWriter({
  writer: {
    element(node, options, depth) {
      return this._element(
        node,
        { ...options, allowEmpty: node.name === "data" },
        depth,
      );
    },
  },
});
const doc: Element = create("plist", { writer });
const output: string = doc
  .dec("1.0", "UTF-8")
  .att("version", "1.0")
  .ele("data")
  .raw("")
  .up()
  .end({ pretty: true });
void output;
// @ts-expect-error text must have a scalar value
doc.txt({ value: "text" });
