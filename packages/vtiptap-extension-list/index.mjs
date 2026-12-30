import {
  Node,
  Extension,
  mergeAttributes,
  wrappingInputRule,
} from "@tiptap/core";
import { Plugin } from "@tiptap/pm/state";
import bind from "./list.cjs";
export const {
  BulletList,
  OrderedList,
  ListItem,
  ListKeymap,
  bulletListInputRegex,
  orderedListInputRegex,
  parsePlainTextOrderedListPaste,
} = bind({ Node, Extension, mergeAttributes, wrappingInputRule }, Plugin);
