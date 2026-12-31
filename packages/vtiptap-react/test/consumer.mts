import { createElement as h } from "react";
import {
  Node,
  useEditor,
  EditorContext,
  EditorContent,
  useCurrentEditor,
  ReactNodeViewRenderer,
  NodeViewWrapper,
  isNodeSelection,
  type Editor,
  type ChainedCommands,
  type NodeViewProps,
} from "vtiptap-react";
declare module "vtiptap-react" {
  interface Commands<ReturnType> {
    uploadCard: { insertUploadCard: () => ReturnType };
  }
}
function Upload({ getPos, editor, node }: NodeViewProps) {
  const { editor: parent } = useCurrentEditor();
  return h(
    NodeViewWrapper,
    {
      className: "upload",
      onClick() {
        const pos = getPos();
        if (
          pos !== undefined &&
          editor === parent &&
          editor.state.doc.nodeAt(pos) === node
        )
          editor.commands.deleteSelection();
      },
    },
    "Send",
  );
}
const UploadCard = Node.create({
  name: "uploadCard",
  atom: true,
  group: "block",
  addNodeView: () => ReactNodeViewRenderer(Upload),
  addCommands: () => ({
    insertUploadCard:
      () =>
      ({ commands }) =>
        commands.insertContent({ type: "uploadCard" }),
  }),
});
export function View() {
  const editor: Editor | null = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [UploadCard],
    onUpdate({ editor }) {
      editor.getHTML();
    },
  });
  if (editor && isNodeSelection(editor.state.selection)) {
    const chain: ChainedCommands = editor.chain().insertUploadCard();
    chain.run();
  }
  return h(
    EditorContext.Provider,
    { value: { editor } },
    h(EditorContent, { editor, role: "presentation" }),
  );
}
