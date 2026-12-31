"use strict";
const React = require("react");
const { createPortal } = require("react-dom");
const {
  createElement: h,
  useContext,
  useLayoutEffect,
  useRef,
  useState,
  useSyncExternalStore,
} = React;
const noop = () => {};
const none = () => null;

// A node view lives in ProseMirror's DOM but belongs to the enclosing React
// tree. Publish portals only when the set of live views or their props change.
const portals = new WeakMap();
function registry(editor) {
  let store = portals.get(editor);
  if (store) return store;
  const entries = new Map();
  const listeners = new Set();
  let list = [];
  let next = 0;
  function publish() {
    list = Array.from(entries.values());
    for (const listener of listeners) listener();
  }
  store = {
    read: () => list,
    subscribe(fn) {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    attach(host, Component) {
      const key = String(++next);
      return (props) => {
        if (props)
          entries.set(key, createPortal(h(Component, props), host, key));
        else if (!entries.delete(key)) return;
        publish();
      };
    },
  };
  portals.set(editor, store);
  return store;
}
function NodeViewWrapper({ as = "div", style, ...props }) {
  return h(as, {
    ...props,
    "data-node-view-wrapper": "",
    style: { whiteSpace: "normal", ...style },
  });
}
function ReactNodeViewRenderer(Component) {
  return (props) => {
    if (!props.node.isAtom)
      throw new TypeError("ReactNodeViewRenderer requires an atomic node");
    const { view, editor, getPos } = props;
    const dom = view.dom.ownerDocument.createElement(
      props.node.isInline ? "span" : "div",
    );
    dom.className = "react-renderer node-" + props.node.type.name;
    dom.contentEditable = "false";
    const publish = registry(editor).attach(dom, Component);
    let active = true;
    function position() {
      if (!active || editor.isDestroyed) return;
      const pos = getPos();
      return typeof pos === "number" &&
        view.state.doc.nodeAt(pos) === value.node
        ? pos
        : undefined;
    }
    let value = {
      ...props,
      selected: false,
      getPos: position,
      updateAttributes(attrs) {
        const pos = position();
        if (pos !== undefined)
          view.dispatch(
            view.state.tr.setNodeMarkup(pos, undefined, {
              ...value.node.attrs,
              ...attrs,
            }),
          );
      },
      deleteNode() {
        const pos = position();
        if (pos !== undefined)
          view.dispatch(view.state.tr.delete(pos, pos + value.node.nodeSize));
      },
    };
    function select(selected) {
      if (!active || value.selected === selected) return;
      dom.classList.toggle("ProseMirror-selectednode", selected);
      value = { ...value, selected };
      publish(value);
    }
    publish(value);
    return {
      dom,
      update(node, decorations, innerDecorations) {
        if (!active || node.type !== value.node.type) return false;
        if (
          node !== value.node ||
          decorations !== value.decorations ||
          innerDecorations !== value.innerDecorations
        ) {
          value = { ...value, node, decorations, innerDecorations };
          publish(value);
        }
        return true;
      },
      selectNode: () => select(true),
      deselectNode: () => select(false),
      stopEvent(event) {
        return (
          dom.contains(event.target) &&
          event.target !== dom &&
          !event.type.startsWith("composition")
        );
      },
      ignoreMutation: () => true,
      destroy() {
        active = false;
        publish(null);
      },
    };
  };
}
const EditorContext = React.createContext({ editor: null });
const useCurrentEditor = () => useContext(EditorContext);
function EditorContent({ editor, ref, ...props }) {
  const host = useRef(null);
  React.useImperativeHandle(ref, () => host.current, []);
  const store = editor && registry(editor);
  const views = useSyncExternalStore(
    store?.subscribe ?? emptySubscription,
    store?.read ?? none,
    none,
  );
  useLayoutEffect(() => {
    if (!editor) return;
    const target = host.current;
    if (!editor.isDestroyed) editor.unmount();
    editor.mount(target);
    return () => {
      if (!editor.isDestroyed && editor.view.dom.parentNode === target)
        editor.unmount();
    };
  }, [editor]);
  return h(React.Fragment, null, h("div", { ...props, ref: host }), views);
}
const emptySubscription = () => noop;
const hooks = [
  "onUpdate",
  "onTransaction",
  "onSelectionUpdate",
  "onFocus",
  "onBlur",
  "onCreate",
  "onDestroy",
];
module.exports = function bind(Editor) {
  function useEditor(options = {}, dependencies = []) {
    const latest = useRef(options);
    const [editor, setEditor] = useState(null);
    // Commit callbacks separately. SimpleEditor rebuilds its options on every
    // selection, but replacing the document or extensions here would reset undo.
    useLayoutEffect(() => {
      latest.current = options;
      if (
        editor &&
        options.editable !== undefined &&
        editor.options.editable !== options.editable
      )
        editor.setEditable(options.editable, false);
    });
    // Render nothing on the server. Mount before the first animation frame,
    // when the app removes toolbar groups that still have no live controls.
    useLayoutEffect(() => {
      const { immediatelyRender, shouldRerenderOnTransaction, ...initial } =
        latest.current;
      for (const key of hooks)
        initial[key] = (event) => latest.current[key]?.(event);
      const instance = new Editor({ ...initial, element: null });
      setEditor(instance);
      return () => instance.destroy();
    }, dependencies);
    const observe = options.shouldRerenderOnTransaction ? editor : null;
    const subscribe = React.useCallback(
      (fn) => {
        if (!observe) return noop;
        observe.on("transaction", fn);
        return () => observe.off("transaction", fn);
      },
      [observe],
    );
    useSyncExternalStore(subscribe, () => observe?.state ?? null, none);
    return editor;
  }
  return {
    EditorContent,
    EditorContext,
    NodeViewWrapper,
    ReactNodeViewRenderer,
    useEditor,
    useCurrentEditor,
  };
};
