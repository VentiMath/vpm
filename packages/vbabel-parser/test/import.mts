import { parseExpression, type Node } from "vbabel-parser";
const expression: Node = parseExpression("<Tag/>", {
  plugins: ["typescript", "jsx"],
});
const name: string = expression.type;
