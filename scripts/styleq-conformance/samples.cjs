"use strict";
// Generate independent inputs in a fixed order so each implementation gets
// the same repeated rules, overrides, nested arrays and dynamic variables.
module.exports = function samples(check) {
  let state = 69;
  const next = (limit) =>
    ((state = (Math.imul(1664525, state) + 1013904223) >>> 0) >>> 8) % limit;
  const pick = (values) => values[next(values.length)];
  const keys = [
    "display",
    "color",
    "padding",
    "alignItems",
    "gap",
    "--fg",
    "--space",
  ];
  const rules = [false, true, null, undefined, {}, { $$css: true }];
  for (let i = 0; i < 90; i++) {
    const compiled = next(3) !== 0;
    const rule = compiled
      ? { $$css: next(4) === 0 ? "source-" + i : true }
      : {};
    const n = 1 + next(6);
    for (let j = 0; j < n; j++)
      rule[pick(keys)] = compiled
        ? pick(["x" + i, "a b", null, "m" + j])
        : pick(["red", 0, "", 3, null, undefined]);
    rules.push(Object.freeze(rule));
  }
  for (let i = 0; i < 4000; i++) {
    const input = Array.from({ length: next(10) }, () => pick(rules));
    if (i % 3 === 0)
      input.push([false, [pick(rules), pick(rules)], pick(rules)]);
    check(input, i);
  }
};
