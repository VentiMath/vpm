import { Editor } from "@tiptap/core";
import bind from "./binding.cjs";
export * from "@tiptap/core";
export const {
  EditorContent,
  EditorContext,
  NodeViewWrapper,
  ReactNodeViewRenderer,
  useEditor,
  useCurrentEditor,
} = bind(Editor);
