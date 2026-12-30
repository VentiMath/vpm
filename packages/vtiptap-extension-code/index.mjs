import {
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
} from "@tiptap/core";
import bind from "./mark.cjs";
export const Code = bind({
  Mark,
  mergeAttributes,
  markInputRule,
  markPasteRule,
});
export default Code;
export const { inputRegex, pasteRegex, inputRegexMatch, pasteRegexMatch } =
  bind;
