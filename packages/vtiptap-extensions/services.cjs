"use strict";

// Take all plugins from the editor's module graph. The editor and the
// commands must agree on plugin keys and selection classes.
module.exports = function services(
  { Extension, callOrReturn, getExtensionField },
  pm,
) {
  const historyCommand =
    (run) =>
    () =>
    ({ state, dispatch }) =>
      run(state, dispatch);
  const UndoRedo = Extension.create({
    name: "undoRedo",
    addOptions: () => ({ depth: 100, newGroupDelay: 500 }),
    addProseMirrorPlugins() {
      return [pm.history(this.options)];
    },
    addCommands: () => ({
      undo: historyCommand(pm.undo),
      redo: historyCommand(pm.redo),
    }),
    addKeyboardShortcuts() {
      const undo = () => this.editor.commands.undo();
      const redo = () => this.editor.commands.redo();
      return {
        "Mod-z": undo,
        "Shift-Mod-z": redo,
        "Mod-y": redo,
        "Mod-я": undo,
        "Shift-Mod-я": redo,
      };
    },
  });
  const Dropcursor = Extension.create({
    name: "dropCursor",
    addOptions: () => ({ color: "currentColor", width: 1, class: undefined }),
    addProseMirrorPlugins() {
      return [pm.dropCursor(this.options)];
    },
  });
  const Gapcursor = Extension.create({
    name: "gapCursor",
    addProseMirrorPlugins: () => [pm.gapCursor()],
    extendNodeSchema(node) {
      const { name, options, storage } = node;
      const rule = getExtensionField(node, "allowGapCursor", {
        name,
        options,
        storage,
      });
      return { allowGapCursor: callOrReturn(rule) };
    },
  });
  const skipTrailingNodeMeta = "skipTrailingNode";
  const TrailingNode = Extension.create({
    name: "trailingNode",
    addOptions: () => ({ node: undefined, notAfter: [] }),
    addProseMirrorPlugins() {
      const { node, notAfter } = this.options;
      const excluded = new Set([].concat(notAfter));
      return [
        new pm.Plugin({
          key: new pm.PluginKey(this.name),
          appendTransaction(batch, prev, state) {
            if (batch.some((t) => t.getMeta(skipTrailingNodeMeta))) return null;
            const { doc, schema } = state;
            const type = node
              ? schema.nodes[node]
              : schema.topNodeType.contentMatch.defaultType;
            if (
              !type ||
              type === doc.lastChild?.type ||
              excluded.has(doc.lastChild?.type.name)
            )
              return null;
            // Respect custom document rules, including a single-block root.
            if (!doc.canReplaceWith(doc.childCount, doc.childCount, type))
              return null;
            const end = type.createAndFill();
            return end ? state.tr.insert(doc.content.size, end) : null;
          },
        }),
      ];
    },
  });
  return {
    UndoRedo,
    Dropcursor,
    Gapcursor,
    TrailingNode,
    skipTrailingNodeMeta,
  };
};
