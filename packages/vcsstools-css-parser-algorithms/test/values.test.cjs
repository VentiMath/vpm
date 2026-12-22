const test = require("node:test"),
  a = require("node:assert/strict");
const p = require("vcsstools-css-parser-algorithms"),
  t = require("vcsstools-css-tokenizer");
const tokens = (css) => t.tokenize({ css }),
  group = (css) => p.parseCommaSeparatedListOfComponentValues(tokens(css));
test("split at outer commas and retain empty groups", () => {
  const text = 'a(var(--x, 2), [b,c]),,/*x*/ "a,b",';
  const list = group(text);
  a.deepEqual(
    list.map((x) => x.length),
    [1, 0, 3, 0],
  );
  a.equal(p.stringify(list), text);
  const f = list[0][0];
  a.equal(f.getName(), "a");
  a.ok(p.isSimpleBlockNode(f.at(-1)));
  a.deepEqual(p.sourceIndices(f), [0, text.indexOf(",,") - 1]);
  a.equal(p.gatherNodeAncestry(f).get(f.at(0).at(0)), f.at(0));
});
test("unterminated nesting keeps input, ranges and diagnostics", () => {
  const errors = [];
  const n = p.parseComponentValue(tokens("f([2"), {
    onParseError: (e) => errors.push(e),
  });
  a.deepEqual(
    errors.map((e) => [e.sourceStart, e.sourceEnd]),
    [
      [2, -1],
      [0, -1],
    ],
  );
  a.ok(errors.every((e) => e instanceof t.ParseError));
  a.equal(n.toString(), "f([2");
  a.deepEqual(p.sourceIndices(n), [0, 3]);
  a.ok(n.tokens().every(t.isToken));
  n.at(0).normalize();
  n.normalize();
  a.equal(n.toString(), "f([2])");
});
test("single component refuses an extra value and keeps unmatched bracket text", () => {
  const problems = [];
  a.equal(
    p.parseComponentValue(tokens("red blue"), {
      onParseError: (e) => problems.push(e),
    }),
    undefined,
  );
  a.equal(problems.length, 1);
  a.equal(p.parseComponentValue(tokens("x(1]2)")).toString(), "x(1]2)");
  a.equal(p.parseComponentValue([]), undefined);
});
test("visiting siblings isolates state and allows deletion", () => {
  const [list] = group("f(x/**/y) z"),
    trace = [];
  p.walk(
    list,
    ({ node, parent, state }, index) => {
      trace.push([node.type, state.depth++]);
      if (p.isCommentNode(node)) parent.value.splice(index, 1);
    },
    { depth: 0 },
  );
  a.deepEqual(trace, [
    ["function", 0],
    ["token", 1],
    ["comment", 1],
    ["token", 1],
    ["whitespace", 0],
    ["token", 0],
  ]);
  a.equal(p.stringify([list]), "f(xy) z");
  a.equal(
    p.forEach(list, () => false),
    false,
  );
});
test("replace nested nodes without visiting replacements again", async () => {
  const m = await import("vcsstools-css-parser-algorithms");
  a.equal(p.FunctionNode, m.FunctionNode);
  const list = group("x(1,/*a*/ 1),1");
  let visits = 0;
  a.equal(
    p.replaceComponentValues(list, (node) => {
      if (p.isCommentNode(node)) return [];
      if (String(node) === "1") {
        visits++;
        return group("x(1)")[0];
      }
    }),
    list,
  );
  a.equal(visits, 3);
  a.equal(p.stringify(list), "x(x(1), x(1)),x(1)");
});
test("deep component parsing, editing, walking and text output use bounded call depth", () => {
  const text = "f(".repeat(12000) + "red" + ")".repeat(12000);
  const list = group(text);
  let count = 0;
  p.walk(list[0], () => {
    count++;
  });
  a.equal(count, 12001);
  a.equal(p.stringify(list), text);
  a.deepEqual(p.sourceIndices(list[0]), [0, text.length - 1]);
  p.replaceComponentValues(list, (node) =>
    p.isTokenNode(node) ? group("blue")[0] : undefined,
  );
  a.equal(p.stringify(list), text.replace("red", "blue"));
});
