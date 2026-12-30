import { Mark, mergeAttributes, markPasteRule } from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import api from "./link.cjs";
export const Link = api.bind({ Mark, mergeAttributes, markPasteRule }, Plugin);
export const { isAllowedUri, pasteRegex } = api;
export default Link;
