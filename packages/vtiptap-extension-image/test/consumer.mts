import Default, {
  Image,
  inputRegex,
  type SetImageOptions,
} from "vtiptap-extension-image";
import type { Editor, Extensions } from "@tiptap/core";
declare const editor: Editor;
const extensions: Extensions = [Image];
const alt = "diagram";
const attrs: SetImageOptions = {
  src: "/images/placeholder-image.png",
  alt,
  title: alt,
};
const valid: boolean = editor
  .chain()
  .focus()
  .deleteRange({ from: 2, to: 3 })
  .insertContentAt(2, [{ type: "image", attrs }])
  .run();
const inserted: boolean = editor.commands.setImage(attrs);
const inline = Default.configure({
  inline: true,
  HTMLAttributes: { class: "thumb" },
});
const input: RegExp = inputRegex;
// @ts-expect-error src is required
editor.commands.setImage({ title: "file" });
// @ts-expect-error interactive resizing is not supported
Image.configure({ resize: { enabled: true } });
