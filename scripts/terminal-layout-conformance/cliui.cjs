"use strict";
const assert = require("node:assert/strict");
const { fixture, command } = require("./command.cjs");
const { candidate } = require("./callers.cjs");
const original = fixture("cliui"),
  cliui = candidate("vcliui");
const baseline = command({});
let calls = 0;
const run = command({
  "yargs-parser": candidate("vyargs-parser"),
  cliui: (options) => {
    calls++;
    return cliui(options);
  },
});
let screens = 0;
for (const args of [[], ["--help"], ["init", "--help"]]) {
  for (let width = 8; width <= 150; width++) {
    const before = calls;
    const expected = baseline(args, width);
    const got = run(args, width);
    assert.ok(calls > before);
    assert.deepEqual(got, expected, JSON.stringify({ args, width }));
    screens++;
  }
}
let layouts = 0;
for (const width of [14, 20, 24, 45, 80, 120]) {
  for (const spec of [
    ["--save", "Save worker directory"],
    [
      { text: "publicDir", width: 13, padding: [0, 2, 0, 2] },
      "Relative path to the public directory",
    ],
    [{ text: "[boolean]", align: "right", padding: [0, 0, 0, 2] }],
    [{ text: "MSW", align: "center", padding: [1, 1, 1, 1] }],
    ["\x1b[32m--cwd\x1b[39m", "Custom directory"],
    ["a", "b", "c"],
    ["name\tvalue\nlonger\ttwo words"],
    ["one\n\ntwo"],
    [{ text: "Usage", border: true, padding: [1, 1, 1, 1] }],
  ]) {
    const render = (library) => {
      const ui = library({ width });
      ui.div(...structuredClone(spec));
      return ui.toString();
    };
    assert.equal(
      render(cliui),
      render(original),
      JSON.stringify({ width, spec }),
    );
    layouts++;
  }
}
function resize(lib) {
  const field = { text: "alpha beta gamma" };
  return [6, 48].map((width) => {
    const ui = lib({ width });
    ui.div(field);
    return ui.toString();
  });
}
assert.deepEqual(resize(original), [
  "alpha\nbeta\ngamma",
  "alpha\nbeta\ngamma",
]);
assert.deepEqual(resize(cliui), ["alpha\nbeta\ngamma", "alpha beta gamma"]);
console.log({ screens, layouts, sharedColumn: "reflowed" });
