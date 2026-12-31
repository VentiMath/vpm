import * as model from "@tiptap/pm/model";
import * as state from "@tiptap/pm/state";
import * as view from "@tiptap/pm/view";
import * as cmd from "@tiptap/pm/commands";
import * as list from "@tiptap/pm/schema-list";
import * as keys from "@tiptap/pm/keymap";
import * as transform from "@tiptap/pm/transform";
import bind from "./core.cjs";
export const {
  Editor,
  Extension,
  Node,
  Mark,
  getSchema,
  isActive,
  getMarkRange,
  isNodeSelection,
  mergeAttributes,
  getExtensionField,
  callOrReturn,
  InputRule,
  markInputRule,
  markPasteRule,
  wrappingInputRule,
  textblockTypeInputRule,
  nodeInputRule,
  textInputRule,
} = bind({ model, state, view, cmd, list, keys, transform });
