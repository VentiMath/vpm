import type { Node } from "@tiptap/core";
export interface TaskListOptions {
  itemTypeName: string;
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    taskList: { toggleTaskList: () => ReturnType };
  }
}
export declare const TaskList: Node<TaskListOptions>;
export default TaskList;
