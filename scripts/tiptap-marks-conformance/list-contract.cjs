"use strict";
const assert = require("node:assert/strict");
const { contract, fail } = require("./editor-host.cjs");
function inspect(load, api) {
  const { Editor, getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({
    bulletList: false,
    listItem: false,
    listKeymap: false,
    orderedList: false,
    trailingNode: false,
  });
  const { BulletList, OrderedList, ListItem, ListKeymap } = api;
  const ext = [kit, BulletList, OrderedList, ListItem, ListKeymap];
  const schema = getSchema(ext),
    rows = [...ext.slice(1).map((e) => e.options)];
  for (const type of [null, "1", "I", "i", "a", "A"])
    for (const start of [0, 1, 2, 12]) {
      const ol = schema.nodes.orderedList,
        list = ol.createAndFill({ type, start });
      rows.push([list.toJSON(), ol.spec.toDOM(list)]);
    }
  for (const str of [
    "- ",
    "* ",
    " + ",
    " 5. ",
    "13. ",
    "12) ",
    "1. a\n2. b",
    "3) c\r\n4) d",
    "1. x\n3. y",
    "I. one\nII. two",
    "a. one\nb. two\nc. three",
    "1. A\n\n2. B",
    "1. two\nend",
    "2. <strong>",
    "3. γ\n4. δ",
  ]) {
    rows.push([
      api.bulletListInputRegex.test(str),
      api.orderedListInputRegex.test(str),
      api.parsePlainTextOrderedListPaste(str),
    ]);
  }
  // Include every transition between the supported letter labels, with
  // potential Roman starts interpreted by the upstream control.
  for (const alphabet of [
    "abcdefghijklmnopqrstuvwxyz",
    "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  ]) {
    const letters = Array.from(alphabet);
    const labels = [
      ...letters,
      ...letters.flatMap((a) => letters.map((b) => a + b)),
    ];
    for (let i = 1; i < labels.length; i++) {
      rows.push(
        api.parsePlainTextOrderedListPaste(
          labels[i - 1] + ") One\n" + labels[i] + ") Two",
        ),
      );
    }
  }
  const doc = {
    type: "doc",
    content: ["abc", "def", "ghi"].map((text) => ({
      type: "paragraph",
      content: [{ type: "text", text, marks: [{ type: "bold" }] }],
    })),
  };
  for (let from = 1; from <= 4; from++)
    for (const to of [from, 8, 14])
      for (const first of ["toggleBulletList", "toggleOrderedList"]) {
        const e = new Editor({ element: null, extensions: ext, content: doc });
        try {
          e.commands.setTextSelection({ from, to });
          for (const cmd of [
            first,
            "toggleOrderedList",
            "toggleBulletList",
            "toggleBulletList",
          ]) {
            const prev = e.getJSON(),
              available = e.can()[cmd]();
            assert.deepEqual(e.getJSON(), prev);
            const ok = e.commands[cmd]();
            e.state.doc.check();
            rows.push([available, ok, e.getJSON(), e.state.selection.toJSON()]);
          }
        } finally {
          e.destroy();
        }
      }
  return rows;
}
contract("list", null, inspect, ["current"]).catch(fail);
