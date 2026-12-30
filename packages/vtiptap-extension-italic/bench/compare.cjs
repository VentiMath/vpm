require("../../../scripts/tiptap-marks-conformance/emphasis-bench.cjs")(
  "italic",
  "em",
  1,
).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
