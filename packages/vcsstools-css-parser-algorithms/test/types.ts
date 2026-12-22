import parser = require("vcsstools-css-parser-algorithms");
import { tokenize } from "vcsstools-css-tokenizer";
const value = parser.parseComponentValue(tokenize({ css: "x(0)" }));
if (parser.isFunctionNode(value)) {
  const fn: string = value.getName();
  value.walk(({ node, parent }) => {
    void parent.indexOf(node);
  });
}
// @ts-expect-error a single value can be absent or a leaf
value.getName();
