import { Node, mergeAttributes, textblockTypeInputRule } from "@tiptap/core";
import { Plugin, Selection, TextSelection } from "@tiptap/pm/state";
import create from "./node.cjs";
export const CodeBlock = create(
  { Node, mergeAttributes, textblockTypeInputRule },
  { Plugin, Selection, TextSelection },
);
export const { backtickInputRegex, tildeInputRegex } = create;
export default CodeBlock;
