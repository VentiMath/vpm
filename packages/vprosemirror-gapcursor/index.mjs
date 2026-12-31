import {
  Selection,
  NodeSelection,
  TextSelection,
  Plugin,
} from "@tiptap/pm/state";
import { Fragment, Slice } from "@tiptap/pm/model";
import { Decoration, DecorationSet } from "@tiptap/pm/view";
import init from "./gapcursor.cjs";
export const { GapCursor, gapCursor } = init(
  { Selection, NodeSelection, TextSelection, Plugin },
  { Fragment, Slice },
  { Decoration, DecorationSet },
);
