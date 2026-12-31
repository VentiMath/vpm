"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict"),
  path = require("node:path");
const entry = process.env.VPM_TRANSFORM_ENTRY || path.resolve(__dirname, "..");
const v = require(entry),
  model = require(process.env.VPM_MODEL_ENTRY || "vprosemirror-model");
const fixture = path.resolve(
  __dirname,
  "../../../scripts/prosemirror-transform-conformance/node_modules",
);
const u = require(path.join(fixture, "prosemirror-transform")),
  um = require(path.join(fixture, "prosemirror-model"));
const spec = {
  nodes: {
    doc: { content: "block+" },
    paragraph: { content: "text*", group: "block" },
    heading: {
      content: "text*",
      group: "block",
      attrs: { level: { default: 1 } },
    },
    quote: { content: "block+", group: "block" },
    text: {},
  },
  marks: { em: {}, strong: {}, link: { attrs: { href: {} } } },
};
function make(m) {
  return new m.Schema(spec);
}
test("deleting up to a later list item preserves its paragraph and wrapper", () => {
  for (const tail of ["", "x", "xy"])
    for (const left of ["paragraph", "code_block"])
      for (const nesting of [0, 1, 2]) {
        const results = [model, um].map((m, i) => {
          const schema = new m.Schema({
            nodes: {
              ...spec.nodes,
              code_block: { content: "text*", group: "block", code: true },
              bullet_list: { content: "list_item+", group: "block" },
              list_item: { content: "paragraph block*" },
            },
          });
          const node = (type, ...children) => schema.node(type, null, children);
          let doc = node(
            "bullet_list",
            node("list_item", node("paragraph"), node(left, schema.text("0"))),
            node(
              "list_item",
              node("paragraph", ...(tail ? [schema.text(tail)] : [])),
            ),
          );
          for (let j = 0; j < nesting; j++) doc = node("quote", doc);
          doc = node("doc", doc);
          const tr = new [v, u][i].Transform(doc).deleteRange(
            5 + nesting,
            10 + nesting,
          );
          tr.doc.check();
          assert(tr.steps[0].invert(doc).apply(tr.doc).doc.eq(doc));
          return {
            doc: tr.doc.toJSON(),
            steps: tr.steps.map((step) => step.toJSON()),
          };
        });
        assert.deepEqual(results[0], results[1]);
      }
});
test("3,000 deterministic editor operations match current upstream, including mapped selection and undo", () => {
  let seed = 0x503a51;
  const random = (n) =>
      (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % n,
    schemas = [make(model), make(um)],
    libs = [v, u];
  let docs = schemas.map((s) =>
    s.node("doc", null, [
      s.node("paragraph", null, s.text("abcdefghij")),
      s.node("heading", null, s.text("klmnop")),
    ]),
  );
  for (let i = 0; i < 3000; i++) {
    const places = [];
    docs[0].descendants((n, pos) => {
      if (n.isTextblock) places.push([pos + 1, n.content.size]);
    });
    const [start, len] = places[random(places.length)],
      offset = random(len + 1),
      pos = start + offset,
      op = random(6),
      end = pos + random(len - offset + 1),
      mark = random(2) ? "em" : "strong";
    const transforms = libs.map((lib, j) => {
      const tr = new lib.Transform(docs[j]),
        s = schemas[j];
      if (op === 0) tr.insert(pos, s.text("x"));
      else if (op === 1) tr.delete(pos, end);
      else if (op === 2) tr.addMark(pos, end, s.mark(mark));
      else if (op === 3) tr.removeMark(pos, end, s.marks[mark]);
      else if (op === 4)
        tr.setBlockType(start, start + len, s.nodes.heading, { level: 2 });
      else if (places.length < 8) tr.split(pos);
      else if (start > 1 && lib.canJoin(tr.doc, start - 1)) tr.join(start - 1);
      return tr;
    });
    assert.deepEqual(
      transforms[0].doc.toJSON(),
      transforms[1].doc.toJSON(),
      "operation " + i,
    );
    for (const assoc of [-1, 1])
      assert.equal(
        transforms[0].mapping.map(pos, assoc),
        transforms[1].mapping.map(pos, assoc),
        "selection " + i,
      );
    for (const tr of transforms) {
      let restored = tr.doc;
      for (let j = tr.steps.length - 1; j >= 0; j--)
        restored = tr.steps[j].invert(tr.docs[j]).apply(restored).doc;
      assert(restored.eq(tr.before), "undo " + i);
      tr.doc.check();
    }
    docs = transforms.map((tr) => tr.doc);
  }
});
test("mirrored rebasing, deletion flags and copy-on-write slices match upstream", () => {
  for (let n = 0; n < 200; n++) {
    const maps = [
        new v.StepMap([3, 5, 1]),
        new v.StepMap([1, 0, n]),
        new v.StepMap([3 + n, 1, 5]),
      ],
      control = maps.map((m) => new u.StepMap(m.ranges));
    const a = new v.Mapping(),
      b = new u.Mapping();
    maps.forEach((m, i) => a.appendMap(m, i === 2 ? 0 : undefined));
    control.forEach((m, i) => b.appendMap(m, i === 2 ? 0 : undefined));
    for (let pos = 0; pos < 20; pos++)
      for (const side of [-1, 1]) {
        const x = a.mapResult(pos, side),
          y = b.mapResult(pos, side);
        for (const k of [
          "pos",
          "deleted",
          "deletedBefore",
          "deletedAfter",
          "deletedAcross",
        ])
          assert.equal(x[k], y[k]);
        assert.equal(a.invert().map(x.pos, side), b.invert().map(y.pos, side));
      }
    const slice = a.slice();
    a.appendMap(v.StepMap.offset(2));
    assert.equal(slice.maps.length, 3);
    assert.equal(slice.to, 3);
  }
});
test("overlapping mark undo retains earlier formatting and JSON round-trips composite inverses", () => {
  const s = make(model),
    doc = s.node(
      "doc",
      null,
      s.node("paragraph", null, [
        s.text("a"),
        s.text("bc", [s.mark("em")]),
        s.text("d"),
      ]),
    );
  for (const step of [
    new v.AddMarkStep(1, 5, s.mark("em")),
    new v.RemoveMarkStep(1, 5, s.mark("em")),
  ]) {
    const after = step.apply(doc).doc,
      inverse = step.invert(doc);
    assert(inverse.apply(after).doc.eq(doc));
    assert(v.Step.fromJSON(s, inverse.toJSON()).apply(after).doc.eq(doc));
  }
});
test("serialized steps reject invalid positions and inherited registry names", () => {
  const s = make(model);
  for (const n of [-1, 0.5, NaN, Infinity, "2", null])
    assert.throws(
      () => v.Step.fromJSON(s, { stepType: "replace", from: n, to: 2 }),
      RangeError,
    );
  for (const id of ["__proto__", "constructor", "toString"])
    assert.throws(() => v.Step.fromJSON(s, { stepType: id }), RangeError);
  assert.throws(
    () =>
      v.Step.fromJSON(s, {
        stepType: "markSet",
        steps: [{ stepType: "replace", from: 0, to: 0 }],
      }),
    RangeError,
  );
});

test("ordinary paragraph joins retain one structural edit without redundant markup changes", () => {
  const s = make(model),
    d = s.node("doc", null, [
      s.node("paragraph", null, s.text("a")),
      s.node("paragraph", null, s.text("b")),
    ]);
  const tr = new v.Transform(d).join(3);
  assert.equal(tr.steps.length, 1);
  assert.equal(tr.doc.firstChild.textContent, "ab");
  assert(tr.steps[0].invert(d).apply(tr.doc).doc.eq(d));
});

test("navigation helpers match valid upstream candidates and reject its incompatible empty-block join", () => {
  const schemas = [make(model), make(um)],
    libs = [v, u],
    models = [model, um];
  const docs = schemas.map((s) =>
    s.node("doc", null, [
      s.node("paragraph", null, s.text("abc")),
      s.node("quote", null, [
        s.node("paragraph", null, s.text("de")),
        s.node("heading", null, s.text("fg")),
      ]),
      s.node("paragraph"),
    ]),
  );
  for (let pos = 0; pos <= docs[0].content.size; pos++) {
    for (const depth of [1, 2])
      assert.equal(
        v.canSplit(docs[0], pos, depth),
        u.canSplit(docs[1], pos, depth),
        "split " + pos + "/" + depth,
      );
    const isInvalidEmptyJoin = (at) => {
      const p = docs[1].resolve(at);
      return (
        p.nodeBefore?.type.name === "quote" &&
        p.nodeAfter?.type.name === "paragraph" &&
        p.nodeAfter.content.size === 0
      );
    };
    if (isInvalidEmptyJoin(pos)) {
      assert.equal(u.canJoin(docs[1], pos), true);
      assert.throws(() => new u.Transform(docs[1]).join(pos), /Cannot join/);
      assert.equal(v.canJoin(docs[0], pos), false);
    } else
      assert.equal(
        v.canJoin(docs[0], pos),
        u.canJoin(docs[1], pos),
        "join " + pos,
      );
    for (const dir of [-1, 1]) {
      const expected = u.joinPoint(docs[1], pos, dir),
        actual = v.joinPoint(docs[0], pos, dir);
      if (expected !== undefined && isInvalidEmptyJoin(expected)) {
        assert.throws(
          () => new u.Transform(docs[1]).join(expected),
          /Cannot join/,
        );
        assert.equal(actual, undefined);
      } else assert.equal(actual, expected, "join point " + pos);
    }
    for (const name of ["paragraph", "heading", "quote", "text"])
      assert.equal(
        v.insertPoint(docs[0], pos, schemas[0].nodes[name]),
        u.insertPoint(docs[1], pos, schemas[1].nodes[name]),
        "insert " + pos + "/" + name,
      );
    for (const inline of [true, false]) {
      const points = libs.map((lib, j) => {
        const s = schemas[j],
          m = models[j],
          node = inline
            ? s.text("x")
            : s.node("quote", null, s.node("paragraph"));
        return lib.dropPoint(
          docs[j],
          pos,
          new m.Slice(m.Fragment.from(node), 0, 0),
        );
      });
      assert.equal(points[0], points[1], "drop " + pos + "/" + inline);
    }
  }
});

test("mixed-depth list text replacement preserves suffix structure, insertion point and undo", () => {
  const input = require("../../../scripts/prosemirror-schema-list-conformance/transform-followup.json");
  for (const left of ["bullet_list", "ordered_list"])
    for (const right of ["bullet_list", "ordered_list"])
      for (const inner of ["bullet_list", "ordered_list"])
        for (const tail of ["", "tail"])
          for (const nested of [false, true])
            for (const text of ["x", "😀"]) {
              const json = structuredClone(input.doc),
                last = json.content.at(-1);
              for (const [node, type] of [
                [json.content[0], left],
                [last, right],
                [last.content[0].content[1], inner],
              ]) {
                node.type = type;
                if (type === "ordered_list") node.attrs = { order: 7 };
                else delete node.attrs;
              }
              last.content[0].content[1].content[0].content[0].content[0].text =
                "x" + tail;
              const value = nested
                ? {
                    type: "doc",
                    content: [{ type: "quote", content: json.content }],
                  }
                : json;
              const results = [model, um].map((m, i) => {
                const schema = new m.Schema({
                  nodes: {
                    ...spec.nodes,
                    bullet_list: { content: "list_item+", group: "block" },
                    ordered_list: {
                      content: "list_item+",
                      group: "block",
                      attrs: { order: { default: 1 } },
                    },
                    list_item: { content: "paragraph block*" },
                  },
                });
                const doc = schema.nodeFromJSON(value),
                  from = 5 + Number(nested),
                  to = 32 + Number(nested);
                const tr = new [v, u][i].Transform(doc).replaceRangeWith(
                  from,
                  to,
                  schema.text(text),
                );
                tr.doc.check();
                let restored = tr.doc;
                for (let j = tr.steps.length - 1; j >= 0; j--)
                  restored = tr.steps[j].invert(tr.docs[j]).apply(restored).doc;
                assert(restored.eq(doc));
                let insertionEnd;
                tr.steps
                  .at(-1)
                  .getMap()
                  .forEach((_a, _b, _c, end) => {
                    insertionEnd ??= end;
                  });
                return { doc: tr.doc.toJSON(), insertionEnd };
              });
              assert.deepEqual(
                results[0],
                results[1],
                JSON.stringify({ left, right, inner, tail, nested, text }),
              );
            }
});

test("deleteRange preserves an unselected empty paragraph after a nested start", () => {
  const input = require("../../../scripts/prosemirror-schema-list-conformance/deletion-followup.json");
  const results = [model, um].map((m, i) => {
    const s = new m.Schema({
      nodes: {
        ...spec.nodes,
        bullet_list: { content: "list_item+", group: "block" },
        list_item: { content: "paragraph block*" },
      },
    });
    const doc = s.nodeFromJSON(input.doc);
    const tr = new [v, u][i].Transform(doc).deleteRange(
      ...[...input.selection].sort((a, b) => a - b),
    );
    tr.doc.check();
    assert.equal(tr.doc.firstChild.type.name, "paragraph");
    assert.equal(tr.doc.firstChild.content.size, 0);
    assert(tr.steps[0].invert(doc).apply(tr.doc).doc.eq(doc));
    return {
      doc: tr.doc.toJSON(),
      steps: tr.steps.map((step) => step.toJSON()),
      boundary: input.selection.map((pos) => tr.mapping.map(pos)),
    };
  });
  assert.deepEqual(results[0], results[1]);
});

test("nested deletion retains the suffix list shell after joining textblocks", () => {
  const input = require("../../../scripts/prosemirror-schema-list-conformance/nested-fitting-followup.json");
  const results = [model, um].map((m, i) => {
    const s = new m.Schema({
      nodes: {
        ...spec.nodes,
        ordered_list: {
          content: "list_item+",
          group: "block",
          attrs: { order: { default: 1 } },
        },
        list_item: { content: "paragraph block*" },
      },
    });
    const doc = s.nodeFromJSON(input.doc),
      tr = new [v, u][i].Transform(doc).deleteRange(...input.selection);
    tr.doc.check();
    let restored = tr.doc;
    for (let j = tr.steps.length - 1; j >= 0; j--)
      restored = tr.steps[j].invert(tr.docs[j]).apply(restored).doc;
    assert(restored.eq(doc));
    return { doc: tr.doc.toJSON(), cursor: tr.mapping.map(input.selection[0]) };
  });
  assert.deepEqual(results[0], results[1]);
});

test("empty and repeated text tails map the cursor to the source boundary", () => {
  for (const file of [
    "cursor-followup.json",
    "nested-insertion-followup.json",
  ]) {
    const input = require(
      "../../../scripts/prosemirror-schema-list-conformance/" + file,
    );
    const results = [model, um].map((m, i) => {
      const s = new m.Schema({
          nodes: {
            ...spec.nodes,
            bullet_list: { content: "list_item+", group: "block" },
            ordered_list: {
              content: "list_item+",
              group: "block",
              attrs: { order: { default: 1 } },
            },
            list_item: { content: "paragraph block*" },
          },
        }),
        doc = s.nodeFromJSON(input.doc),
        tr = new [v, u][i].Transform(doc);
      if (input.operation === "deleteSelection")
        tr.deleteRange(...input.selection);
      else tr.replaceRangeWith(...input.selection, s.text("x"));
      tr.doc.check();
      let restored = tr.doc,
        cursor;
      for (let j = tr.steps.length - 1; j >= 0; j--)
        restored = tr.steps[j].invert(tr.docs[j]).apply(restored).doc;
      assert(restored.eq(doc));
      tr.steps
        .at(-1)
        .getMap()
        .forEach((_a, _b, _c, end) => {
          cursor ??= end;
        });
      assert.equal(cursor, 5);
      return { doc: tr.doc.toJSON(), cursor };
    });
    assert.deepEqual(results[0], results[1], file);
  }
});

test("structural suffixes join at their original depth", () => {
  const input = require("../../../scripts/prosemirror-schema-list-conformance/structure-followup.json");
  const results = [model, um].map((m, i) => {
    const s = new m.Schema({
        nodes: {
          ...spec.nodes,
          bullet_list: { content: "list_item+", group: "block" },
          ordered_list: {
            content: "list_item+",
            group: "block",
            attrs: { order: { default: 1 } },
          },
          list_item: { content: "paragraph block*" },
        },
      }),
      doc = s.nodeFromJSON(input.doc),
      tr = new [v, u][i].Transform(doc).deleteRange(...input.selection);
    tr.doc.check();
    let restored = tr.doc,
      cursor;
    for (let j = tr.steps.length - 1; j >= 0; j--)
      restored = tr.steps[j].invert(tr.docs[j]).apply(restored).doc;
    assert(restored.eq(doc));
    tr.steps
      .at(-1)
      .getMap()
      .forEach((_a, _b, _c, end) => {
        cursor ??= end;
      });
    assert.equal(cursor, 9);
    return { doc: tr.doc.toJSON(), cursor };
  });
  assert.deepEqual(results[0], results[1]);
});

test("1.13 composition and inverse coordinates match 10,000 pairs of maps", () => {
  let seed = 1234;
  function pick(limit) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return (seed >>> 12) % limit;
  }
  function generate() {
    const triples = [];
    let at = 0;
    for (let count = 1 + pick(5); count > 0; count--) {
      at += 1 + pick(4);
      const before = pick(5);
      triples.push(at, before, pick(5));
      at += before;
    }
    return [triples, Boolean(pick(2))];
  }
  for (let i = 0; i < 10000; i++) {
    const a = generate(),
      b = generate();
    const combine = (t) =>
      new t.StepMap(...a).compose(new t.StepMap(...b)).toString();
    assert.equal(combine(v), combine(u));
  }
  const change = new v.StepMap([1, 2, 3, 7, 1, 3, 10, 0, 2]),
    spans = [];
  change.invert().forEach((a, b, c, d) => spans.push([a, b, c, d]));
  assert.deepEqual(spans, [
    [1, 4, 1, 3],
    [8, 11, 7, 8],
    [13, 15, 10, 10],
  ]);
  assert.equal(change.compose(v.StepMap.empty), change);
  assert.equal(v.StepMap.empty.compose(change), change);
});
test("sliced mappings rebase mirrors only within the retained history window", () => {
  function capture(t, from, to, reverse) {
    const source = new t.Mapping();
    const del = new t.StepMap([4, 5, 0]);
    source.appendMap(t.StepMap.offset(1));
    source.appendMap(del);
    source.appendMap(t.StepMap.offset(2));
    source.appendMap(new t.StepMap([6, 0, 5]), 1);
    source.appendMap(t.StepMap.offset(-1), 0);
    const edit = new t.Mapping([t.StepMap.offset(3)]),
      slice = source.slice(from, to);
    if (reverse) edit.appendMappingInverted(slice);
    else edit.appendMapping(slice);
    return [
      edit.maps.map((m, i) => [m.toString(), edit.getMirror(i)]),
      Array.from({ length: 16 }, (_, i) => edit.map(i)),
      slice
        .invert()
        .maps.map((m, i) => [m.toString(), slice.invert().getMirror(i)]),
    ];
  }
  for (const [from, to] of [
    [1, 4],
    [1, 3],
    [2, 4],
    [2, 5],
    [1, 1],
    [0, 5],
  ])
    for (const inverse of [true, false])
      assert.deepEqual(
        capture(v, from, to, inverse),
        capture(u, from, to, inverse),
      );
  const self = new v.Mapping([v.StepMap.offset(1)]);
  self.appendMapping(self);
  assert.equal(self.map(1), 3);
});
test("touched ranges include formatting and node attributes without moving the cursor", () => {
  const schema = make(model),
    mark = schema.mark("em");
  const doc = schema.node(
    "doc",
    null,
    schema.node("paragraph", null, [
      schema.text("a"),
      schema.text("bc", [mark]),
      schema.text("de"),
    ]),
  );
  const add = new v.AddMarkStep(1, 6, mark);
  const edits = [
    [add, [1, 5, 5]],
    [new v.RemoveMarkStep(2, 4, mark), [2, 2, 2]],
    [new v.AddNodeMarkStep(3, mark), [3, 1, 1]],
    [new v.RemoveNodeMarkStep(3, mark), [3, 1, 1]],
    [new v.AttrStep(0, "level", 2), [0, 1, 1]],
    [new v.DocAttrStep("title", "doc"), []],
    [
      v.Step.fromJSON(
        schema,
        JSON.parse(JSON.stringify(add.invert(doc).toJSON())),
      ),
      [1, 1, 1, 4, 2, 2],
    ],
  ];
  for (const [edit, ranges] of edits) {
    assert.equal(edit.touchedMap().toString(), JSON.stringify(ranges));
    assert.equal(edit.getMap().map(4), 4);
  }
  assert.equal(
    new v.ReplaceStep(1, 3, model.Slice.empty).touchedMap().toString(),
    "[1,2,0]",
  );
});
test("invalid document and heading attributes fail atomically and leave history unchanged", () => {
  const attrs = {
    level: { default: 1, validate: "number" },
    scope: {
      default: null,
      validate(value) {
        if (value !== null) throw new TypeError("invalid scope");
      },
    },
  };
  const s = new model.Schema({
    nodes: {
      doc: { content: "title+", attrs },
      title: { content: "text*", attrs },
      text: {},
    },
  });
  const doc = s.node("doc", null, s.node("title")),
    edit = new v.Transform(doc);
  for (const [key, value, message] of [
    ["scope", false, /invalid scope/],
    ["level", "3", /number/],
  ]) {
    for (const step of [
      new v.AttrStep(0, key, value),
      new v.DocAttrStep(key, value),
    ]) {
      const result = edit.maybeStep(step);
      assert.equal(result.doc, null);
      assert.match(result.failed, message);
      assert.equal(edit.doc, doc);
      assert.equal(edit.steps.length, 0);
    }
  }
  assert.throws(() => new v.AttrStep(100, "level", 2).apply(doc), RangeError);
  edit.step(new v.AttrStep(0, "level", 2));
  assert.equal(edit.doc.firstChild.attrs.level, 2);
});
test("a drop near the beginning of a required heading can land after it", () => {
  const s = new model.Schema({
    nodes: {
      doc: { content: "title p*" },
      title: { content: "text*" },
      p: { content: "text*" },
      text: {},
    },
  });
  const d = s.node("doc", null, s.node("title", null, s.text("abcdefgh")));
  assert.equal(
    v.dropPoint(d, 2, new model.Slice(model.Fragment.from(s.node("p")), 0, 0)),
    10,
  );
});
test("fitting an open paragraph paste keeps an isolated textblock intact", () => {
  function run(m, t) {
    const s = new m.Schema({
      nodes: {
        doc: { content: "block+" },
        p: { content: "text*", group: "block" },
        box: { content: "text*", group: "block", isolating: true },
        text: {},
      },
    });
    const doc = s.node("doc", null, s.node("box", null, s.text("abcd")));
    const fragment = m.Fragment.from(
      ["A", "B"].map((ch) => s.node("p", null, s.text(ch))),
    );
    const results = [];
    for (const openLeft of [0, 1])
      for (const openRight of [0, 1]) {
        const step = t.replaceStep(
          doc,
          2,
          2,
          new m.Slice(fragment, openLeft, openRight),
        );
        const after = step.apply(doc).doc;
        after.check();
        assert.equal(after.childCount, 1);
        assert.equal(after.textContent, "aABbcd");
        assert(step.invert(doc).apply(after).doc.eq(doc));
        results.push(after.toString());
      }
    return results;
  }
  assert.deepEqual(run(model, v), run(um, u));
});
test("horizontal rules before a heading keep paragraph boundaries and undo exactly", () => {
  function capture(m, t) {
    const s = new m.Schema({
      nodes: {
        doc: { content: "block+" },
        paragraph: { group: "block", content: "text*" },
        heading: { group: "block", content: "text*" },
        rule: { group: "block" },
        text: {},
      },
    });
    const doc = s.node("doc", null, [
      s.node("paragraph", null, s.text("Proof")),
      s.node("heading", null, s.text("Second")),
    ]);
    const rule = new m.Slice(m.Fragment.from(s.node("rule")), 0, 0);
    return [1, 3, 6].map((pos) => {
      const edit = new t.Transform(doc).replaceRange(pos, pos, rule);
      const step = edit.steps[0];
      assert(step.invert(doc).apply(edit.doc).doc.eq(doc));
      return [edit.doc.toString(), step.getMap().toString()];
    });
  }
  assert.deepEqual(capture(model, v), capture(um, u));
});
