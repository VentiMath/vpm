import {
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
} from "@tiptap/core";
import bind from "./mark.cjs";
export const Italic = bind({
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
});
export default Italic;
export const {
  starInputRegex,
  starPasteRegex,
  underscoreInputRegex,
  underscorePasteRegex,
} = bind;
