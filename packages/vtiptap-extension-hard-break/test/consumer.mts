import hardBreak, {
  HardBreak,
  type HardBreakOptions,
} from "vtiptap-extension-hard-break";
import type { Editor, Extensions } from "@tiptap/core";
const options: HardBreakOptions = {
  keepMarks: true,
  HTMLAttributes: { class: "line" },
};
const ext: Extensions = [HardBreak.configure(options)];
declare const editor: Editor;
const enabled: boolean = editor.can().setHardBreak();
const applied: boolean = editor.chain().focus().setHardBreak().run();
const present: boolean = editor.isActive(hardBreak.name);
// @ts-expect-error keepMarks is boolean
HardBreak.configure({ keepMarks: "false" });
