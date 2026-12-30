"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, subject) {
  const core = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default;
  const item = load("@tiptap/extension-task-item").default;
  const records = [];
  for (const [name, child] of [
    ["taskList", "taskItem"],
    ["agenda", "step"],
  ]) {
    const list = subject
      .extend({ name })
      .configure({
        itemTypeName: child,
        HTMLAttributes: { class: "tasks", lang: "fr" },
      });
    const row = item
      .extend({ name: child })
      .configure({ nested: true, taskListTypeName: name });
    const s = core.getSchema([kit, list, row]);
    const t = s.nodes[name];
    const c = {
      name,
      type: t,
      options: list.options,
      editor: { commands: { toggleTaskList: () => true } },
    };
    records.push(
      t.spec.content,
      t.spec.group,
      t.spec.parseDOM[0].tag,
      t.spec.parseDOM[0].priority,
    );
    const keys = subject.config.addKeyboardShortcuts.call(c);
    records.push(Object.keys(keys), keys["Mod-Shift-9"]());
    const toggle = subject.config.addCommands.call(c).toggleTaskList();
    records.push(toggle({ commands: { toggleList: (...args) => args } }));
    const para = s.node("paragraph", null, s.text("Step"));
    const done = s.node(child, { checked: true }, para);
    const inner = t.createChecked(null, done);
    const todo = s.node(child, { checked: false }, [para, inner]);
    const doc = s.node("doc", null, t.createChecked(null, [done, todo]));
    const restored = s.nodeFromJSON(doc.toJSON());
    restored.check();
    records.push(restored.toJSON(), t.spec.toDOM(restored.firstChild));
  }
  return records;
}
contract("task-list", "TaskList", probe).catch(fail);
