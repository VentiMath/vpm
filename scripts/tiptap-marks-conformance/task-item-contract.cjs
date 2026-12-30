"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, subject) {
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default;
  const list = load("@tiptap/extension-task-list").default;
  const out = [];
  for (const nested of [true, false])
    for (const custom of [false, true]) {
      const name = custom ? "step" : "taskItem",
        parent = custom ? "steps" : "taskList";
      const item = subject
        .extend({ name })
        .configure({
          nested,
          taskListTypeName: parent,
          HTMLAttributes: custom ? { class: "step" } : {},
        });
      const s = getSchema([
        kit,
        list.extend({ name: parent }).configure({ itemTypeName: name }),
        item,
      ]);
      const node = s.nodes[name],
        spec = node.spec;
      const ctx = {
        type: node,
        name,
        options: item.options,
        editor: { schema: s },
      };
      const actions = subject.config.addKeyboardShortcuts.call(ctx);
      const rule = subject.config.addInputRules.call(ctx)[0];
      out.push(
        name,
        spec.content,
        spec.defining,
        Object.keys(actions).sort(),
        spec.parseDOM[0].tag,
        spec.parseDOM[0].priority,
      );
      for (const pre of ["", " ", "a ", "\t", "- "])
        for (const mid of ["", " ", "x", "X", "✓", "  "])
          for (const end of ["", " ", "\t", "  "]) {
            const match = rule.find.exec(pre + "[" + mid + "]" + end);
            out.push(match ? [...match] : null);
          }
      for (const raw of [null, "", "true", "false", "yes", "1", "TRUE"]) {
        const el = {
          getAttribute: (k) => (k === "data-checked" ? raw : null),
          hasAttribute: (k) => k === "data-checked" && raw !== null,
        };
        const attrs = spec.parseDOM[0].getAttrs(el);
        const task = node.createAndFill(attrs);
        out.push(task.toJSON(), spec.toDOM(s.nodeFromJSON(task.toJSON())));
      }
    }
  return out;
}
contract("task-item", "TaskItem", probe).catch(fail);
