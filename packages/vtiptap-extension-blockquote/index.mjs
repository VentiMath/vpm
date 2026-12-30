import { Node, wrappingInputRule, mergeAttributes } from "@tiptap/core";
import create from "./node.cjs";
export const Blockquote = create({ Node, wrappingInputRule, mergeAttributes });
export const inputRegex = create.inputRegex;
export default Blockquote;
