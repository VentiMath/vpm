"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { walk, asyncWalk } = require("vestree-walker");
const id = (name) => ({ type: "Identifier", name });
test("both entry points share the same synchronous and asynchronous walkers", async () => {
  const api = await import("vestree-walker");
  assert.equal(api.walk, walk);
  assert.equal(api.asyncWalk, asyncWalk);
});
test("root, holes and sibling indices are preserved through a prune and consecutive removals", () => {
  const a = id("a"),
    outer = {
      type: "Scope",
      body: [a, null, id("b"), id("c"), id("end")],
      extra: id("gone"),
    };
  const log = [];
  assert.equal(
    walk(outer, {
      enter(n, p, k, i) {
        log.push(["enter", n.name ?? n.type, k, i]);
        if (!p) assert.equal(p, null);
        else assert.equal(p, outer);
        if (n === a) this.skip();
        if (["b", "c", "gone"].includes(n.name)) this.remove();
      },
      leave(n) {
        log.push(["leave", n.name ?? n.type]);
      },
    }),
    outer,
  );
  assert.deepEqual(log, [
    ["enter", "Scope", undefined, undefined],
    ["enter", "a", "body", 0],
    ["enter", "b", "body", 2],
    ["enter", "c", "body", 2],
    ["enter", "end", "body", 2],
    ["leave", "end"],
    ["enter", "gone", "extra", null],
    ["leave", "Scope"],
  ]);
  assert.deepEqual(outer, { type: "Scope", body: [a, null, id("end")] });
});
test("enter follows replacement children, leave replaces without re-entering", () => {
  const seen = [];
  const result = walk(id("old"), {
    enter(n) {
      seen.push(n.name);
      if (n.name === "old")
        this.replace({ type: "Pair", left: id("left"), right: id("right") });
    },
    leave(n) {
      if (n.name === "left") this.remove();
      if (n.name === "right") this.replace(id("changed"));
    },
  });
  assert.deepEqual(seen, ["old", "left", "right"]);
  assert.deepEqual(result, { type: "Pair", right: id("changed") });
  assert.equal(
    walk(result, {
      leave() {
        this.remove();
      },
    }),
    null,
  );
});
test("no inherited AST keys, including inherited array slots", () => {
  const body = [, id("visible")];
  Object.setPrototypeOf(
    body,
    Object.assign(Object.create(Array.prototype), { 0: id("inherited") }),
  );
  const root = Object.assign(Object.create({ parent: id("prototype") }), {
    type: "Program",
    body,
  });
  const names = [];
  walk(root, {
    enter(n) {
      if (n.name) names.push(n.name);
    },
  });
  assert.deepEqual(names, ["visible"]);
});
test("visit shared subtrees twice, reject ancestor cycles", () => {
  const child = id("same");
  const tree = { type: "Root", a: child, b: child };
  let visits = 0;
  walk(tree, {
    enter() {
      visits++;
    },
  });
  assert.equal(visits, 3);
  child.loop = tree;
  assert.throws(() => walk(tree, {}), /Cyclic/);
  delete child.loop;
  assert.throws(
    () =>
      walk(tree, {
        enter(n, p) {
          if (p) this.replace(p);
        },
      }),
    /Cyclic/,
  );
});
test("deep inputs use heap frames and preserve enter and leave counts", () => {
  let tree = id("deep");
  for (let i = 0; i < 40000; i++) tree = { type: "Wrapper", child: tree };
  let count = 0,
    max = 0;
  walk(tree, {
    enter() {
      max = Math.max(max, ++count);
    },
    leave() {
      count--;
    },
  });
  assert.equal(count, 0);
  assert.equal(max, 40001);
});
test("asynchronous visits settle serially, including edits after an await", async () => {
  const log = [],
    tree = { type: "Root", items: [id("a"), id("b")] };
  await asyncWalk(tree, {
    async enter(n) {
      log.push(n.name || "root");
      await Promise.resolve();
      if (n.name === "a") this.remove();
      if (n.name === "b") this.replace(id("c"));
    },
    async leave(n) {
      await Promise.resolve();
      log.push("-" + (n.name || "root"));
    },
  });
  assert.deepEqual(log, ["root", "a", "b", "-c", "-root"]);
  assert.deepEqual(tree.items, [id("c")]);
  await assert.rejects(
    asyncWalk(tree, {
      async enter() {
        throw Error("stop");
      },
    }),
    /stop/,
  );
});
test("nested visitors and simultaneous walks keep edits local", async () => {
  const values = await Promise.all(
    ["one", "two"].map((name) =>
      asyncWalk(id(name), {
        async enter(n) {
          this.replace(id(n.name + "!"));
          await Promise.resolve();
          assert.equal(
            walk(id("inner"), {
              enter() {
                this.remove();
              },
            }),
            null,
          );
        },
      }),
    ),
  );
  assert.deepEqual(values, [id("one!"), id("two!")]);
});

test("the deep-path cycle guard retains outer ancestors and releases finished nodes", () => {
  const base = id("tree");
  let deep = base;
  for (let i = 0; i < 70; i++) deep = { type: "Wrap", item: deep };
  const root = { type: "Pair", parts: [deep, deep] };
  let n = 0;
  walk(root, {
    enter(node) {
      if (node === base) n++;
    },
  });
  assert.equal(n, 2);
  base.back = root;
  assert.throws(() => walk(root, {}), /Cyclic/);
});
