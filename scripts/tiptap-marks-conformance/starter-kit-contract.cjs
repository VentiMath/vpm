"use strict";
const { contract, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
function inspect(load, subject) {
  const keys =
    "bold blockquote bulletList code codeBlock document dropcursor gapcursor hardBreak heading undoRedo horizontalRule italic listItem listKeymap link orderedList paragraph strike text underline trailingNode".split(
      " ",
    );
  const configs = [
    {},
    {
      bold: false,
      blockquote: false,
      code: false,
      codeBlock: false,
      italic: false,
      link: false,
      strike: false,
      underline: false,
      trailingNode: false,
    },
    ...keys.map((k) => ({ [k]: false })),
    ...keys.map((k, i) =>
      Object.fromEntries(keys.map((key, j) => [key, (i + j) % 3 ? false : {}])),
    ),
  ];
  const rows = configs.map((opts) => {
    const kit = subject.configure(opts);
    return kit.config.addExtensions.call(kit).map((e) => e.name);
  });
  const custom = subject.configure({
    heading: { levels: [1, 3] },
    horizontalRule: { HTMLAttributes: { class: "rule" } },
    undoRedo: { depth: 5 },
    link: { openOnClick: false },
    orderedList: { keepMarks: true },
    listKeymap: { listTypes: [] },
    dropcursor: { width: 3 },
  });
  const children = custom.config.addExtensions.call(custom);
  assert.equal(children.length, 22);
  rows.push(
    children.map((e) => [
      e.name,
      ...[
        "levels",
        "depth",
        "openOnClick",
        "keepMarks",
        "listTypes",
        "width",
        "HTMLAttributes",
      ].map((k) => e.options[k]),
    ]),
  );
  return rows;
}
contract("starter-kit", "StarterKit", inspect, ["current"]).catch(fail);
