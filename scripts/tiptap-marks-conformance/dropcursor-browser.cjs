"use strict";
const assert = require("node:assert/strict");
require("./cursor-browser.cjs")("dropcursor", async (page, candidate) => {
  const observations = await page.evaluate(async (candidate) => {
    const rows = [];
    function check(ok) {
      if (!ok) throw Error(JSON.stringify(rows));
    }
    const hint = () => document.querySelector(".hint");
    function fire(type, opts) {
      view.dom.dispatchEvent(
        new DragEvent(type, { bubbles: true, cancelable: true, ...opts }),
      );
    }
    function drag() {
      const rect = view.dom.firstChild.getBoundingClientRect();
      fire("dragover", { clientX: rect.left + 4, clientY: rect.top + 1 });
      const line = hint();
      if (!line) return null;
      const box = line.getBoundingClientRect();
      return [
        line.classList.contains("prosemirror-dropcursor-block"),
        line.style.backgroundColor,
        box.width,
        box.height,
        line.style.pointerEvents,
      ];
    }
    const blocks = "<hr><hr>";
    start(blocks);
    rows.push(drag());
    check(rows.at(-1)[0] && rows.at(-1)[3] === 3);
    const first = hint();
    fire("dragleave", { relatedTarget: view.dom.firstChild });
    rows.push(hint() === first);
    fire("dragleave");
    rows.push(!hint());
    start("<p>Letters here</p>", {
      dropcursor: { class: "hint", color: false, width: 2 },
    });
    rows.push(drag());
    check(rows.at(-1)[0] === false && rows.at(-1)[2] === 2);
    fire("dragend");
    await new Promise((resolve) => setTimeout(resolve, 60));
    rows.push(!hint());
    editor.setEditable(false);
    rows.push(drag());
    start(blocks);
    view.posAtCoords = () => ({ pos: 1, inside: 0 });
    for (const rule of [
      true,
      (_view, hit, event) => hit.inside === 0 && event.type === "dragover",
      false,
    ]) {
      editor.schema.nodes.horizontalRule.spec.disableDropCursor = rule;
      rows.push(drag());
    }
    check(rows.at(-1)?.[3] === 3);
    if (candidate) {
      editor.schema.nodes.horizontalRule.spec.disableDropCursor = true;
      check(drag() === null && !hint());
      editor.schema.nodes.horizontalRule.spec.disableDropCursor = false;
      drag();
      editor.destroy();
      check(!hint());
    }
    start("<p>After</p><hr>");
    view.posAtCoords = () => ({ pos: 2, inside: 0 });
    view.dragging = {
      slice: new Slice(
        Fragment.from(editor.schema.node("horizontalRule")),
        0,
        0,
      ),
      move: false,
    };
    rows.push(drag());
    check(rows.at(-1)[0]);
    fire("dragleave");
    start(blocks);
    document.querySelector("main").style.transform = "scale(1.5)";
    view.posAtCoords = () => ({ pos: 1, inside: 0 });
    drag();
    const r = hint().getBoundingClientRect();
    const prev = view.dom.firstChild.getBoundingClientRect();
    const next = view.dom.lastChild.getBoundingClientRect();
    check(Math.abs((r.top + r.bottom - prev.bottom - next.top) / 2) < 1);
    rows.push([r.width, r.height]);
    return rows;
  }, candidate);
  assert.deepEqual(observations.slice(1, 3), [true, true]);
  assert.deepEqual(observations.slice(4, 8), [true, null, null, null]);
  return observations;
});
