import Default, { TaskItem, inputRegex } from "vtiptap-extension-task-item";
import type { Extensions } from "@tiptap/core";
const extensions: Extensions = [TaskItem.configure({ nested: true })];
const view = Default.configure({
  a11y: { checkboxLabel: (node, on) => node.textContent + (on ? " done" : "") },
  onReadOnlyChecked: (node, checked) => checked && node.childCount > 0,
});
const matches: boolean = inputRegex.test("[x] ");
// @ts-expect-error the editor expects a boolean
TaskItem.configure({ nested: "yes" });
