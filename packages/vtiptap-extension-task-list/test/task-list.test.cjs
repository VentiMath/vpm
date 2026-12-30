"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const { getSchema, Node } = require("@tiptap/core");
const { TaskList, default: entry } = require("vtiptap-extension-task-list");
test("the list accepts one or more configured rows and preserves other list types", () => {
  assert.equal(entry, TaskList);
  const steps = TaskList.extend({ name: "steps" }).configure({
    itemTypeName: "step",
    HTMLAttributes: { class: "plan" },
  });
  const s = getSchema([
    Node.create({ name: "doc", topNode: true, content: "block+" }),
    Node.create({ name: "text", group: "inline" }),
    Node.create({ name: "step", content: "text*" }),
    Node.create({ name: "taskItem", content: "text*" }),
    Node.create({ name: "paragraph", group: "block", content: "text*" }),
    TaskList,
    steps,
  ]);
  const a = s.node("step", null, s.text("A"));
  const list = s.node("steps", null, [a, a]);
  assert.throws(() => s.node("steps", null, []));
  assert.throws(() => s.node("taskList", null, [a]));
  assert.throws(() => s.node("steps", null, s.node("paragraph")));
  assert(list.type.isInGroup("list") && list.type.isBlock);
  assert.deepEqual(list.type.spec.toDOM(list), [
    "ul",
    { class: "plan", "data-type": "steps" },
    0,
  ]);
  assert.equal(list.type.spec.parseDOM[0].tag, 'ul[data-type="steps"]');
});
test("forward the host command's result and both names without dispatching separately", () => {
  const calls = [];
  const toggle = TaskList.config.addCommands
    .call({ name: "plan", options: { itemTypeName: "step" } })
    .toggleTaskList();
  for (const ok of [true, false]) {
    assert.equal(
      toggle({
        commands: {
          toggleList(...args) {
            calls.push(args);
            return ok;
          },
        },
      }),
      ok,
    );
  }
  assert.deepEqual(calls, [
    ["plan", "step"],
    ["plan", "step"],
  ]);
});
test("the shortcut runs the same toggle as the command palette", () => {
  let invoked = 0;
  const keys = TaskList.config.addKeyboardShortcuts.call({
    editor: {
      commands: {
        toggleTaskList() {
          invoked++;
          return false;
        },
      },
    },
  });
  assert.equal(keys["Mod-Shift-9"](), false);
  assert.equal(invoked, 1);
});
