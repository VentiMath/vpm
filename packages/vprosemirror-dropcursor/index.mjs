import { Plugin } from "@tiptap/pm/state";
import { dropPoint } from "@tiptap/pm/transform";
import create from "./dropcursor.cjs";
export const dropCursor = create(Plugin, dropPoint);
