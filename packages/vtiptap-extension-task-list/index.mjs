import { Node, mergeAttributes } from "@tiptap/core";
import api from "./task-list.cjs";
export const TaskList = api.bind({ Node, mergeAttributes });
export default TaskList;
