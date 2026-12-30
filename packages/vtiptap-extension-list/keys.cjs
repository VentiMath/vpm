"use strict";

// Resolve the nearest item so a task nested inside a bullet list uses the
// task schema for indentation and splitting, and vice versa.
function itemAt(pos, types) {
  for (let d = pos.depth - 1; d > 0; d--) {
    const match = types.find((t) => t.itemName === pos.node(d).type.name);
    if (match && match.wrapperNames.includes(pos.node(d - 1).type.name))
      return { depth: d, name: match.itemName };
  }
}

function bindKeys(editor, types) {
  const back = () => {
    const { empty, $from: at } = editor.state.selection;
    if (!empty || at.parentOffset || !at.parent.isTextblock) return false;
    const item = itemAt(at, types);
    if (item) {
      if (at.index(item.depth) !== 0) return false;
      // An immediate Backspace after automatic wrapping restores the
      // characters the user typed, before considering indentation.
      if (editor.commands.undoInputRule()) return true;
      return editor.commands.liftListItem(item.name);
    }
    return afterList(editor, types, true);
  };
  const forward = () => {
    const { empty, $from: at } = editor.state.selection;
    if (
      !empty ||
      !at.parent.isTextblock ||
      at.parentOffset !== at.parent.content.size
    )
      return false;
    const item = itemAt(at, types);
    if (!item) return false;
    const listDepth = item.depth - 1;
    const last = at.index(listDepth) === at.node(listDepth).childCount - 1;
    if (
      at.node(item.depth).childCount > 1 &&
      at.node(item.depth).maybeChild(at.index(item.depth) + 1)?.isTextblock
    )
      return false;
    if (
      last &&
      listDepth > 1 &&
      at.index(item.depth) === at.node(item.depth).childCount - 1
    )
      return editor.commands.joinTextblockForward();
    return editor.commands.joinItemForward();
  };
  return {
    Backspace: back,
    "Mod-Backspace": back,
    Delete: forward,
    "Mod-Delete": forward,
    Tab: () => {
      const item = itemAt(editor.state.selection.$from, types);
      return item
        ? editor.commands.sinkListItem(item.name)
        : afterList(editor, types, false);
    },
  };
}

function afterList(editor, types, backspace) {
  const { state } = editor,
    { $from: at, empty } = state.selection;
  if (!empty || at.parentOffset || !at.parent.isTextblock || at.depth < 1)
    return false;
  const before = state.doc.resolve(at.before()).nodeBefore;
  if (!before || !types.some((t) => t.wrapperNames.includes(before.type.name)))
    return false;
  if (backspace) return editor.commands.joinTextblockBackward();
  // Tab attaches the complete block to the last item without flattening it.
  const item = before.lastChild;
  if (!item?.canReplaceWith(item.childCount, item.childCount, at.parent.type))
    return false;
  const start = at.before(),
    destination = start - 2;
  return editor.commands.command(({ tr, commands }) => {
    tr.delete(start, at.after()).insert(destination, at.parent);
    return commands.setTextSelection(destination + 1);
  });
}
module.exports = { bindKeys };
