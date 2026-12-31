"use strict";
const schemaApi = require("./schema.cjs");
const { field, context, resolve, assemble, renderAttrs } = schemaApi;
const {
  session,
  isActive,
  getAttributes,
  getMarkRange,
} = require("./commands.cjs");
const rules = require("./rules.cjs");
const styles = new WeakMap();
function attachStyles(doc) {
  let sheet = styles.get(doc);
  if (!sheet) {
    const node = doc.createElement("style");
    node.setAttribute("data-vtiptap", "");
    node.textContent =
      ".tiptap.ProseMirror{position:relative;white-space:pre-wrap;white-space:break-spaces;overflow-wrap:anywhere;font-variant-ligatures:none}.tiptap .ProseMirror-selectednode{outline:2px solid Highlight}.tiptap .ProseMirror-gapcursor{position:absolute;display:none;width:1.25em;border-top:1px solid currentColor;pointer-events:none}.tiptap.ProseMirror-focused .ProseMirror-gapcursor{display:block}";
    doc.head.append(node);
    sheet = { node, count: 0 };
    styles.set(doc, sheet);
  }
  sheet.count++;
  return () => {
    if (!--sheet.count) {
      sheet.node.remove();
      styles.delete(doc);
    }
  };
}
module.exports = function bind(pm) {
  const { model, state, keys, cmd, view } = pm;
  function getSchema(extensions) {
    return assemble(model, resolve(extensions)).schema;
  }
  const isNodeSelection = (selection) =>
    selection instanceof state.NodeSelection;
  class Editor {
    constructor(opts = {}) {
      this.listeners = new Map();
      this.options = {
        extensions: [],
        content: "",
        editable: true,
        element:
          typeof document === "undefined"
            ? null
            : document.createElement("div"),
        ...opts,
      };
      this.storage = Object.create(null);
      this.isFocused = false;
      this.isDestroyed = false;
      this.isInitialized = false;
      const extensions = resolve(this.options.extensions, this);
      for (const e of extensions) this.storage[e.name] = e.storage;
      const { schema, attributes } = assemble(model, extensions, this);
      this.schema = schema;
      this.extensionManager = {
        extensions,
        commands: Object.create(null),
        splittableMarks: [],
        attributes: [],
      };
      this.state = state.EditorState.create({
        doc: this.document(this.options.content),
      });
      this.nodeViews = Object.create(null);
      const plugins = [],
        inputs = [],
        pastes = [];
      for (const e of extensions) {
        const ctx = context(e, this);
        Object.assign(
          this.extensionManager.commands,
          field(e, "addCommands", ctx),
        );
        if (e.type === "mark" && field(e, "keepOnSplit", ctx) !== false)
          this.extensionManager.splittableMarks.push(e.name);
        for (const [k, v] of Object.entries(attributes.get(e) || {}))
          this.extensionManager.attributes.push({
            type: e.name,
            name: k,
            attribute: v,
          });
        const create = field(e, "addNodeView", ctx);
        if (create)
          this.nodeViews[e.name] = (
            node,
            view,
            getPos,
            decorations,
            innerDecorations,
          ) =>
            create({
              node,
              view,
              getPos,
              decorations,
              innerDecorations,
              extension: e,
              editor: this,
              HTMLAttributes: renderAttrs(attributes.get(e), node.attrs),
            });
        for (const name of [
          "create",
          "destroy",
          "update",
          "transaction",
          "selectionUpdate",
          "focus",
          "blur",
        ]) {
          const handler = schemaApi.getExtensionField(
            e,
            "on" + name[0].toUpperCase() + name.slice(1),
            ctx,
          );
          if (handler) this.on(name, handler);
        }
      }
      this.commands = {};
      const all = session(this, pm).actions;
      for (const key of Object.keys(all))
        this.commands[key] = (...args) => {
          const op = session(this, pm);
          const result = op.actions[key](...args);
          if (result !== false) op.finish();
          return result !== false;
        };
      for (const e of [...extensions]
        .reverse()
        .sort(
          (a, b) =>
            (field(b, "priority", context(b, this)) ?? 100) -
            (field(a, "priority", context(a, this)) ?? 100),
        )) {
        const read = (key) => field(e, key, context(e, this));
        const shortcuts = read("addKeyboardShortcuts");
        if (shortcuts)
          plugins.push(
            keys.keymap(
              Object.fromEntries(
                Object.entries(shortcuts).map(([k, f]) => [
                  k,
                  () => f({ editor: this }),
                ]),
              ),
            ),
          );
        plugins.push(...(read("addProseMirrorPlugins") || []));
        inputs.push(...(read("addInputRules") || []));
        pastes.push(...(read("addPasteRules") || []));
      }
      plugins.push(
        new state.Plugin({
          props: {
            handleTextInput: (_, from, to, text) =>
              this.options.enableInputRules !== false &&
              rules.input(this, pm, inputs, from, to, text),
            transformPasted: (slice) =>
              this.options.enablePasteRules === false
                ? slice
                : rules.pasted(pm, pastes, slice),
          },
        }),
      );
      plugins.push(
        keys.keymap({
          ...cmd.baseKeymap,
          Backspace: cmd.chainCommands(
            () => this.undoInputRule(false),
            cmd.baseKeymap.Backspace,
          ),
        }),
      );
      this.state = this.state.reconfigure({ plugins });
      if (this.options.element) this.mount(this.options.element);
    }
    on(name, listener) {
      if (!this.listeners.has(name)) this.listeners.set(name, new Set());
      this.listeners.get(name).add(listener);
      return this;
    }
    off(name, listener) {
      if (listener) this.listeners.get(name)?.delete(listener);
      else this.listeners.delete(name);
      return this;
    }
    emit(name, data = {}) {
      const event = { editor: this, ...data };
      for (const listener of Array.from(this.listeners.get(name) || []))
        listener(event);
      this.options["on" + name[0].toUpperCase() + name.slice(1)]?.(event);
    }
    mount(element) {
      if (this.isDestroyed) throw new Error("Cannot mount a destroyed editor");
      if (this.view) this.unmount();
      this.options.element = element;
      const props = this.options.editorProps || {},
        events = props.handleDOMEvents || {};
      const handle = (focused, event) => {
        this.isFocused = focused;
        const name = focused ? "focus" : "blur";
        this.dispatchTransaction(
          this.state.tr.setMeta(name, { event }).setMeta("addToHistory", false),
        );
        this.emit(name, { event });
        return false;
      };
      this.view = new view.EditorView(element, {
        ...props,
        state: this.state,
        nodeViews: { ...this.nodeViews, ...props.nodeViews },
        editable: (s) => this.isEditable && props.editable?.(s) !== false,
        attributes: (s) =>
          schemaApi.mergeAttributes(
            { role: "textbox", class: "tiptap" },
            schemaApi.callOrReturn(props.attributes, s),
          ),
        handleDOMEvents: {
          ...events,
          focus: (v, e) => events.focus?.(v, e) || handle(true, e),
          blur: (v, e) => events.blur?.(v, e) || handle(false, e),
        },
        dispatchTransaction: (tr) => this.dispatchTransaction(tr),
      });
      if (this.options.injectCSS !== false)
        this.releaseStyles = attachStyles(element.ownerDocument);
      this.view.dom.editor = this;
      this.emit("mount");
      this.timer = setTimeout(() => {
        if (!this.view || this.isDestroyed) return;
        this.isInitialized = true;
        if (this.options.autofocus) this.commands.focus(this.options.autofocus);
        this.emit("create");
      }, 0);
    }
    unmount() {
      clearTimeout(this.timer);
      if (!this.view) return;
      delete this.view.dom.editor;
      this.view.destroy();
      this.releaseStyles?.();
      this.releaseStyles = null;
      this.view = null;
      this.isFocused = false;
      this.emit("unmount");
    }
    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;
      this.emit("destroy");
      this.unmount();
      this.listeners.clear();
    }
    get isEditable() {
      return !this.isDestroyed && this.options.editable !== false;
    }
    get isEmpty() {
      const doc = this.state.doc;
      return (
        doc.childCount === 1 &&
        doc.firstChild.isTextblock &&
        !doc.firstChild.content.size
      );
    }
    setEditable(value, emitUpdate = true) {
      this.options.editable = value;
      this.view?.updateState(this.state);
      if (emitUpdate) this.emit("update", { transaction: this.state.tr });
    }
    chain() {
      return session(this, pm).sequence(true);
    }
    can() {
      const op = session(this, pm, true);
      return {
        ...op.actions,
        chain: () => session(this, pm, true).sequence(true),
      };
    }
    isActive(...args) {
      return isActive(this.state, ...args);
    }
    getAttributes(name) {
      return getAttributes(this.state, name);
    }
    getJSON() {
      return this.state.doc.toJSON();
    }
    getText({ blockSeparator = "\n\n" } = {}) {
      const doc = this.state.doc;
      return doc.textBetween(
        0,
        doc.content.size,
        blockSeparator,
        (node) => node.type.spec.toText?.({ node }) ?? "",
      );
    }
    getHTML() {
      const owner = this.options.element?.ownerDocument || document,
        dom = owner.createElement("div");
      dom.append(
        model.DOMSerializer.fromSchema(this.schema).serializeFragment(
          this.state.doc.content,
          { document: owner },
        ),
      );
      return dom.innerHTML;
    }
    dom(content) {
      const owner = this.options.element?.ownerDocument || document;
      const template = owner.createElement("template");
      template.innerHTML = content;
      return template.content;
    }
    document(data, opts = {}) {
      if (!data) return this.schema.topNodeType.createAndFill();
      if (typeof data === "string")
        return model.DOMParser.fromSchema(this.schema).parse(
          this.dom(data),
          opts.parseOptions || this.options.parseOptions,
        );
      if (data.type === this.schema.topNodeType) return data;
      if (data.type === this.schema.topNodeType.name)
        return this.schema.nodeFromJSON(data);
      return this.schema.topNodeType.createChecked(null, this.fragment(data));
    }
    fragment(data) {
      if (typeof data === "string")
        return model.DOMParser.fromSchema(this.schema).parseSlice(
          this.dom(data),
          { preserveWhitespace: "full" },
        ).content;
      if (data instanceof model.Fragment) return data;
      return model.Fragment.fromArray(
        []
          .concat(data)
          .map((v) =>
            v instanceof model.Node ? v : this.schema.nodeFromJSON(v),
          ),
      );
    }
    dispatchTransaction(transaction) {
      if (this.isDestroyed) return;
      const prev = this.state;
      const { state: next, transactions } = prev.applyTransaction(transaction);
      if (!transactions.length) return;
      this.lastRule = null;
      this.state = next;
      this.view?.updateState(next);
      const props = {
        transaction,
        appendedTransactions: transactions.slice(1),
      };
      this.emit("transaction", props);
      if (!prev.selection.eq(next.selection))
        this.emit("selectionUpdate", props);
      if (
        !transaction.getMeta("preventUpdate") &&
        transactions.some((t) => t.docChanged) &&
        !prev.doc.eq(next.doc)
      )
        this.emit("update", props);
    }
    undoInputRule(probe) {
      const rule = this.lastRule;
      if (!rule || rule.after !== this.state.doc) return false;
      if (!probe)
        this.dispatchTransaction(
          this.state.tr
            .replaceWith(0, this.state.doc.content.size, rule.before.content)
            .insertText(rule.text, rule.from, rule.to),
        );
      return true;
    }
  }
  return {
    ...schemaApi,
    ...rules,
    Editor,
    isNodeSelection,
    getMarkRange,
    getSchema,
    isActive,
  };
};
