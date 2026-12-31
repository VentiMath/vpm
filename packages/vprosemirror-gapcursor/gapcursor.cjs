"use strict";
// Does a normal caret in a text block already serve this edge? At a
// nested boundary, walk out until there is a sibling on that side, then
// follow its facing edge back in. Don't scan unrelated subtrees.
function closedEdge(at, forward) {
  for (let depth = at.depth; depth >= 0; depth--) {
    const index = forward ? at.indexAfter(depth) : at.index(depth) - 1;
    let node = at.node(depth).maybeChild(index);
    if (!node) continue;
    while (node) {
      if (
        node.isAtom ||
        node.type.spec.isolating ||
        node.type.spec.createGapCursor
      )
        return true;
      if (node.inlineContent) return false;
      node = forward ? node.firstChild : node.lastChild;
    }
    return true;
  }
  return true;
}
function valid(at) {
  const parent = at.parent;
  if (parent.inlineContent || !closedEdge(at, false) || !closedEdge(at, true))
    return false;
  return (
    parent.type.spec.allowGapCursor ??
    !!parent.contentMatchAt(at.index()).defaultType?.isTextblock
  );
}
const directions = new Map([
  ["ArrowLeft", "left"],
  ["ArrowUp", "up"],
  ["ArrowRight", "right"],
  ["ArrowDown", "down"],
]);
function marker(view) {
  const el = view.dom.ownerDocument.createElement("div");
  el.className = "ProseMirror-gapcursor";
  return el;
}
// npm may install the PM facade twice, under its VPM and peer names.
// Selection.jsonID is global to each Selection constructor. Share only the
// binding created here and leave collisions with other providers visible.
const bindings = new WeakMap();
module.exports = (
  { Selection, NodeSelection, TextSelection, Plugin },
  { Fragment, Slice },
  { Decoration, DecorationSet },
) => {
  const existing = bindings.get(Selection);
  if (existing) return existing;
  function restore(doc, pos) {
    const at = doc.resolve(pos);
    return valid(at) ? new GapCursor(at) : Selection.near(at);
  }
  class Bookmark {
    constructor(pos) {
      this.pos = pos;
    }
    map(mapping) {
      return new Bookmark(mapping.map(this.pos));
    }
    resolve(doc) {
      return restore(doc, this.pos);
    }
  }
  class GapCursor extends Selection {
    constructor(at) {
      super(at, at);
    }
    map(doc, mapping) {
      return restore(doc, mapping.map(this.head));
    }
    eq(other) {
      return other instanceof GapCursor && other.head === this.head;
    }
    content() {
      return Slice.empty;
    }
    toJSON() {
      return { type: "gapcursor", pos: this.head };
    }
    getBookmark() {
      return new Bookmark(this.head);
    }
    static fromJSON(doc, json) {
      if (!Number.isSafeInteger(json?.pos))
        throw new RangeError("Invalid gap position");
      return new GapCursor(doc.resolve(json.pos));
    }
    static findGapCursorFrom(start, dir, move = false) {
      if (!Number.isFinite(dir) || dir === 0) return null;
      const step = dir > 0 ? 1 : -1;
      const doc = start.doc;
      let at = start;
      if (!move && valid(at)) return at;
      // A single token is a container edge or a leaf. A text run or a
      // selectable leaf gives the host's normal movement a chance instead.
      while (true) {
        const next = step > 0 ? at.nodeAfter : at.nodeBefore;
        if (next?.isLeaf && (next.isText || NodeSelection.isSelectable(next)))
          return null;
        const pos = at.pos + step;
        if (pos < 0 || pos > doc.content.size) return null;
        at = doc.resolve(pos);
        if (valid(at)) return at;
      }
    }
  }
  GapCursor.valid = valid;
  GapCursor.findFrom = GapCursor.findGapCursorFrom;
  GapCursor.prototype.visible = false;
  Selection.jsonID("gapcursor", GapCursor);
  function select(view, at) {
    if (!at) return false;
    view.dispatch(view.state.tr.setSelection(new GapCursor(at)));
    return true;
  }
  function arrow(view, event) {
    if (
      event.shiftKey ||
      event.ctrlKey ||
      event.altKey ||
      event.metaKey ||
      event.isComposing
    )
      return false;
    const dir = directions.get(event.key);
    if (!dir) return false;
    const forward = dir === "right" || dir === "down";
    const sel = view.state.selection;
    let start = forward ? sel.$to : sel.$from;
    let advance = sel.empty;
    if (sel instanceof TextSelection) {
      if (!view.endOfTextblock(dir) || start.depth === 0) return false;
      start = start.doc.resolve(forward ? start.after() : start.before());
      advance = false;
    }
    return select(
      view,
      GapCursor.findGapCursorFrom(start, forward ? 1 : -1, advance),
    );
  }
  function click(view, pos, event) {
    if (!view.editable) return false;
    const at = view.state.doc.resolve(pos);
    if (!valid(at)) return false;
    const hit = view.posAtCoords({ left: event.clientX, top: event.clientY });
    if (hit?.inside >= 0) {
      const node = at.doc.nodeAt(hit.inside);
      if (node && NodeSelection.isSelectable(node)) return false;
    }
    return select(view, at);
  }
  function compose(view, event) {
    if (event.inputType !== "insertCompositionText") return false;
    const { selection, schema } = view.state;
    if (!(selection instanceof GapCursor)) return false;
    const at = selection.$head;
    const wrap = at.parent
      .contentMatchAt(at.index())
      .findWrapping(schema.nodes.text);
    if (!wrap?.length) return false;
    let content = Fragment.empty;
    for (let i = wrap.length - 1; i >= 0; i--)
      content = Fragment.from(wrap[i].create(null, content));
    const tr = view.state.tr.insert(at.pos, content);
    tr.setSelection(TextSelection.create(tr.doc, at.pos + wrap.length));
    view.dispatch(tr);
    // Leave actual text insertion and IME state to the browser.
    return false;
  }
  function decorations({ doc, selection }) {
    if (!(selection instanceof GapCursor)) return null;
    return DecorationSet.create(doc, [
      Decoration.widget(selection.head, marker, { key: "gapcursor" }),
    ]);
  }
  const binding = {
    GapCursor,
    gapCursor: () =>
      new Plugin({
        props: {
          decorations,
          handleClick: click,
          handleKeyDown: arrow,
          createSelectionBetween(_view, anchor, head) {
            return anchor.pos === head.pos && valid(head)
              ? new GapCursor(head)
              : null;
          },
          handleDOMEvents: { beforeinput: compose },
        },
      }),
  };
  bindings.set(Selection, binding);
  return binding;
};
