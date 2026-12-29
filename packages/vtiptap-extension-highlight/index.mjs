import {
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
} from "@tiptap/core";
import bind from "./mark.cjs";
export const Highlight = bind({
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
});
export default Highlight;
export const { inputRegex, pasteRegex } = bind;
