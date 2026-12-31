"use strict";
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { cursorHost } = require("./cursor-host.cjs");
function inspect(
  { GapCursor: G, gapCursor },
  { Schema },
  { Selection, EditorState },
) {
  const plugin = gapCursor();
  const rows = [];
  const schema = new Schema({
    nodes: {
      doc: { content: "block+" },
      p: { content: "text*", group: "block" },
      text: {},
      hr: { group: "block" },
      image: { group: "block", selectable: false },
      quote: { group: "block", content: "block+" },
      panel: { group: "block", content: "block+", isolating: true },
      blocked: { group: "block", content: "block+", allowGapCursor: false },
    },
  });
  const n = (type, children) => schema.node(type, null, children);
  const hr = n("hr"),
    img = n("image"),
    p = n("p", [schema.text("ab")]);
  const choices = [
    hr,
    img,
    p,
    n("quote", [hr, hr]),
    n("quote", [p, hr]),
    n("panel", [p]),
    n("blocked", [hr, hr]),
  ];
  for (const a of choices)
    for (const b of choices)
      for (const c of choices) {
        const doc = n("doc", [a, b, c]);
        for (let i = 0; i <= doc.content.size; i++) {
          const pos = doc.resolve(i);
          const valid = G.valid(pos);
          const row = [doc.toString(), i, valid];
          // Arrow handlers ask for a gap at a block boundary. Inside text,
          // endOfTextblock owns movement. Check validity at every position.
          if (!pos.parent.inlineContent)
            for (const dir of [-1, 1])
              for (const advance of [false, true]) {
                const hit = G.findGapCursorFrom(pos, dir, advance);
                row.push(hit?.pos ?? -1);
              }
          if (valid) {
            const sel = new G(pos);
            const state = EditorState.create({ doc, selection: sel });
            assert.ok(sel.eq(Selection.fromJSON(doc, sel.toJSON())));
            const tr = state.tr.insert(0, hr);
            const mapped = sel.map(tr.doc, tr.mapping);
            assert.deepEqual(
              sel.getBookmark().map(tr.mapping).resolve(tr.doc).toJSON(),
              mapped.toJSON(),
            );
            row.push(mapped.head, sel.content().size, sel.visible);
          }
          rows.push(row);
        }
      }
  const doc = n("doc", [hr, hr]);
  for (let i = 0; i <= 2; i++) {
    const pos = doc.resolve(i);
    const state = EditorState.create({ doc, selection: new G(pos) });
    const view = {
      state,
      editable: true,
      dispatch(tr) {
        rows.push([tr.doc.toString(), tr.selection.toJSON()]);
      },
    };
    for (const inside of [-1, 0, 1]) {
      view.posAtCoords = () => ({ inside });
      rows.push(plugin.props.handleClick(view, i, { clientX: 0, clientY: 0 }));
    }
    rows.push(
      plugin.props.handleDOMEvents.beforeinput(view, {
        inputType: "insertCompositionText",
      }),
    );
  }
  return rows;
}
async function main() {
  const host = cursorHost("gapcursor");
  try {
    if (process.argv[2] === "control") {
      const results = inspect(
        host.load(host.reference),
        host.load("@tiptap/pm/model"),
        host.load("@tiptap/pm/state"),
      );
      process.stdout.write(JSON.stringify(results));
      return;
    }
    const expected = JSON.parse(
      execFileSync(process.execPath, [__filename, "control"], {
        encoding: "utf8",
        maxBuffer: 4e6,
      }),
    );
    const { pathToFileURL } = require("node:url");
    const esm = (name) =>
      import(
        pathToFileURL(
          host.temp + "/node_modules/@tiptap/pm/dist/" + name + "/index.js",
        ).href
      );
    for (const args of [
      [
        host.load(host.subject),
        host.load("@tiptap/pm/model"),
        host.load("@tiptap/pm/state"),
      ],
      [await host.esm(), await esm("model"), await esm("state")],
    ]) {
      const actual = inspect(...args);
      assert.equal(actual.length, expected.length);
      for (const [i, row] of actual.entries())
        assert.deepEqual(
          row,
          expected[i],
          "Mismatch at " + i + " " + JSON.stringify([row, expected[i]]),
        );
    }
    console.log(
      expected.length,
      "gap cursor cases agree in both module formats",
    );
  } finally {
    host.close();
  }
}
main().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
