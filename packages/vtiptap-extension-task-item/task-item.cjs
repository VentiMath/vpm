"use strict";
const inputRegex = /^\s*(\[([x ])?\])\s$/;

function readCheck(element) {
  const flag = element.getAttribute("data-checked");
  return flag === "" || flag === "true";
}

function taskView(options, merge) {
  return ({ node, view, editor, getPos, HTMLAttributes }) => {
    const doc = view.dom.ownerDocument;
    const row = doc.createElement("li");
    const control = doc.createElement("label");
    const box = doc.createElement("input");
    const indicator = doc.createElement("span");
    const body = doc.createElement("div");
    control.contentEditable = "false";
    box.type = "checkbox";
    // The application styles the adjacent span as the visible checkmark.
    indicator.setAttribute("aria-hidden", "true");
    control.append(box, indicator);
    row.append(control, body);
    const attrs = merge(options.HTMLAttributes, HTMLAttributes);
    for (const key of Object.keys(attrs)) {
      if (attrs[key] != null && key !== "data-checked")
        row.setAttribute(key, attrs[key]);
    }

    let current = node;
    function paint(next) {
      current = next;
      const checked = next.attrs.checked === true;
      box.checked = checked;
      row.dataset.checked = String(checked);
      const name =
        options.a11y?.checkboxLabel?.(next, checked) ??
        "Task item checkbox for " +
          (next.firstChild?.textContent || "empty task item");
      box.setAttribute("aria-label", name);
    }
    function toggle() {
      const checked = box.checked;
      if (!editor.isEditable) {
        if (!options.onReadOnlyChecked?.(current, checked)) paint(current);
        return;
      }
      const pos = getPos();
      if (typeof pos !== "number") {
        paint(current);
        return;
      }
      // Rows can move when another item is inserted or nested. Never
      // dispatch a stale position or overwrite a different row's fields.
      const state = view.state;
      const live = state.doc.nodeAt(pos);
      if (live !== current) {
        paint(current);
        return;
      }
      const attrs = { ...live.attrs, checked };
      view.dispatch(state.tr.setNodeMarkup(pos, live.type, attrs, live.marks));
      if (box.checked !== current.attrs.checked) paint(current);
    }
    const keepSelection = (e) => e.preventDefault();
    control.addEventListener("mousedown", keepSelection);
    box.addEventListener("change", toggle);
    paint(node);
    return {
      dom: row,
      contentDOM: body,
      update(next) {
        if (next.type !== current.type) return false;
        paint(next);
        return true;
      },
      destroy() {
        control.removeEventListener("mousedown", keepSelection);
        box.removeEventListener("change", toggle);
      },
    };
  };
}

function bind({ Node, mergeAttributes, wrappingInputRule }) {
  return Node.create({
    name: "taskItem",
    defining: true,
    addOptions: () => ({
      nested: false,
      taskListTypeName: "taskList",
      HTMLAttributes: {},
    }),
    content() {
      return this.options.nested ? "paragraph block*" : "paragraph+";
    },
    addAttributes() {
      return {
        checked: {
          default: false,
          keepOnSplit: false,
          parseHTML: readCheck,
          renderHTML: (attrs) => ({ "data-checked": attrs.checked === true }),
        },
      };
    },
    parseHTML() {
      return [{ tag: 'li[data-type="' + this.name + '"]', priority: 51 }];
    },
    renderHTML({ node, HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
        { "data-type": this.name },
      );
      const flag = node.attrs.checked === true ? "checked" : null;
      const box = ["input", { type: "checkbox", checked: flag }];
      return ["li", attrs, ["label", box, ["span"]], ["div", 0]];
    },
    addKeyboardShortcuts() {
      const { editor, name } = this;
      const actions = {
        Enter: () => editor.commands.splitListItem(name),
        "Shift-Tab": () => editor.commands.liftListItem(name),
      };
      if (this.options.nested)
        actions.Tab = () => editor.commands.sinkListItem(name);
      return actions;
    },
    addInputRules() {
      return [
        wrappingInputRule({
          find: inputRegex,
          type: this.type,
          getAttributes: (match) => ({ checked: match[2] === "x" }),
        }),
      ];
    },
    addNodeView() {
      return taskView(this.options, mergeAttributes);
    },
  });
}
module.exports = { bind, inputRegex };
