import {
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
} from "@tiptap/core";
import bind from "./mark.cjs";
export const Bold = bind({
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
});
export default Bold;
export const {
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
} = bind;
