"use strict";
const test = require("node:test"),
  a = require("node:assert/strict"),
  p = require("vprop-types");
function warnings(f) {
  const orig = console.error,
    messages = [];
  console.error = (m) => messages.push(m);
  p.resetWarningCache();
  try {
    f();
  } finally {
    console.error = orig;
  }
  return messages;
}
test("entry points share validators and warning state", async () => {
  const m = await import("vprop-types");
  a.equal(m.default, p);
  a.equal(m.PropTypes, p);
  a.equal(m.checkPropTypes, require("vprop-types/checkPropTypes"));
  a.equal(
    (await import("vprop-types/checkPropTypes")).default,
    p.checkPropTypes,
  );
  a.throws(() => p.number({ x: 1 }, "x"), { name: "Invariant Violation" });
});
test("deduplicates development failures and only builds stacks when reporting", () => {
  let calls = 0;
  const check = () =>
    p.checkPropTypes(
      { data: p.arrayOf(p.shape({ x: p.number.isRequired })) },
      { data: [{ x: 1 }, {}] },
      "prop",
      "Score",
      () => {
        calls++;
        return "\n at Score";
      },
    );
  const reports = warnings(() => {
    check();
    check();
    p.checkPropTypes.resetWarningCache();
    check();
  });
  a.equal(reports.length, 2);
  a.match(reports[0], /data\[1\]\.x.*Score.*required|required.*Score/);
  a.ok(reports[0].endsWith("\n at Score"));
  a.equal(calls, 2);
});
test("passes the original props and path through unions and nested validators", () => {
  const nested = { tag: 42, enabled: true };
  const rule = (props, key, owner, place, path) =>
    props === nested &&
    key === "tag" &&
    owner === "View" &&
    place === "prop" &&
    path === "data.tag"
      ? null
      : Error("lost context");
  const schema = { data: p.shape({ tag: p.oneOfType([p.string, rule]) }) };
  a.deepEqual(
    warnings(() => p.checkPropTypes(schema, { data: nested }, "prop", "View")),
    [],
  );
});
test("accepts React 19 and legacy elements, bigint children and iterable nodes", () => {
  const modern = { $$typeof: Symbol.for("react.transitional.element") },
    old = { $$typeof: Symbol.for("react.element") };
  const schema = {
    children: p.node,
    component: p.elementType,
    icon: p.element,
    header: p.element,
  };
  const values = {
    icon: modern,
    header: old,
    children: new Map([["one", [old, modern, 0n, false, null]]]),
    component: { $$typeof: Symbol.for("react.memo") },
  };
  a.deepEqual(
    warnings(() => p.checkPropTypes(schema, values, "prop", "Badge")),
    [],
  );
  const cyclic = [];
  cyclic.push(cyclic);
  a.equal(
    warnings(() =>
      p.checkPropTypes(
        schema,
        { children: cyclic, component: modern, icon: {} },
        "prop",
        "Badge",
      ),
    ).length,
    3,
  );
});
test("checks exact own keys, optional fields, NaN and signed zero", () => {
  const opts = {
    s: p.exact({ id: p.string.isRequired }),
    x: p.oneOf([NaN, -0]),
    when: p.instanceOf(Date),
  };
  a.deepEqual(
    warnings(() =>
      p.checkPropTypes(
        opts,
        { s: { id: "ok" }, x: NaN, when: null },
        "prop",
        "View",
      ),
    ),
    [],
  );
  a.equal(
    warnings(() =>
      p.checkPropTypes(
        opts,
        { s: { id: "ok", more: true }, x: 0, when: 12 },
        "prop",
        "View",
      ),
    ).length,
    3,
  );
});
test("production has no checks and retains direct invocation guards", () => {
  const code =
    'const p=require("vprop-types"); p.checkPropTypes({x(){throw Error("unexpected validation")}},{},"prop","Field"); try{p.string({},"x");process.exit(1)}catch(e){if(e.name!=="Invariant Violation")throw e}';
  const result = require("node:child_process").spawnSync(
    process.execPath,
    ["-e", code],
    {
      cwd: require("node:path").dirname(
        require.resolve("vprop-types/package.json"),
      ),
      encoding: "utf8",
      env: { ...process.env, NODE_ENV: "production" },
    },
  );
  a.equal(result.status, 0, result.stderr);
  a.equal(result.stderr, "");
});
test("a failed union reports once, preserving declared type order", () => {
  const rules = { width: p.oneOfType([p.number, p.string]) };
  const errors = warnings(() => {
    for (const width of ["100%", 24, false, false])
      p.checkPropTypes(rules, { width }, "prop", "Chart");
  });
  a.equal(errors.length, 1);
  a.match(errors[0], /\[number, string\]/);
});
