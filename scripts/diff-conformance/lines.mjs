import assert from "node:assert/strict";
import * as current from "diff";
import * as app from "diff-app";
import { diffLines } from "../../packages/vdiff/index.mjs";

let seed = 79247;
const pick = (n) =>
  (((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2 ** 32) * n) | 0;
function passage() {
  const parts = ["", "a", " a ", "A", "b", "α", "😀", "\t", "\\sum", "x\rY"];
  let text = "";
  for (let n = pick(9); n; n--) {
    text += parts[pick(parts.length)];
    if (n > 1 || pick(2)) text += pick(3) ? "\n" : "\r\n";
  }
  return text;
}
for (let i = 0; i < 4096; i++) {
  const a = passage(),
    b = passage();
  const options = {
    ignoreCase: !!(i & 1),
    ignoreWhitespace: !!(i & 2),
    ignoreNewlineAtEof: !!(i & 4),
    stripTrailingCr: !!(i & 8),
    newlineIsToken: !!(i & 16),
    oneChangePerToken: !!(i & 32),
  };
  if (i % 5 === 1) options.maxEditLength = pick(9);
  const plain = diffLines(a, b);
  assert.deepEqual(plain, app.diffLines(a, b));
  assert.deepEqual(plain, current.diffLines(a, b));
  assert.equal(
    plain
      .filter((c) => !c.added)
      .map((c) => c.value)
      .join(""),
    a,
  );
  assert.equal(
    plain
      .filter((c) => !c.removed)
      .map((c) => c.value)
      .join(""),
    b,
  );
  const result = diffLines(a, b, options);
  try {
    assert.deepEqual(result, current.diffLines(a, b, options));
  } catch (error) {
    console.error({ i, a, b, options });
    throw error;
  }
}
console.log(
  "4096 line pairs match both default controls and the current option matrix.",
);
