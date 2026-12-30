"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const {
  TaskItem,
  default: entry,
  inputRegex,
} = require("vtiptap-extension-task-item");
const { Node, getSchema } = require("@tiptap/core");
function schema(nested) {
  return getSchema([
    Node.create({ name: "doc", topNode: true, content: "block+" }),
    Node.create({ name: "paragraph", group: "block", content: "text*" }),
    Node.create({ name: "text", group: "inline" }),
    Node.create({
      name: "taskList",
      group: "block list",
      content: "taskItem+",
    }),
    TaskItem.configure({ nested }),
  ]);
}
test("one or more paragraphs in a flat list, a leading paragraph followed by blocks in nested mode", () => {
  assert.equal(TaskItem, entry);
  for (const nested of [false, true]) {
    const s = schema(nested);
    const p = s.node("paragraph", null, s.text("task"));
    const child = s.node(
      "taskList",
      null,
      s.node("taskItem", { checked: true }, p),
    );
    assert.throws(() => s.node("taskItem", null, child));
    if (nested)
      assert.equal(s.node("taskItem", null, [p, child]).lastChild, child);
    else assert.throws(() => s.node("taskItem", null, [p, child]));
    assert.equal(s.node("taskItem", null, [p, p]).attrs.checked, false);
  }
});
test("input shortcut must start a line and finish with one space", () => {
  for (const text of ["[x] ", "[] ", " [ ] ", "\t[x]\t"])
    assert(inputRegex.test(text));
  for (const text of ["[X] ", "[x]", "a [ ] ", "[  ] ", "[ ]  ", "[xx] "])
    assert(!inputRegex.test(text));
});
test("checked data from HTML and JSON stays consistent with the checkbox", () => {
  const flags = TaskItem.config.addAttributes.call(TaskItem).checked;
  assert.equal(flags.keepOnSplit, false);
  for (const flag of [null, "true", "false", "", "1", "0", "TRUE"]) {
    const checked = flag === "" || flag === "true";
    assert.equal(flags.parseHTML({ getAttribute: () => flag }), checked);
    assert.deepEqual(flags.renderHTML({ checked }), {
      "data-checked": checked,
    });
  }
  const {
    nodes: { taskItem },
  } = schema(true);
  for (const value of [false, true, "false", null]) {
    const html = taskItem.spec.toDOM(
      taskItem.createAndFill({ checked: value }),
    );
    assert.equal(html[1]["data-checked"], value === true);
    assert.equal(html[2][1][1].checked, value === true ? "checked" : null);
  }
});
test("Tab only nests when enabled and shortcuts follow the configured node name", () => {
  for (const nested of [true, false]) {
    const actions = TaskItem.config.addKeyboardShortcuts.call({
      options: { nested },
      editor: {
        commands: {
          splitListItem: (n) => n,
          liftListItem: (n) => n,
          sinkListItem: (n) => n,
        },
      },
      name: "step",
    });
    assert.equal("Tab" in actions, nested);
    for (const fn of Object.values(actions)) assert.equal(fn(), "step");
  }
});
