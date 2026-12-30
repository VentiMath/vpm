import { Node, mergeAttributes, textblockTypeInputRule } from "@tiptap/core";
import create from "./node.cjs";
export const Heading = create({
  Node,
  mergeAttributes,
  textblockTypeInputRule,
});
export default Heading;
