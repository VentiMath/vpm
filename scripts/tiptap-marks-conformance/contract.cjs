"use strict";
const assert = require("node:assert/strict");
const { stage, pkg, original, tag, title } = require("./host.cjs");

const { styleCases, delimiters } = require("./emphasis-contract.cjs");
function describe(load, mark, name) {
  const core = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default;
  const { EditorState, TextSelection } = load("@tiptap/pm/state");
  const { toggleMark } = load("@tiptap/pm/commands");
  const settings = {
    ...(name === "highlight" ? { multicolor: true } : {}),
    HTMLAttributes: {
      class: "math value",
      "data-kind": name,
      style: "color:blue",
    },
  };
  const configured = mark.configure(settings);
  // Disable the built-in mark so each name is registered only once.
  const base = ["underline", "bold", "italic", "strike", "code"].includes(name)
    ? kit.configure({ [name]: false })
    : kit;
  const schema = core.getSchema([base, configured]);
  const type = schema.marks[name],
    instance = type.create(),
    spec = type.spec;
  assert.ok(type);
  const results = [];
  if (name === "highlight") {
    const attrs = configured.config.addAttributes.call(configured).color;
    results.push(mark.config.addAttributes.call(mark), attrs.default);
    assert.equal(spec.toDOM(instance)[0], "mark");
    for (const color of [
      null,
      "",
      "blue",
      "#fff",
      "#ff0033",
      "rgb(5, 7, 9)",
      "hsl(100 20% 40%)",
      "var(--accent, #abc)",
      ...["green", "red", "blue", "purple", "yellow"].map(
        (x) => "var(--tt-highlight-" + x + ")",
      ),
    ]) {
      const input = {
        getAttribute: () => color,
        style: { backgroundColor: "red" },
      };
      const colored = type.create({ color });
      results.push(
        attrs.parseHTML(input),
        attrs.renderHTML({ color }),
        spec.toDOM(colored),
        colored.toJSON(),
      );
    }
  } else if (name === "bold" || name === "italic") {
    results.push(styleCases(spec, name));
  } else if (name === "code") {
    assert.equal(spec.code, true);
    assert.equal(spec.excludes, "_");
    assert.equal(mark.config.exitable, true);
    assert.equal(spec.toDOM(instance)[0], "code");
    results.push(spec.parseDOM.map((r) => r.tag));
  } else if (name === "strike") {
    const rule = spec.parseDOM.find((r) => r.style === "text-decoration");
    assert.equal(rule.consuming, false);
    assert.equal(spec.toDOM(instance)[0], "s");
    results.push(spec.parseDOM.map((r) => r.tag || r.style));
    for (const value of [
      "line-through",
      "underline",
      "underline line-through",
      "line-through underline",
      "solid line-through red",
      "none",
      "overline",
      "inherit",
      "",
    ])
      results.push(rule.getAttrs(value));
  } else if (name === "underline") {
    const rule = spec.parseDOM.find((r) => r.style === "text-decoration");
    results.push(rule.consuming);
    for (const css of [
      "underline",
      "underline solid blue",
      "overline underline",
      "line-through underline",
      "underline line-through",
      "none",
      "overline",
      "inherit",
      "line-through",
      "dotted red",
      "initial",
      "",
    ])
      results.push(rule.getAttrs(css));
    assert.equal(rule.consuming, false);
    assert.equal(spec.toDOM(instance)[0], "u");
  } else {
    assert.equal(spec.toDOM(instance)[0], tag(name));
    const sample = [
      "sub",
      "super",
      "sup",
      "SUB",
      "Super",
      "text-top",
      "baseline",
      "inherit",
      "-0.2em",
      "superior",
      "subscript",
      "1px",
    ];
    const rule = spec.parseDOM.find((r) => r.style === "vertical-align");
    for (const value of sample) results.push(rule.getAttrs(value));
  }
  const attrs = Object.freeze({
    "data-kind": "index",
    class: "value tight",
    style: "color: red; padding: 0",
  });
  results.push(
    spec.toDOM(instance),
    configured.config.renderHTML.call(configured, { HTMLAttributes: attrs }),
  );

  const doc = schema.node("doc", null, [
    schema.node("paragraph", null, schema.text("m12 + π = 34")),
  ]);
  for (let start = 1; start <= 10; start++)
    for (let end = start; end <= 11; end++) {
      const initial = EditorState.create({
        doc,
        selection: TextSelection.create(doc, start, end),
      });
      let state = initial;
      for (let i = 0; i < 2; i++) {
        const ok = toggleMark(
          type,
          name === "highlight"
            ? { color: "var(--tt-highlight-yellow)" }
            : undefined,
        )(state, (tr) => {
          state = state.apply(tr);
        });
        assert.ok(ok);
        results.push([
          state.doc.toJSON(),
          state.storedMarks?.map((m) => m.type.name),
        ]);
      }
      assert.ok(state.doc.eq(initial.doc));
    }
  const bound = { ...mark, name: "renamed" };
  const commands = mark.config.addCommands.call(bound);
  for (const op of ["set", "toggle", "unset"]) {
    const run = commands[op + title(name)](
      ...(name === "highlight" && op !== "unset" ? [{ color: "red" }] : []),
    );
    const record = [];
    const result = run({
      commands: {
        [op + "Mark"](...args) {
          record.push(args);
          return false;
        },
      },
    });
    results.push([result, record]);
  }
  return results;
}
function spans(mod, name) {
  const pieces = [
    "",
    "==",
    "==a==",
    "a",
    " ",
    "\n",
    "\t",
    "x=",
    " b ",
    "==x",
    "y==",
    " = ",
    "===",
    "==  ==",
    "==  b ==",
  ];
  const out = [];
  for (const a of pieces)
    for (const b of pieces)
      for (const c of pieces) {
        const text =
          name === "strike" ? (a + b + c).replaceAll("=", "~") : a + b + c;
        const match = text.match(mod.inputRegex);
        out.push([
          match && [match.index, ...match],
          Array.from(text.matchAll(mod.pasteRegex), (m) => [m.index, ...m]),
        ]);
      }
  return out;
}
// v2 has only the legacy expressions. Compare offsets to the v3 finder
// contract even when applying spans on a v2 editor.
function compareCode(control, candidates) {
  const parts = [
    "",
    " ",
    "A",
    "\n",
    "\t",
    "🙃",
    "π",
    "x y",
    "`",
    "``",
    "`a`",
    "`a",
    "a`",
    "```",
    "(`π`)",
    "` `",
    " * ",
  ];
  const cases = new Set();
  for (const a of parts)
    for (const b of parts) for (const c of parts) cases.add(a + b + c);
  function read(mod, value) {
    const ending = value.match(mod.inputRegex);
    return [
      ending && [ending.index, ...ending],
      Array.from(value.matchAll(mod.pasteRegex), (m) => [m.index, ...m]),
      mod.inputRegexMatch(value),
      mod.pasteRegexMatch(value),
    ];
  }
  for (const value of cases) {
    const expected = read(control, value);
    for (const candidate of candidates)
      assert.deepEqual(read(candidate, value), expected, JSON.stringify(value));
  }
  return cases.size;
}

async function main(name, tier, installed) {
  const ctx = stage(tier, [name], installed);
  try {
    const control = require("node:module").createRequire(
      require("node:path").join(__dirname, tier, "package.json"),
    )(original(name));
    const target = ctx.load(pkg(name));
    const esm = await ctx.esm(name);
    assert.equal(target.default, target[title(name)]);
    assert.equal(esm.default, esm[title(name)]);
    const expected = describe(ctx.load, control.default, name);
    for (const ext of [target.default, esm.default])
      assert.deepEqual(describe(ctx.load, ext, name), expected);
    if (name === "bold" || name === "italic")
      console.log(
        tier,
        name,
        delimiters(name, control, [target, esm]),
        "input and paste comparisons per module format",
      );
    if (name === "code") {
      const current = require("./current/node_modules/@tiptap/extension-code");
      console.log(
        tier,
        compareCode(current, [target, esm]),
        "code input and paste comparisons to v3 per module format",
      );
    }
    if (name === "highlight" || name === "strike") {
      const rules = spans(control, name);
      for (const module of [target, esm])
        assert.deepEqual(spans(module, name), rules);
      console.log(
        tier,
        rules.length,
        name + " input and paste comparisons per module format",
      );
    }
    console.log(
      tier,
      name,
      expected.length,
      "schema, selection and command comparisons per module format",
    );
  } finally {
    ctx.close();
  }
}
if (require.main === module)
  (async () => {
    const name = process.argv[2];
    for (const tier of process.argv[3] ? [process.argv[3]] : ["app", "current"])
      await main(name, tier, process.env.VPM_INSTALL);
  })().catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
