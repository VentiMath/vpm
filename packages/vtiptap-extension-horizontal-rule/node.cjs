"use strict";

// The host fits block content to the selection. Splitting a text block
// already leaves the cursor in its second half. At a block boundary the
// newly inserted rule is selected instead, and needs a destination.
function movePastRule(
  tr,
  preferred,
  { Selection, TextSelection, NodeSelection },
) {
  const { $to } = tr.selection;
  const pos = $to.pos;
  let next = $to.nodeAfter;
  if (!next) {
    const { parent } = $to,
      index = $to.index();
    const fallback = parent.contentMatchAt(index).defaultType;
    for (const type of [tr.doc.type.schema.nodes[preferred], fallback]) {
      if (!type?.isTextblock || !parent.canReplaceWith(index, index, type))
        continue;
      next = type.createAndFill();
      if (next) {
        tr.insert(pos, next);
        break;
      }
    }
  }
  if (!next) return;
  let selection;
  if (next.isTextblock) selection = TextSelection.create(tr.doc, pos + 1);
  else if (NodeSelection.isSelectable(next))
    selection = NodeSelection.create(tr.doc, pos);
  else selection = Selection.near(tr.doc.resolve(pos), 1);
  tr.setSelection(selection).scrollIntoView();
}

// Typography can turn the first two hyphens into an em dash before the
// last keystroke. Underscores and asterisks require a terminating space.
const divider = /^(?:[-]{3}|—-|(?:_{3}|\*{3})\s)$/;

module.exports = function create({ Node, mergeAttributes, InputRule }, state) {
  return Node.create({
    name: "horizontalRule",
    group: "block",
    addOptions: () => ({ HTMLAttributes: {}, nextNodeType: "paragraph" }),
    parseHTML: () => [{ tag: "hr" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "hr",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      ];
    },
    addCommands() {
      const { type, options } = this;
      return {
        setHorizontalRule:
          () =>
          ({ tr, commands, dispatch }) => {
            const { from, to, node } = tr.selection;
            // A selected node (for instance, an image) must stay in the document.
            const at = node ? to : { from, to };
            const ok = commands.insertContentAt(at, type.create());
            if (ok && dispatch && tr.selection.node?.type === type)
              movePastRule(tr, options.nextNodeType, state);
            return ok;
          },
      };
    },
    addInputRules() {
      return [
        new InputRule({
          find: divider,
          handler: ({ range, chain }) =>
            chain().deleteRange(range).setHorizontalRule().run()
              ? undefined
              : null,
        }),
      ];
    },
  });
};
