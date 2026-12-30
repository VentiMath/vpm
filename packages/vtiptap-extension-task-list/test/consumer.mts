import Default, {
  TaskList,
  type TaskListOptions,
} from "vtiptap-extension-task-list";
import type { Editor, Extensions } from "@tiptap/core";
const extensions: Extensions = [TaskList];
const options: TaskListOptions = {
  itemTypeName: "taskItem",
  HTMLAttributes: { class: "steps" },
};
const configured = Default.configure(options);
declare const editor: Editor;
const enabled: boolean = editor.can().toggleList("taskList", "taskItem");
const active: boolean = editor.isActive("taskList");
const toolbar: boolean = editor
  .chain()
  .focus()
  .toggleList("taskList", "taskItem")
  .run();
const command: boolean = editor.commands.toggleTaskList();
// @ts-expect-error items are configured on the extension
editor.commands.toggleTaskList("check");
