import Align, {
  TextAlign,
  type TextAlignOptions,
} from "vtiptap-extension-text-align";
import type { Editor, Extensions } from "@tiptap/core";
const settings: TextAlignOptions = {
  types: ["heading", "paragraph"],
  alignments: ["left", "center", "right", "justify"],
  defaultAlignment: null,
};
const extensions: Extensions = [TextAlign.configure(settings)];
declare const editor: Editor;
const can: boolean = editor.can().setTextAlign("center");
const active: boolean = editor.isActive({ textAlign: "center" });
const changed: boolean = editor
  .chain()
  .focus()
  .setTextAlign("right")
  .toggleTextAlign("right")
  .unsetTextAlign()
  .run();
const name: string = Align.name;
// @ts-expect-error alignments are CSS keywords
editor.commands.setTextAlign(12);
