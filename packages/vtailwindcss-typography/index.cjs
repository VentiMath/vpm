"use strict";
const { layout } = require("./layout.cjs");

// Pair each role with its light and dark gray steps. Use the host theme so
// the plugin does not need a private copy of the Tailwind color catalog.
const shades = [
  ["body", 700, 300],
  ["headings links bold kbd code", 900, 0],
  ["lead", 600, 400],
  ["captions counters", 500, 400],
  ["bullets th-borders", 300, 600],
  ["hr quote-borders td-borders", 200, 700],
  ["quotes", 900, 100],
  ["pre-code", 200, 300],
];

function handler({ theme, addComponents }) {
  const gray = theme("colors.gray");
  const tint = (n) =>
    n === 0 ? "#fff" : (gray?.[n] ?? "var(--color-gray-" + n + ")");
  const prose = { color: "var(--tw-prose-body)", maxWidth: "65ch" };
  const invert = {};
  function role(key, normal, dark) {
    const alternate = "--tw-prose-invert-" + key;
    const property = "--tw-prose-" + key;
    prose[property] = normal;
    prose[alternate] = dark;
    invert[property] = "var(" + alternate + ")";
  }
  for (const [names, light, dark] of shades) {
    for (const name of names.split(" ")) role(name, tint(light), tint(dark));
  }
  role(
    "kbd-shadows",
    "color-mix(in oklab, " + tint(900) + " 10%, transparent)",
    "rgb(255 255 255 / 10%)",
  );
  role("pre-bg", tint(800), "rgb(0 0 0 / 50%)");

  addComponents({
    ".prose": Object.assign(prose, layout(false)),
    ".prose-sm": layout(true),
    ".prose-invert": invert,
  });
}
module.exports = { handler };
