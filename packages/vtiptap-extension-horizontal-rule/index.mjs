import { Node, mergeAttributes, InputRule } from "@tiptap/core";
import { Selection, NodeSelection, TextSelection } from "@tiptap/pm/state";
import create from "./node.cjs";
export const HorizontalRule = create(
  { Node, mergeAttributes, InputRule },
  { Selection, NodeSelection, TextSelection },
);
export default HorizontalRule;
