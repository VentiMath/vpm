"use strict";
const assert = require("node:assert/strict"),
  { fixture, questions, ask } = require("./questions.cjs");
const candidate = fixture("vclack-core"),
  reference = require("@clack/core");
(async () => {
  let count = 0;
  for (const columns of [8, 16, 20, 25, 31, 40, 80])
    for (const text of [
      "Install menu?",
      "Write design tokens to src/theme/tokens.css",
      "More information\non another line",
      "Template path",
      "Select a theme",
      "Test 😀 emoji",
      "中文",
      "A".repeat(70),
    ]) {
      const render = (api) =>
        api.wrapTextWithPrefix({ columns }, text, "│  ", "◇  ");
      assert.equal(render(candidate), render(reference));
      count++;
    }
  for (const question of questions) {
    const before = await ask(reference, true, question),
      now = await ask(candidate, true, question);
    assert.deepEqual(
      now.frames,
      before.frames,
      JSON.stringify(question) +
        " " +
        JSON.stringify([before.frames, now.frames]),
    );
  }
  console.log(
    questions.length +
      " interactive state traces and " +
      count +
      " prefixed lines matched",
  );
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
