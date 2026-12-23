"use strict";
require("../../../scripts/check-bun.cjs");
const root = require("node:path").resolve(__dirname, "..");
const a = require("node:assert/strict"),
  fixture =
    require("../../../scripts/testing-library-conformance/react-fixture.cjs")();
const upstream = "@testing-library/react",
  vpm = fixture.name;
const cases = [
  {
    name: "Mount, query, clean up",
    make(line) {
      const { lib, react: R } = fixture.subject(line);
      const panel = R.createElement(
        "section",
        null,
        R.createElement("button", null, "Save"),
        R.createElement("p", null, "Draft"),
      );
      return () => {
        const view = lib.render(panel);
        const label = view.getByText("Save").tagName;
        lib.cleanup();
        return label;
      };
    },
    validate(x) {
      a.equal(x, "BUTTON");
    },
  },
  {
    name: "Rerender retained input",
    make(line) {
      const { lib, react: R } = fixture.subject(line);
      const row = (value) =>
        R.createElement("input", { value, readOnly: true });
      const view = lib.render(row("starting")),
        field = view.container.firstChild;
      let round = 0;
      return () => {
        const next = ++round & 1 ? "Current" : "Prior";
        view.rerender(row(next));
        return field.value === next;
      };
    },
    validate(x) {
      a.equal(x, true);
    },
  },
  {
    name: "Hook lifecycle",
    make(line) {
      const { lib, react: R } = fixture.subject(line);
      const hook = (n) => R.useMemo(() => n * 2, [n]);
      return () => {
        const view = lib.renderHook(hook, { initialProps: 2 });
        view.rerender(6);
        lib.cleanup();
        return view.result.current;
      };
    },
    validate(x) {
      a.equal(x, 12);
    },
  },
  {
    name: "React change event",
    make(line) {
      const { lib, react: R } = fixture.subject(line);
      function Field() {
        const [value, set] = R.useState("");
        return R.createElement("input", {
          value,
          onChange: (e) => set(e.target.value),
          "data-result": value,
        });
      }
      const field = lib.render(R.createElement(Field)).container.firstChild;
      let round = 0;
      return () => {
        const next = ++round & 1 ? "Current" : "Prior";
        lib.fireEvent.change(field, { target: { value: next } });
        return field.getAttribute("data-result") === next;
      };
    },
    validate(x) {
      a.equal(x, true);
    },
  },
];
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases,
    files: [
      "index.cjs",
      "pure.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      "../vtesting-library-dom/index.cjs",
      "../vtesting-library-dom/queries.cjs",
      "../vtesting-library-dom/events.cjs",
      "../vtesting-library-dom/async.cjs",
      "../../scripts/testing-library-conformance/react-fixture.cjs",
      "../../scripts/testing-library-conformance/react-control/package-lock.json",
    ],
    cleanup: () => fixture.close(),
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
