"use strict";
// Generate standalone packages. Each entry uses the same core module format
// as its editor, so bundlers do not bring a second Tiptap instance.
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");

const body = fs
  .readFileSync(path.join(__dirname, "mark-factory.cjs"), "utf8")
  .split("module.exports = create;")[0];
const specs = {
  superscript: ["Superscript", "sup", "super", "Mod-."],
  subscript: ["Subscript", "sub", "sub", "Mod-,"],
};
const name = process.argv[2];
assert.ok(Object.hasOwn(specs, name));
const [label, tag, alignment, key] = specs[name];
const dir = path.resolve(__dirname, "../../packages/vtiptap-extension-" + name);
const header =
  "// Generated from scripts/tiptap-marks-conformance/generate.cjs\n";
function emit(file, body) {
  const target = path.join(dir, file);
  const output = header + body;
  if (process.argv.includes("--write")) fs.writeFileSync(target, output);
  else
    assert.equal(fs.readFileSync(target, "utf8"), output, file + " is stale");
}
const args = [name, label, tag, alignment, key]
  .map((x) => JSON.stringify(x))
  .join(", ");
emit(
  "mark.cjs",
  `${body}module.exports = core => create(core, ${args});
`,
);
emit(
  "index.cjs",
  `"use strict";
const ${label} = require("./mark.cjs")(require("@tiptap/core"));
exports.${label} = ${label};
exports.default = ${label};
`,
);
emit(
  "index.mjs",
  `import { Mark, mergeAttributes } from "@tiptap/core";
import bind from "./mark.cjs";
export const ${label} = bind({ Mark, mergeAttributes });
export default ${label};
`,
);
const types = `import type { Mark } from "@tiptap/core";
export interface ${label}ExtensionOptions {
  HTMLAttributes: Record<string, unknown>;
}
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    ${name}: {
      set${label}: () => ReturnType;
      toggle${label}: () => ReturnType;
      unset${label}: () => ReturnType;
    };
  }
}
export declare const ${label}: Mark<${label}ExtensionOptions>;
export default ${label};
`;
emit("index.d.cts", types);
emit("index.d.mts", types);
