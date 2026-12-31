export * from "@tiptap/core";
import type {
  Editor,
  EditorOptions,
  NodeViewProps,
  NodeViewRenderer,
} from "@tiptap/core";
import type {
  ComponentPropsWithRef,
  ComponentType,
  Context,
  DependencyList,
  ReactElement,
} from "react";
export interface EditorContextValue {
  editor: Editor | null;
}
export declare const EditorContext: Context<EditorContextValue>;
export declare function useCurrentEditor(): EditorContextValue;
export type UseEditorOptions = Partial<Omit<EditorOptions, "element">> & {
  immediatelyRender?: false;
  shouldRerenderOnTransaction?: boolean;
};
export declare function useEditor(
  options?: UseEditorOptions,
  dependencies?: DependencyList,
): Editor | null;
export type EditorContentProps = Omit<
  ComponentPropsWithRef<"div">,
  "children" | "dangerouslySetInnerHTML"
> &
  EditorContextValue;
export declare function EditorContent(props: EditorContentProps): ReactElement;
export declare function NodeViewWrapper(
  props: ComponentPropsWithRef<"div"> & { as?: "div" | "span" },
): ReactElement;
export declare function ReactNodeViewRenderer(
  component: ComponentType<NodeViewProps>,
): NodeViewRenderer;
