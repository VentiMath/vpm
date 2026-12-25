import wrap from "vwrap-ansi";
import slice from "vslice-ansi";
import strip from "vstrip-ansi";
import width from "vstring-width";
const row = wrap("\x1b[32mios assets\x1b[39m", 7, { hard: true });
const label = slice(row.split("\n")[0], 0, 3);
if (
  width(label) !== 3 ||
  strip(label) !== "ios" ||
  strip(row) !== "ios\nassets"
)
  throw new Error("Terminal helpers disagree");
