"use strict";
const assert = require("node:assert/strict");
const { directory } = require("./caller.cjs");
const { createRequire } = require("node:module");
const { execFileSync } = require("node:child_process");
const id = "@asamuzakjp/css-color";
const app = createRequire(__dirname + "/css-app/package.json")(id);
const current = createRequire(__dirname + "/css-current/package.json")(id);
const v = require(directory("vasamuzakjp-css-color"));
const spec = { format: "specifiedValue" };
const palette = [
  "#1976d2",
  "#fff",
  "#00ff88",
  "#888",
  "transparent",
  "red",
  "oklch(65% .12 220)",
  "lab(50% 10% -10% / .3)",
  "rgb(12,20,33)",
  "color(display-p3 .25 .5 .75)",
  "rgb(20 0 255 / 0.4)",
  "color(srgb 1 0 0)",
];
const gradients = [
  "linear-gradient(135deg, #000, #fff 80%)",
  "linear-gradient(to right, rgba(20, 24, 35, .4), transparent)",
  "radial-gradient(circle at top, #123, #456)",
  "repeating-linear-gradient(45deg, red 0%, red 10%, blue 10%, blue 20%)",
  "conic-gradient(from 45deg, white, red)",
];
const special = [
  "currentcolor",
  "not-a-color",
  "hsl(214 46% 36%)",
  "rgb(calc(10 + 40) 30 0)",
  "color-mix(in srgb, currentColor 8%, transparent)",
  "color-mix(in srgb, #1976d2 80%, white)",
  "var(--brand, red)",
  "rgb(from red r g b / .5)",
  "hsl(from #567 h s l)",
];
function dom(engine) {
  const seen = { resolve: 0, splitValue: 0, cssCalc: 0, resolveGradient: 0 };
  const wrap =
    (host, key) =>
    (...args) => {
      seen[key]++;
      return host[key](...args);
    };
  const file = require.resolve(id);
  require(file);
  require.cache[file].exports = {
    ...engine,
    resolve: wrap(engine, "resolve"),
    utils: {
      ...engine.utils,
      ...Object.fromEntries(
        ["cssCalc", "splitValue", "resolveGradient"].map((k) => [
          k,
          wrap(engine.utils, k),
        ]),
      ),
    },
  };
  const w = new (require("jsdom").JSDOM)("<div><b></b></div>").window;
  try {
    const el = w.document.querySelector("div"),
      child = el.firstChild,
      rows = [];
    for (const css of [...palette, ...special]) {
      el.style.cssText = "";
      el.style.backgroundColor = css;
      el.style.color = css;
      child.style.color = "";
      const read = w.getComputedStyle(el);
      rows.push([
        el.style.color,
        el.style.backgroundColor,
        read.color,
        read.backgroundColor,
        child.style.color,
        w.getComputedStyle(child).color,
      ]);
    }
    for (const [prop, css] of [
      ...gradients.map((g) => ["backgroundImage", g]),
      ["backgroundImage", "linear-gradient(#333,#555), url('stripe.png')"],
      ["border", "1px solid #1976d2"],
      ["borderTop", "2px dashed rgba(0,0,0,.5)"],
      ["width", "calc(1in + 2px)"],
      ["height", "calc(100% - 2rem)"],
      ["width", "calc(100dvh - var(--safe-area))"],
      ["padding", "calc(2px + 6px)"],
      ["backgroundPosition", "center, right bottom"],
    ]) {
      el.style.cssText = "";
      el.style[prop] = css;
      rows.push([prop, css, el.style[prop], w.getComputedStyle(el)[prop]]);
    }
    for (const count of Object.values(seen))
      assert.ok(count > 0, JSON.stringify(seen));
    assert.equal(rows[0][1], "rgb(25, 118, 210)");
    return { rows, seen };
  } finally {
    w.close();
  }
}
if (process.argv[2] === "local" || process.argv[2] === "reference") {
  process.stdout.write(
    JSON.stringify(dom(process.argv[2] === "local" ? v : app)),
  );
} else {
  const sample = (mode) =>
    JSON.parse(
      execFileSync(process.execPath, [__filename, mode], {
        encoding: "utf8",
        timeout: 45000,
      }),
    );
  const control = sample("reference"),
    local = sample("local");
  assert.deepEqual(local.rows, control.rows);
  console.log(local.rows.length, "jsdom style cases", local.seen);
  const corpus = [...palette];
  for (let i = 0; i < 256; i++) {
    const hex = i.toString(16).padStart(2, "0");
    corpus.push(
      "#1976d2" + hex,
      "#" + hex + "ca51",
      "rgb(" + i + ", " + (255 - i) + ", 117)",
      "rgba(" + i + ", 50, 130, " + (i % 101) / 100 + ")",
    );
  }
  for (const engine of [app, current]) {
    let alphaSpelling = 0;
    // Both controls currently turn the last subtraction into an addition.
    const diff = "calc(2vh - 1em - 1px)";
    assert.equal(
      engine.utils.cssCalc(diff, { ...spec }),
      "calc(2vh - 1em + 1px)",
    );
    assert.equal(v.utils.cssCalc(diff, spec), diff);
    for (const css of corpus) {
      const actual = v.resolve(css, spec),
        ref = engine.resolve(css, { ...spec });
      if (
        engine === current &&
        css.startsWith("#1976d2") &&
        css.length === 9 &&
        actual !== ref
      ) {
        const channels = (text) =>
          /^rgba\(25, 118, 210, ([.\d]+)\)$/.exec(text);
        const left = channels(actual),
          right = channels(ref);
        assert.ok(
          left && right && Math.abs(Number(left[1]) - Number(right[1])) < 1e-14,
          css,
        );
        assert.equal(
          Math.round(255 * Number(left[1])),
          parseInt(css.slice(-2), 16),
        );
        alphaSpelling++;
      } else assert.equal(actual, ref, css);
    }
    console.log(
      engine === current ? "current" : "app",
      "hex alpha strings with floating point differences",
      alphaSpelling,
    );
    for (const g of gradients)
      assert.equal(
        v.resolveGradient(g, spec),
        (engine.resolveGradient ?? engine.utils.resolveGradient)(g, {
          ...spec,
        }),
        g,
      );
  }
  for (const css of special)
    assert.equal(v.resolve(css, spec), app.resolve(css, { ...spec }), css);
  for (const css of [
    "calc(1in + 2px)",
    "calc(100% - 2rem)",
    "calc(1.5rem * 2)",
    "calc(var(--inset, 0px) + 20px)",
    "min(12px, 16px)",
    "clamp(1rem, 2vw, 2rem)",
  ])
    assert.equal(
      v.utils.cssCalc(css, spec),
      app.utils.cssCalc(css, { ...spec }),
      css,
    );
  console.log(
    corpus.length,
    "color values and",
    gradients.length,
    "gradients against both major versions",
  );
}
