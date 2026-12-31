import React, { StrictMode, useLayoutEffect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  EditorContent,
  EditorContext,
  useCurrentEditor,
  useEditor,
  Node,
  NodeViewWrapper,
  ReactNodeViewRenderer,
} from "@tiptap/react";
import { StarterKit } from "@tiptap/starter-kit";
const sample = React.createContext("missing");
const events = (window.events = []);
function Upload(props) {
  const color = React.useContext(sample);
  const label = props.node.attrs.label;
  return (
    <NodeViewWrapper data-selected={String(props.selected)} className="upload">
      <button onClick={() => props.updateAttributes({ label: "changed" })}>
        {color}:{label}
      </button>
      <input aria-label="file" />
      <button
        onClick={() => {
          window.late = () =>
            props.getPos() === undefined ? "gone" : "attached";
        }}
      >
        Start
      </button>
    </NodeViewWrapper>
  );
}
const upload = Node.create({
  name: "upload",
  atom: true,
  group: "block",
  selectable: true,
  addAttributes: () => ({ label: { default: "ready" } }),
  parseHTML: () => [{ tag: "figure" }],
  renderHTML: ({ HTMLAttributes }) => ["figure", HTMLAttributes],
  addNodeView: () => ReactNodeViewRenderer(Upload),
});
function Toolbar() {
  const { editor } = useCurrentEditor();
  const holder = useRef(null);
  useLayoutEffect(() => {
    const id = requestAnimationFrame(() => {
      window.firstFrame = !!holder.current?.firstElementChild;
    });
    return () => cancelAnimationFrame(id);
  }, []);
  return (
    <nav ref={holder}>
      {editor && (
        <button
          aria-label="bold"
          aria-pressed={editor.isActive("bold")}
          onClick={() => editor.commands.toggleBold()}
        >
          Bold
        </button>
      )}
    </nav>
  );
}
function Paper({ saved, version }) {
  const editor = useEditor({
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    extensions: [StarterKit.configure({ trailingNode: false }), upload],
    onUpdate: ({ editor }) => events.push([version, editor.getHTML()]),
  });
  useLayoutEffect(() => {
    if (editor) {
      window.editor = editor;
      if (editor.getHTML() !== saved)
        editor
          .chain()
          .setContent(saved, { emitUpdate: false })
          .setMeta("addToHistory", false)
          .run();
    }
  }, [saved, editor]);
  return (
    <sample.Provider value={version}>
      <EditorContext.Provider value={{ editor }}>
        <Toolbar />
        <EditorContent
          className="container"
          editor={editor}
          role="presentation"
        />
      </EditorContext.Provider>
    </sample.Provider>
  );
}
const root = createRoot(document.querySelector("main"));
window.redraw = (version, saved = "<p><strong>abc</strong> sample</p>") =>
  root.render(
    <StrictMode>
      <Paper version={version} saved={saved} />
    </StrictMode>,
  );
window.removeEditor = () => root.unmount();
window.redraw("a");
