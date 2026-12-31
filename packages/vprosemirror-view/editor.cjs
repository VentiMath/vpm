"use strict";
const { combine } = require("./decorations.cjs");
module.exports = function bind(
  { DOMParser, DOMSerializer, Slice, Fragment },
  { Selection, TextSelection, NodeSelection },
) {
  const Renderer = require("./renderer.cjs")(DOMSerializer);
  const events =
    "focus blur keydown keypress keyup beforeinput input compositionstart compositionend compositionupdate paste cut copy click dblclick mousedown mouseup mousemove dragstart dragenter dragover dragleave drop dragend touchstart touchend contextmenu".split(
      " ",
    );
  return class EditorView {
    constructor(place, props) {
      this._props = props;
      this.state = props.state;
      this.dispatch = this.dispatch.bind(this);
      this.doc =
        place?.mount?.ownerDocument || place?.ownerDocument || document;
      this.dom = place?.mount || this.doc.createElement("div");
      this.mount = !!place?.mount;
      this.originalAttrs = Array.from(this.dom.attributes, (a) => [
        a.name,
        a.value,
      ]);
      this.isDestroyed = false;
      this.composing = false;
      this.dragging = null;
      this.pluginViews = [];
      this.listeners = new Set();
      this.handle = (e) => this.dispatchEvent(e);
      this.changed = () => this.readSelection();
      this.observer = new this.doc.defaultView.MutationObserver((records) =>
        this.readMutations(records),
      );
      this.domObserver = {
        flush: () => this.readMutations(this.observer.takeRecords()),
      };
      this.refresh();
      if (typeof place === "function") place(this.dom);
      else if (!this.mount) place?.appendChild(this.dom);
      this.listen();
      this.updateRoot();
      this.bindPlugins();
    }
    get props() {
      return this._props;
    }
    get root() {
      const root = this.dom.getRootNode();
      return root.nodeType === 11 ? root : this.doc;
    }
    updateRoot() {
      this.selectionRoot?.removeEventListener("selectionchange", this.changed);
      this.selectionRoot = this.doc;
      this.selectionRoot.addEventListener("selectionchange", this.changed);
    }
    get providers() {
      return [
        this.props,
        ...(this.props.plugins || []).map((p) => p.props),
        ...this.state.plugins.map((p) => p.props),
      ];
    }
    someProp(key, fn) {
      for (const p of this.providers) {
        const v = p[key];
        if (v == null) continue;
        if (!fn) return v;
        const result = fn(v);
        if (result) return result;
      }
    }
    bindPlugins() {
      for (const v of this.pluginViews) v.destroy?.();
      this.pluginViews = [];
      for (const p of [...(this.props.plugins || []), ...this.state.plugins])
        if (p.spec.view) this.pluginViews.push(p.spec.view(this));
    }
    listen() {
      const names = new Set([
        ...events,
        ...this.providers.flatMap((p) => Object.keys(p.handleDOMEvents || {})),
      ]);
      for (const name of this.listeners)
        if (!names.has(name)) this.dom.removeEventListener(name, this.handle);
      for (const name of names)
        if (!this.listeners.has(name))
          this.dom.addEventListener(name, this.handle);
      this.listeners = names;
    }
    refresh(force = false) {
      this.observer.disconnect();
      const attrs = { class: "ProseMirror", translate: "no", style: "" },
        layers = [],
        views = Object.create(null);
      this.editable = true;
      for (const p of this.providers) {
        if (p.editable?.(this.state) === false) this.editable = false;
        const a =
          typeof p.attributes === "function"
            ? p.attributes(this.state)
            : p.attributes;
        for (const [k, v] of Object.entries(a || {}))
          if (k === "class" || k === "style")
            attrs[k] += (k === "style" ? ";" : " ") + v;
          else if (!Object.hasOwn(attrs, k)) attrs[k] = v;
        const dec = p.decorations?.(this.state);
        if (dec) layers.push(dec);
        for (const [k, v] of Object.entries(p.nodeViews || {})) views[k] ??= v;
      }
      if (!attrs.style) delete attrs.style;
      if (this.hasFocus()) attrs.class += " ProseMirror-focused";
      attrs.contenteditable = String(this.editable);
      const doc = this.state.doc,
        decorations = combine(layers);
      if (
        this.renderer &&
        (force ||
          this.renderer.doc.type !== doc.type ||
          Object.keys({ ...this.views, ...views }).some(
            (k) => this.views[k] !== views[k],
          ))
      ) {
        this.renderer.destroy();
        this.renderer = null;
      }
      if (!this.renderer) {
        this.views = views;
        this.dom.replaceChildren();
        this.renderer = new Renderer(this.dom, {
          mount: this.dom,
          doc,
          decorations,
          widgetHost: this,
          nodeViews: views,
        });
      } else this.renderer.update(doc, decorations);
      for (const name of Object.keys(this.attrs || {}))
        if (!(name in attrs)) this.dom.removeAttribute(name);
      for (const [k, v] of Object.entries(attrs))
        if (this.dom.getAttribute(k) !== v) this.dom.setAttribute(k, v);
      this.attrs = attrs;
      const sel = this.state.selection;
      const selected =
        sel instanceof NodeSelection
          ? this.renderer.domRecords.get(this.nodeDOM(sel.from))
          : null;
      if (this.selected !== selected) {
        const prev = this.selected;
        if (prev?.active) {
          if (prev.custom?.deselectNode) prev.custom.deselectNode();
          else prev.dom.classList?.remove("ProseMirror-selectednode");
        }
        if (selected) {
          if (selected.custom?.selectNode) selected.custom.selectNode();
          else selected.dom.classList?.add("ProseMirror-selectednode");
        }
        this.selected = selected;
      }
      if (this.hasFocus() && !this.composing) this.writeSelection();
      this.observer.observe(this.dom, {
        childList: true,
        characterData: true,
        subtree: true,
      });
    }
    update(props) {
      const prev = this.state,
        old = this.props;
      this._props = props;
      this.state = props.state;
      const changed =
        prev.plugins !== this.state.plugins || old.plugins !== props.plugins;
      if (changed || old.handleDOMEvents !== props.handleDOMEvents)
        this.listen();
      this.refresh();
      if (changed) this.bindPlugins();
      else for (const v of this.pluginViews) v.update?.(this, prev);
      if (
        this.state.scrollToSelection > prev.scrollToSelection &&
        !this.someProp("handleScrollToSelection", (fn) => fn(this))
      ) {
        const n = this.domAtPos(this.state.selection.head).node;
        (n.nodeType === 3 ? n.parentNode : n)?.scrollIntoView?.({
          block: "nearest",
        });
      }
    }
    updateState(state) {
      this.update({ ...this.props, state });
    }
    setProps(props) {
      this.update({ ...this.props, ...props });
    }
    dispatch(tr) {
      if (this.isDestroyed) return;
      if (this.props.dispatchTransaction)
        this.props.dispatchTransaction.call(this, tr);
      else this.updateState(this.state.apply(tr));
    }
    domAtPos(...a) {
      return this.renderer.domAtPos(...a);
    }
    posAtDOM(...a) {
      return this.renderer.posAtDOM(...a);
    }
    nodeDOM(pos) {
      return this.renderer.nodeDOM(pos);
    }
    coordsAtPos(...a) {
      return this.renderer.coordsAtPos(...a);
    }
    posAtCoords({ left, top }) {
      const el = this.root.elementFromPoint?.(left, top);
      if (el && !this.dom.contains(el)) return null;
      const c =
        this.doc.caretPositionFromPoint?.(left, top) ||
        this.doc.caretRangeFromPoint?.(left, top);
      const n = c?.offsetNode || c?.startContainer;
      if (!n || !this.dom.contains(n)) return null;
      const pos = this.posAtDOM(n, c.offset ?? c.startOffset);
      const $p = this.state.doc.resolve(pos);
      return { pos, inside: $p.depth ? $p.before() : -1 };
    }
    endOfTextblock(dir, state = this.state) {
      const $p = state.selection.$head;
      return /^(left|up|backward)$/.test(dir)
        ? $p.parentOffset === 0
        : $p.parentOffset === $p.parent.content.size;
    }
    hasFocus() {
      return this.root.activeElement === this.dom;
    }
    focus() {
      if (!this.isDestroyed) {
        this.dom.focus({ preventScroll: true });
        this.writeSelection();
      }
    }
    native() {
      return this.root.getSelection?.() || this.doc.getSelection?.();
    }
    writeSelection() {
      const s = this.native(),
        { anchor, head } = this.state.selection;
      if (!s) return;
      const a = this.domAtPos(anchor, 1),
        b = anchor === head ? a : this.domAtPos(head, -1);
      if (
        s.anchorNode === a.node &&
        s.anchorOffset === a.offset &&
        s.focusNode === b.node &&
        s.focusOffset === b.offset
      )
        return;
      if (s.setBaseAndExtent)
        s.setBaseAndExtent(a.node, a.offset, b.node, b.offset);
      else {
        s.collapse(a.node, a.offset);
        if (anchor !== head) s.extend(b.node, b.offset);
      }
    }
    readSelection() {
      if (!this.hasFocus() || this.composing || this.isDestroyed) return;
      const s = this.native();
      if (
        !s ||
        !this.dom.contains(s.anchorNode) ||
        !this.dom.contains(s.focusNode)
      )
        return;
      const a = this.posAtDOM(s.anchorNode, s.anchorOffset),
        b = this.posAtDOM(s.focusNode, s.focusOffset);
      const { doc, selection } = this.state;
      if (a === selection.anchor && b === selection.head) return;
      const $a = doc.resolve(a),
        $b = doc.resolve(b);
      const next =
        this.someProp("createSelectionBetween", (f) => f(this, $a, $b)) ||
        TextSelection.between($a, $b);
      if (!next.eq(selection)) this.dispatch(this.state.tr.setSelection(next));
    }
    custom(node) {
      for (let n = node; n && n !== this.dom; n = n.parentNode) {
        const rec = this.renderer.domRecords.get(n);
        if (rec?.custom) return rec.custom;
        if (rec?.kind === "widget") return rec.deco.spec;
      }
    }
    readMutations(changes) {
      if (
        !this.composing &&
        this.editable &&
        !this.isDestroyed &&
        changes.some((c) => !this.custom(c.target)?.ignoreMutation?.(c))
      )
        this.reconcileInput();
    }
    reconcileInput() {
      // Native composition and spellcheck may change text without cancellable beforeinput.
      // Locate the smallest changed interval in the model and keep the rest of the document.
      const { state } = this,
        old = state.doc;
      const parsed = (
        this.someProp("domParser") || DOMParser.fromSchema(old.type.schema)
      ).parse(this.dom, {
        preserveWhitespace: true,
        ruleFromNode: (node) => {
          const r = this.renderer.domRecords.get(node);
          if (r?.kind === "break" || r?.kind === "widget")
            return { ignore: true };
          if (r?.kind === "model" && r.custom)
            return {
              node: r.node.type.name,
              attrs: r.node.attrs,
              ...(r.contentDOM
                ? { contentElement: r.contentDOM }
                : { getContent: () => r.node.content }),
            };
        },
      });
      const start = old.content.findDiffStart(parsed.content);
      if (start == null) {
        this.readSelection();
        return;
      }
      const { a, b } = old.content.findDiffEnd(parsed.content);
      const shift = Math.max(0, start - Math.min(a, b));
      const tr = state.tr.replace(
        start,
        a + shift,
        parsed.slice(start, b + shift),
      );
      if (tr.docChanged) {
        tr.setSelection(
          Selection.near(
            tr.doc.resolve(Math.min(tr.doc.content.size, b + shift)),
          ),
        );
        this.dispatch(tr);
      }
    }
    serializeForClipboard(slice) {
      this.someProp("transformCopied", (fn) => {
        slice = fn(slice, this);
      });
      const dom = this.doc.createElement("div");
      const serializer =
        this.someProp("clipboardSerializer") ||
        DOMSerializer.fromSchema(this.state.schema);
      dom.append(
        serializer.serializeFragment(slice.content, { document: this.doc }),
      );
      const text =
        this.someProp("clipboardTextSerializer", (fn) => fn(slice, this)) ??
        slice.content.textBetween(0, slice.content.size, "\n\n");
      return { dom, text, slice };
    }
    pasteText(text, event) {
      return this.paste(text, null, event);
    }
    pasteHTML(html, event) {
      return this.paste("", html, event);
    }
    paste(text, html, event) {
      if (!this.editable) return false;
      const { schema, selection } = this.state,
        container = this.doc.createElement("div");
      let slice;
      if (html) {
        this.someProp("transformPastedHTML", (f) => {
          html = f(html, this);
        });
        container.innerHTML = html;
      } else {
        this.someProp("transformPastedText", (f) => {
          text = f(text, true, this);
        });
        slice = this.someProp("clipboardTextParser", (f) =>
          f(text, selection.$from, true, this),
        );
        if (!slice && selection.$from.parent.type.spec.code)
          slice = new Slice(
            text ? Fragment.from(schema.text(text)) : Fragment.empty,
            0,
            0,
          );
        if (!slice)
          for (const line of text.split(/\r\n?|\n/)) {
            const p = this.doc.createElement("p");
            p.textContent = line;
            container.append(p);
          }
      }
      slice ??= (
        this.someProp("clipboardParser") ||
        this.someProp("domParser") ||
        DOMParser.fromSchema(schema)
      ).parseSlice(container, {
        preserveWhitespace: true,
        context: selection.$from,
      });
      this.someProp("transformPasted", (fn) => {
        slice = fn(slice, this, !html);
      });
      event ??= new this.doc.defaultView.Event("paste");
      if (this.someProp("handlePaste", (f) => f(this, event, slice)))
        return true;
      if (!slice.size) return false;
      this.dispatch(
        this.state.tr
          .replaceSelection(slice)
          .setMeta("paste", true)
          .setMeta("uiEvent", "paste")
          .scrollIntoView(),
      );
      return true;
    }
    dispatchEvent(e) {
      if (this.isDestroyed || this.custom(e.target)?.stopEvent?.(e)) return;
      const prop = (name, ...args) =>
        this.someProp(name, (f) => f(this, ...args));
      if (
        this.someProp("handleDOMEvents", (h) => h[e.type]?.(this, e)) ||
        e.defaultPrevented
      )
        return;
      if (e.type === "focus" || e.type === "blur") {
        this.dom.classList.toggle("ProseMirror-focused", e.type === "focus");
        return;
      }
      if (e.type === "click" || e.type === "dblclick") {
        const pos =
          this.posAtCoords({ left: e.clientX, top: e.clientY })?.pos ??
          (this.dom.contains(e.target)
            ? this.posAtDOM(e.target, 0)
            : this.state.selection.from);
        const name =
          e.type === "dblclick" ? "handleDoubleClick" : "handleClick";
        if (prop(name, pos, e)) e.preventDefault();
        return;
      }
      if (e.type === "copy" || e.type === "cut") {
        if (!e.clipboardData || this.state.selection.empty) return;
        const data = this.serializeForClipboard(this.state.selection.content());
        e.clipboardData.setData("text/plain", data.text);
        e.clipboardData.setData("text/html", data.dom.innerHTML);
        e.preventDefault();
        if (e.type === "cut" && this.editable)
          this.dispatch(
            this.state.tr.deleteSelection().setMeta("uiEvent", "cut"),
          );
        return;
      }
      if (!this.editable) return;
      const { selection } = this.state;
      switch (e.type) {
        case "keydown":
          if (!this.composing && !e.isComposing && prop("handleKeyDown", e))
            e.preventDefault();
          break;
        case "keypress":
          if (prop("handleKeyPress", e)) e.preventDefault();
          break;
        case "compositionstart":
          this.composing = true;
          break;
        case "compositionend":
          this.composing = false;
          this.reconcileInput();
          break;
        case "input":
          if (!this.composing) this.domObserver.flush();
          break;
        case "beforeinput": {
          if (!e.cancelable || e.isComposing || this.composing) return;
          if (e.inputType === "insertText" && e.data) {
            e.preventDefault();
            const insert = () =>
              this.state.tr.insertText(e.data).scrollIntoView();
            if (
              !prop(
                "handleTextInput",
                selection.from,
                selection.to,
                e.data,
                insert,
              )
            )
              this.dispatch(insert());
          } else if (/^deleteContent(Backward|Forward)$/.test(e.inputType)) {
            let { from, to, $from } = selection;
            if (selection.empty) {
              const backwards = e.inputType.endsWith("Backward");
              const text = $from.parent.textBetween(
                0,
                $from.parent.content.size,
                "",
                "\uFFFC",
              );
              const segment = new Intl.Segmenter()
                .segment(text)
                .containing($from.parentOffset - (backwards ? 1 : 0));
              if (!segment) return;
              if (backwards) from = $from.start() + segment.index;
              else to = $from.start() + segment.index + segment.segment.length;
            }
            e.preventDefault();
            this.dispatch(this.state.tr.delete(from, to).scrollIntoView());
          }
          break;
        }
        case "paste":
          if (
            e.clipboardData &&
            this.paste(
              e.clipboardData.getData("text/plain"),
              e.clipboardData.getData("text/html"),
              e,
            )
          )
            e.preventDefault();
          break;
        case "drop": {
          const dt = e.dataTransfer;
          if (!dt) break;
          const node = this.doc.createElement("div");
          node.innerHTML = dt.getData("text/html");
          if (!node.firstChild) node.textContent = dt.getData("text/plain");
          const slice = DOMParser.fromSchema(this.state.schema).parseSlice(
            node,
          );
          if (prop("handleDrop", e, slice, false)) e.preventDefault();
          else if (slice.size) {
            const pos =
              this.posAtCoords({ left: e.clientX, top: e.clientY })?.pos ??
              selection.from;
            this.dispatch(
              this.state.tr
                .replaceRange(pos, pos, slice)
                .setMeta("uiEvent", "drop"),
            );
            e.preventDefault();
          }
          break;
        }
      }
    }
    destroy() {
      if (this.isDestroyed) return;
      this.isDestroyed = true;
      this.observer.disconnect();
      this.selectionRoot?.removeEventListener("selectionchange", this.changed);
      for (const n of this.listeners)
        this.dom.removeEventListener(n, this.handle);
      for (const v of this.pluginViews) v.destroy?.();
      this.renderer.destroy();
      if (!this.mount) this.dom.remove();
      if (this.mount) {
        for (const a of Array.from(this.dom.attributes))
          this.dom.removeAttribute(a.name);
        for (const [k, v] of this.originalAttrs) this.dom.setAttribute(k, v);
      }
    }
  };
};
