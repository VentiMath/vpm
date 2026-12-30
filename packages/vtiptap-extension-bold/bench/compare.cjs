require("../../../scripts/tiptap-marks-conformance/emphasis-bench.cjs")(
  "bold",
  "strong",
  2,
).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
