import {
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
} from "@tiptap/core";
import bind from "./mark.cjs";
export const Strike = bind({
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
});
export default Strike;
export const { inputRegex, pasteRegex } = bind;
