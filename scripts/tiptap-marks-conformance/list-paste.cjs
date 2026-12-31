"use strict";
const assert = require("node:assert/strict");

// Exercise the installed StarterKit path, including browser clipboard parsing.
// Return the full HTML and JSON for comparison with the pinned editor.
module.exports = async function listPaste(page) {
  const rows = [];
  async function capture(input, paste) {
    const state = await page.evaluate(
      ({ input, paste }) => {
        const { view } = editor;
        editor.commands.setContent(paste ? "<p></p>" : input, { emitUpdate: false });
        if (paste) {
          editor.commands.setTextSelection(1);
          view.focus();
          const data = new DataTransfer();
          data.setData(
            input.startsWith("<") ? "text/html" : "text/plain",
            input,
          );
          view.dom.dispatchEvent(
            new ClipboardEvent("paste", {
              clipboardData: data,
              bubbles: true,
              cancelable: true,
            }),
          );
        }
        editor.state.doc.check();
        return [editor.getHTML(), editor.getJSON()];
      },
      { input, paste },
    );
    rows.push([input, paste, ...state]);
    return state[0];
  }
  const styles = {
    "lower-alpha": "a",
    "upper-alpha": "A",
    "lower-latin": "a",
    "upper-latin": "A",
    "lower-roman": "i",
    "upper-roman": "I",
  };
  for (const paste of [false, true]) {
    for (const [style, type] of Object.entries(styles)) {
      const html = await capture(
        `<ol start="3"><li style="list-style-type:${style}">One</li><li style="list-style-type:${style}">Two</li></ol>`,
        paste,
      );
      assert.ok(html.includes(`<ol start="3" type="${type}">`), html);
    }
    for (const markup of [
      '<ol type="a"><li style="list-style-type:upper-roman">One</li></ol>',
      '<ol type="1"><li style="list-style-type:upper-roman">One</li></ol>',
      '<ol style="list-style-type:lower-alpha"><li style="list-style-type:upper-roman">One</li></ol>',
      '<ol><li>One</li><li style="list-style-type:upper-roman">Two</li></ol>',
      '<ol><li>One<ol><li style="list-style-type:upper-roman">Two</li></ol></li></ol>',
      '<ol> <!-- items --> <li style="list-style-type:upper-alpha">One<ol><li style="list-style-type:lower-roman">Two</li></ol></li></ol>',
    ])
      await capture(markup, paste);
  }
  for (const text of [
    "z) One\naa) Two",
    "aa) One\nab) Two",
    "AA. first\nAB. second",
    "az) One\nba) Two",
    "0. base\n1. step",
    "iv) four\nv) five",
    "i) a\nii) b",
    "3) a\n4) b",
    "1) a\n3) c",
    "No. text",
    "c) One\nd) Two",
    "a) One\nb) Two\nc) Three\nd) Four\ne) Five",
    "1. One",
    "aa. One\nprose",
    "aa) One\nac) Three",
    "A. One\nb. Two",
  ])
    await capture(text, true);
  return rows;
};
