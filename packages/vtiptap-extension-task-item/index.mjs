import { Node, mergeAttributes, wrappingInputRule } from "@tiptap/core";
import api from "./task-item.cjs";
export const inputRegex = api.inputRegex;
export const TaskItem = api.bind({ Node, mergeAttributes, wrappingInputRule });
export default TaskItem;
