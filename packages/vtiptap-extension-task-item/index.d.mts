import type { Node } from "@tiptap/core";
import type { Node as DocumentNode } from "@tiptap/pm/model";
export interface TaskItemOptions {
  nested: boolean;
  HTMLAttributes: Record<string, unknown>;
  taskListTypeName: string;
  onReadOnlyChecked?: (item: DocumentNode, checked: boolean) => boolean;
  a11y?: { checkboxLabel?: (item: DocumentNode, checked: boolean) => string };
}
export declare const inputRegex: RegExp;
export declare const TaskItem: Node<TaskItemOptions>;
export default TaskItem;
