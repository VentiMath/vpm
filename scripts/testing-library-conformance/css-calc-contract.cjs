"use strict";
const a = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const app = require("node:module").createRequire(
  __dirname + "/css-app/package.json",
);
const controls = [app("@csstools/css-calc"), require("@csstools/css-calc")];
const v = require(directory("vcsstools-css-calc")),
  t = require(directory("vcsstools-css-tokenizer")),
  p = require(directory("vcsstools-css-parser-algorithms"));
const examples = [
  "calc(var(--inset, 0rem) + var(--spacing))",
  "min(100%, max(28dvh, calc(var(--gap) * 4)))",
  "calc(100dvw - var(--offset))",
  "calc(2 * var(--border-width))",
  "clamp(1rem, 1.5vw, 1.5rem)",
  "calc(env(safe-area-inset-bottom) + 6rem)",
  "calc(100% - 2rem)",
  "calc(25% * 4)",
  "calc(2px - 5%)",
  "calc(3 * (12px + 0px))",
  "min(2px,3px)",
  "clamp(1in,20px,2in)",
  "calc(1turn + 90deg)",
  "calc(1s + 250ms)",
  "calc(1khz + 25Hz)",
  "calc(12pt + 1in)",
  "calc(1 / 3)",
  "calc(1px * 2px)",
  "calc(1.25 * 4)",
  "rgb(calc(12 + 3) 10 20 / 50%)",
  "calc(12.5px / 2)",
  "calc(1px+2px)",
  "calc(1 - 2)",
  "calc(var(--x) + calc(1px + 2px))",
  "calc(1px + 2)",
  "min(5%, 2%)",
  "calc(1 / 0)",
  "calc(0 / 0)",
  "hypot(3px,4px)",
  "mod(-5px, 3px)",
  "abs(-5em)",
  "round(up, 3px, 2px)",
  "calc(12px + )",
  "calc(1px + 2px) solid red",
  "calc(-2 * 3.125em)",
  "calc(1 - 0.25)",
  "sin(90deg)",
  "calc(1 + 2 * 3)",
  "calc(50% / 2)",
  "calc(10% + 2%)",
];
for (const unit of ["", "px", "rem", "em", "vw", "dvh", "%", "deg", "ms"])
  for (let i = -12; i <= 12; i++)
    for (let op of ["+", "-", "*", "/"]) {
      const right = Math.abs(i) + 1;
      examples.push(
        "calc(" +
          i +
          unit +
          " " +
          op +
          " " +
          right +
          (op === "*" || op === "/" ? "" : unit) +
          ")",
      );
    }
for (const css of examples) {
  for (const options of [{}, { toCanonicalUnits: true }]) {
    const output = v.calc(css, options);
    for (const control of controls)
      a.equal(output, control.calc(css, options), css);
  }
  const groups = p.parseCommaSeparatedListOfComponentValues(
    t.tokenize({ css }),
  );
  a.equal(p.stringify(v.calcFromComponentValues(groups)), v.calc(css));
}
for (const control of controls) {
  const css = "calc(2\\45 5 * 3)";
  const ref = t.tokenize({ css: control.calc(css) })[0],
    actual = t.tokenize({ css: v.calc(css) })[0];
  a.equal(ref[4].value, 600000);
  a.equal(actual[4].value, 6);
  a.equal(actual[4].unit, "E5");
}
console.log(
  examples.length,
  "expressions in two unit modes per control, component round trips and escaped unit regression passed",
);
require("./css-style-caller.cjs")("calc");
