"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, subject) {
  const core = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default.configure({ blockquote: false });
  const rows = [subject.options];
  for (const name of ["blockquote", "citation"]) {
    const ext = subject
      .extend({ name })
      .configure({ HTMLAttributes: { class: "quote", lang: "fr" } });
    const s = core.getSchema([kit, ext]),
      type = s.nodes[name];
    const ctx = { type, name, options: ext.options };
    const { group, defining, content, parseDOM } = type.spec;
    const rich = s.node("paragraph", null, [
      s.text("proof ", [s.mark("italic")]),
      s.text("π", [s.mark("bold")]),
    ]);
    const n = type.createChecked(null, [
      rich,
      type.createChecked(null, rich),
      s.node("codeBlock", null, s.text(" x")),
    ]);
    const restored = s.nodeFromJSON(n.toJSON());
    restored.check();
    rows.push(
      content,
      group,
      defining,
      parseDOM[0].tag,
      restored.toJSON(),
      type.spec.toDOM(restored),
    );
    const commands = Object.fromEntries(
      ["wrapIn", "toggleWrap", "lift"].map((k) => [
        k,
        (...args) => [k, ...args],
      ]),
    );
    const api = ext.config.addCommands.call(ctx);
    for (const k of Object.keys(api).sort())
      rows.push(k, api[k]()({ commands }));
    const [rule] = ext.config.addInputRules.call(ctx);
    for (const a of [" ", ">", "x", "\t", "\n", "🙂", ""])
      for (const b of ["", ">", ">>", "\u00a0>", "> "])
        for (const c of ["", " ", "\t", "\n", "  ", "x"])
          rows.push(rule.find.test(a + b + c));
  }
  return rows;
}
contract("blockquote", "Blockquote", probe, ["current"]).catch(fail);
