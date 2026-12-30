"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
require("../../../scripts/check-bun.cjs");
const name = "starter-kit";
const { load, close } = stage("current", [name]);
const { getSchema } = load("@tiptap/core");
const disabled = {
  bold: false,
  blockquote: false,
  code: false,
  codeBlock: false,
  italic: false,
  link: false,
  strike: false,
  underline: false,
  trailingNode: false,
};
function registry(label, options, count) {
  return {
    name: label,
    make(line) {
      const kit = load(line).default;
      return () => {
        const instance = kit.configure(options);
        return instance.config.addExtensions.call(instance);
      };
    },
    validate(ext) {
      assert.equal(ext.length, count);
      assert.ok(ext.some((x) => x.name === "heading"));
    },
  };
}
const companion = load(original(name)).default;
const overrides = companion.config.addExtensions
  .call(companion)
  .filter((e) => e.name in disabled);
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup: close,
  files: [
    "index.cjs",
    "index.mjs",
    "kit.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
  cases: [
    registry("Register all entries", {}, 22),
    registry("Register editor subset", disabled, 13),
    {
      name: "Build schema with separate registrations",
      make(line) {
        const ext = [load(line).default.configure(disabled), ...overrides];
        return () => getSchema(ext);
      },
      validate(s) {
        assert.ok(
          s.nodes.horizontalRule &&
            s.nodes.heading &&
            s.marks.link &&
            s.nodes.orderedList,
        );
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
