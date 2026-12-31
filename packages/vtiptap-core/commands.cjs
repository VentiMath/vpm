"use strict";
const matches = (attrs, test) =>
  Object.entries(test || {}).every(([k, v]) =>
    v instanceof RegExp ? v.test(attrs[k]) : attrs[k] === v,
  );
function ancestor($p, type, attrs) {
  for (let d = $p.depth; d > 0; d--) {
    const n = $p.node(d);
    if ((!type || type === n.type) && matches(n.attrs, attrs))
      return { node: n, pos: $p.before(d), depth: d };
  }
}
function getMarkRange($p, type, attrs) {
  const { parent, parentOffset } = $p;
  let part = parent.childAfter(parentOffset);
  if (!part.node) part = parent.childBefore(parentOffset);
  const mark = part.node?.marks.find(
    (m) => m.type === type && matches(m.attrs, attrs),
  );
  if (!mark) return;
  let a = part.index,
    b = a,
    from = $p.start() + part.offset,
    to = from + part.node.nodeSize;
  while (a > 0 && mark.isInSet(parent.child(a - 1).marks))
    from -= parent.child(--a).nodeSize;
  while (b + 1 < parent.childCount && mark.isInSet(parent.child(b + 1).marks))
    to += parent.child(++b).nodeSize;
  return { from, to };
}
function isActive(state, name, attrs) {
  if (name && typeof name === "object") {
    attrs = name;
    name = null;
  }
  const { selection: s, schema } = state;
  const mark = schema.marks[name],
    node = schema.nodes[name];
  if (mark) {
    if (s.empty)
      return (state.storedMarks || s.$from.marks()).some(
        (m) => m.type === mark && matches(m.attrs, attrs),
      );
    let seen = false,
      full = true;
    state.doc.nodesBetween(s.from, s.to, (n) => {
      if (n.isText) {
        seen = true;
        if (!n.marks.some((m) => m.type === mark && matches(m.attrs, attrs)))
          full = false;
      }
    });
    return seen && full;
  }
  if (name && !node) return false;
  return !!(
    (s.node &&
      (!node || s.node.type === node) &&
      matches(s.node.attrs, attrs)) ||
    ancestor(s.$from, node, attrs)
  );
}
function getAttributes(state, name) {
  const { selection: s, schema } = state;
  if (schema.nodes[name])
    return (
      (s.node?.type.name === name
        ? s.node
        : ancestor(s.$from, schema.nodes[name])?.node
      )?.attrs || {}
    );
  let found;
  if (s.empty)
    found = (state.storedMarks || s.$from.marks()).find(
      (m) => m.type.name === name,
    );
  else
    state.doc.nodesBetween(s.from, s.to, (n) => {
      found ??= n.marks.find((m) => m.type.name === name);
    });
  return found?.attrs || {};
}
function session(editor, pm, probe = false) {
  const base = editor.state,
    { schema } = base,
    { cmd, list, transform, model, state: selections } = pm;
  let tr = base.tr,
    focus = false,
    ok = true;
  // Each command sees the results of preceding commands. Its input must
  // stay stable as it writes the next steps (history reads the old range
  // after applying the inverse). Only the outer chain runs plugin reducers.
  const currentState = () =>
    Object.create(base, {
      doc: { value: tr.doc },
      tr: { value: tr },
      selection: { value: tr.selection },
      storedMarks: { value: tr.storedMarks },
    });
  const dispatch = probe
    ? undefined
    : (next) => {
        if (next) tr = next;
      };
  const run = (fn) => fn(currentState(), dispatch, editor.view);
  const node = (x) => (typeof x === "string" ? schema.nodes[x] : x);
  const mark = (x) => (typeof x === "string" ? schema.marks[x] : x);
  const textSelection = (range) => {
    if (typeof range === "number") range = { from: range, to: range };
    const at = (p) =>
      tr.doc.resolve(Math.min(Math.max(0, p), tr.doc.content.size));
    tr.setSelection(
      selections.TextSelection.between(
        at(range.from),
        at(range.to ?? range.from),
      ),
    );
    return true;
  };
  function insert(where, data, opts = {}) {
    let { from, to } =
      typeof where === "number" ? { from: where, to: where } : where;
    const at = tr.doc.resolve(from);
    const frag = editor.fragment(data);
    const first = frag.firstChild;
    if (!first) return false;
    if (
      first.isBlock &&
      from === to &&
      at.parent.isTextblock &&
      !at.parent.content.size &&
      !at.parent.type.spec.code
    ) {
      from = at.before();
      to = at.after();
    }
    const before = tr.steps.length;
    if (frag.childCount === 1 && first.isText && !first.marks.length)
      tr.insertText(first.text, from, to);
    else tr.replaceRange(from, to, new model.Slice(frag, 0, 0));
    if (before === tr.steps.length) return false;
    if (opts.updateSelection !== false) {
      let end = tr.mapping.slice(before).map(to, 1);
      tr.mapping.maps.at(-1).forEach((a, b, c, d) => {
        end = d;
      });
      const point = tr.doc.resolve(end);
      if (
        first.isBlock &&
        first.isAtom &&
        point.nodeBefore?.type === first.type &&
        selections.NodeSelection.isSelectable(first)
      )
        tr.setSelection(
          selections.NodeSelection.create(tr.doc, end - first.nodeSize),
        );
      else tr.setSelection(selections.Selection.near(point, -1));
    }
    return true;
  }
  function changeAttrs(name, attrs) {
    const type = node(name);
    if (!type) return false;
    const s = tr.selection;
    let found = false;
    tr.doc.nodesBetween(s.from, s.to, (n, pos) => {
      if (n.type !== type) return;
      found = true;
      tr.setNodeMarkup(pos, undefined, { ...n.attrs, ...attrs });
    });
    return found;
  }
  function toggleList(target, item, keep, attrs) {
    const type = node(target),
      itemType = node(item);
    if (!type || !itemType) return false;
    const { $from } = tr.selection;
    for (let d = $from.depth; d > 0; --d) {
      const existing = $from.node(d);
      if (!existing.type.isInGroup("list")) continue;
      if (existing.type === type) return run(list.liftListItem(itemType));
      if (type.validContent(existing.content)) {
        tr.setNodeMarkup($from.before(d), type, attrs);
        return true;
      }
      if (
        !Array.from({ length: existing.childCount }, (_, i) =>
          existing.child(i),
        ).every((n) => itemType.validContent(n.content))
      )
        return false;
      const content = [];
      existing.forEach((n) => content.push(itemType.create(null, n.content)));
      const pos = $from.before(d),
        offset = tr.selection.from;
      tr.replaceWith(pos, pos + existing.nodeSize, type.create(attrs, content));
      return textSelection(offset);
    }
    return run(list.wrapInList(type, attrs));
  }
  const actions = {
    command: (fn) => fn(props),
    setMeta: (key, value) => {
      tr.setMeta(key, value);
      return true;
    },
    focus: (where, opts = {}) => {
      if (where === false) return true;
      focus = true;
      if (where === "end" || where === "start" || where === true)
        tr.setSelection(
          where === "end"
            ? selections.Selection.atEnd(tr.doc)
            : selections.Selection.atStart(tr.doc),
        );
      else if (typeof where === "number") textSelection(where);
      if (opts.scrollIntoView !== false) tr.scrollIntoView();
      return true;
    },
    blur: () => {
      if (!probe) editor.view?.dom.blur();
      return true;
    },
    setTextSelection: textSelection,
    setNodeSelection: (pos) => {
      if (!tr.doc.nodeAt(pos)) return false;
      tr.setSelection(selections.NodeSelection.create(tr.doc, pos));
      return true;
    },
    selectAll: () => {
      tr.setSelection(new selections.AllSelection(tr.doc));
      return true;
    },
    setContent: (data, opts = {}) => {
      const doc = editor.document(data, opts);
      tr.replaceWith(0, tr.doc.content.size, doc.content).setMeta(
        "preventUpdate",
        opts === false || opts.emitUpdate === false,
      );
      return true;
    },
    clearContent: (emitUpdate = true) => actions.setContent("", { emitUpdate }),
    insertContent: (data, opts) => insert(tr.selection, data, opts),
    insertContentAt: insert,
    deleteRange: ({ from, to }) => {
      tr.deleteRange(from, to);
      return true;
    },
    deleteSelection: () => run(cmd.deleteSelection),
    extendMarkRange: (name, attrs) => {
      const range = getMarkRange(tr.selection.$from, mark(name), attrs);
      return range && range.to >= tr.selection.to ? textSelection(range) : true;
    },
    setMark: (name, attrs) => {
      const type = mark(name),
        s = tr.selection;
      if (!type || !cmd.toggleMark(type, attrs)(currentState())) return false;
      const m = type.create({
        ...getAttributes(currentState(), type.name),
        ...attrs,
      });
      if (s.empty) tr.addStoredMark(m);
      else tr.addMark(s.from, s.to, m);
      return true;
    },
    unsetMark: (name, opts = {}) => {
      const type = mark(name),
        s = tr.selection;
      if (!type) return false;
      const range =
        s.empty && opts.extendEmptyMarkRange ? getMarkRange(s.$from, type) : s;
      if (range) tr.removeMark(range.from, range.to, type);
      tr.removeStoredMark(type);
      return true;
    },
    toggleMark: (name, attrs, opts) =>
      isActive(currentState(), mark(name)?.name, attrs)
        ? actions.unsetMark(name, opts)
        : actions.setMark(name, attrs),
    setNode: (name, attrs) =>
      !!node(name) && run(cmd.setBlockType(node(name), attrs)),
    toggleNode: (name, off, attrs) =>
      isActive(currentState(), node(name).name, attrs)
        ? actions.setNode(off)
        : actions.setNode(name, attrs),
    updateAttributes: changeAttrs,
    resetAttributes: (name, keys) =>
      changeAttrs(
        name,
        Object.fromEntries(
          []
            .concat(keys)
            .map((k) => [k, node(name)?.defaultAttrs?.[k] ?? null]),
        ),
      ),
    wrapIn: (name, attrs) => run(cmd.wrapIn(node(name), attrs)),
    lift: () => run(cmd.lift),
    toggleWrap: (name, attrs) =>
      ancestor(tr.selection.$from, node(name), attrs)
        ? run(cmd.lift)
        : actions.wrapIn(name, attrs),
    clearNodes: () => actions.setNode("paragraph") || run(cmd.lift),
    toggleList,
    splitListItem: (name, attrs) => {
      const type = node(name);
      const { $from } = tr.selection;
      if ($from.depth < 2 || $from.node(-1).type !== type) return false;
      // ProseMirror carries the item attributes by default. Let the schema
      // initialize attributes the extension opts out of carrying (e.g. checked).
      const next = { ...$from.node(-1).attrs };
      for (const field of editor.extensionManager.attributes) {
        if (field.type === type.name && field.attribute.keepOnSplit === false)
          delete next[field.name];
      }
      return run(list.splitListItem(type, { ...next, ...attrs }));
    },
    sinkListItem: (name) => run(list.sinkListItem(node(name))),
    liftListItem: (name) => run(list.liftListItem(node(name))),
    joinItemForward: () => {
      const at = tr.selection.$from;
      if (at.depth < 3) return false;
      const row = at.node(-1),
        group = at.node(-2);
      if (!group.type.isInGroup("list")) return false;
      const child = tr.doc.resolve(at.after()).nodeAfter;
      if (child?.type.isInGroup("list")) {
        // Promote the first nested item and retain its siblings as a list.
        const contents = child.firstChild.content;
        const tail = child.content.cut(child.firstChild.nodeSize);
        const next = tail.size
          ? contents.append(model.Fragment.from(child.copy(tail)))
          : contents;
        if (!row.canReplace(at.index(-1) + 1, at.index(-1) + 2, next))
          return false;
        tr.replaceWith(at.after(), at.after() + child.nodeSize, next);
        return true;
      }
      const boundary = at.after(-1);
      const sibling = tr.doc.resolve(boundary).nodeAfter;
      if (
        sibling?.type === row.type &&
        sibling.firstChild?.isTextblock &&
        at.parent.canAppend(sibling.firstChild)
      ) {
        tr.join(boundary, 2);
        return true;
      }
      const end = at.after(-2),
        following = tr.doc.resolve(end).nodeAfter;
      if (
        !following?.isTextblock ||
        !row.type.validContent(model.Fragment.from(following))
      )
        return false;
      tr.delete(end, end + following.nodeSize).insert(
        end - 1,
        row.type.create(null, following),
      );
      return true;
    },
    undoInputRule: () => editor.undoInputRule(probe),
  };
  for (const key of [
    "joinBackward",
    "joinForward",
    "joinTextblockBackward",
    "joinTextblockForward",
    "exitCode",
    "splitBlock",
    "newlineInCode",
    "createParagraphNear",
    "liftEmptyBlock",
    "selectParentNode",
  ])
    actions[key] = () => run(cmd[key]);
  for (const [key, make] of Object.entries(editor.extensionManager.commands))
    actions[key] = (...args) => make(...args)(props);
  function finish() {
    if (!probe) {
      if (
        !tr.getMeta("preventDispatch") &&
        (tr.steps.length ||
          tr.selectionSet ||
          tr.storedMarksSet ||
          Object.keys(tr.meta).length ||
          tr.scrolledIntoView)
      )
        editor.dispatchTransaction(tr);
      if (focus) editor.view?.focus();
    }
    return ok;
  }
  function sequence(outer) {
    const chain = { run: () => (outer ? finish() : ok) };
    for (const k of Object.keys(actions))
      chain[k] = (...args) => {
        if (actions[k](...args) === false) ok = false;
        return chain;
      };
    return chain;
  }
  const props = {
    editor,
    get state() {
      return currentState();
    },
    get tr() {
      return tr;
    },
    view: editor.view,
    dispatch,
    commands: actions,
    chain: () => sequence(false),
    can: () => editor.can(),
  };
  return { actions, props, sequence, finish };
}
module.exports = { session, isActive, getAttributes, getMarkRange };
