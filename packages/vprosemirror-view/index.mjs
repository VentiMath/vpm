import * as model from "prosemirror-model";
import * as state from "prosemirror-state";
import bind from "./editor.cjs";
export { Decoration, DecorationSet } from "./decorations.mjs";
export const EditorView = bind(model, state);
