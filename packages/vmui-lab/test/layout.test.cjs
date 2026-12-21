"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { layout, observe } = require("../layout.cjs");

test("shortest columns, stable ties, single cards and sequential rows", () => {
  assert.deepEqual(layout([], 3), { orders: [], height: 0 });
  assert.deepEqual(layout([25.5], 6), { orders: [1], height: 25.5 });
  assert.deepEqual(layout([40, 10, 10, 30, 40], 3), {
    orders: [1, 2, 3, 2, 3],
    height: 50,
  });
  assert.deepEqual(layout([40, 10, 10, 30, 40], 3, true), {
    orders: [1, 2, 3, 1, 2],
    height: 70,
  });
});

test("each assignment accounts for every earlier card at all six breakpoints", () => {
  let seed = 7831;
  for (let n = 1; n <= 6; n++) {
    for (let size = 0; size < 100; size++) {
      const sizes = Array.from(
        { length: size },
        () =>
          ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) % 1500) / 4 +
          16,
      );
      const totals = Array(n).fill(0);
      const { orders, height } = layout(sizes, n);
      assert.equal(orders.length, size);
      for (let i = 0; i < size; i++) {
        const index = totals.indexOf(Math.min(...totals));
        assert.equal(orders[i], index + 1);
        totals[index] += sizes[i];
      }
      assert.equal(height, Math.max(...totals));
    }
  }
});

test("the owning window coalesces layout, detaches dismissed nodes and cancels pending work", () => {
  const frames = new Map(),
    watchers = new Set(),
    listeners = new Map();
  let token = 0;
  class Observer {
    constructor(schedule) {
      this.schedule = schedule;
      this.nodes = new Set();
      watchers.add(this);
    }
    observe(el) {
      this.nodes.add(el);
    }
    unobserve(el) {
      this.nodes.delete(el);
    }
    disconnect() {
      this.nodes.clear();
      watchers.delete(this);
    }
  }
  const events = {
    addEventListener(type, fn) {
      listeners.set(type, fn);
    },
    removeEventListener(type, fn) {
      assert.equal(listeners.get(type), fn);
      listeners.delete(type);
    },
  };
  const win = {
    ...events,
    ResizeObserver: Observer,
    MutationObserver: Observer,
    getComputedStyle: (el) => el.style,
    requestAnimationFrame(fn) {
      frames.set(++token, fn);
      return token;
    },
    cancelAnimationFrame(id) {
      frames.delete(id);
    },
  };
  function tick() {
    assert.equal(frames.size, 1);
    const [[id, callback]] = frames;
    frames.delete(id);
    callback();
  }
  function card(height, order = "") {
    return {
      tagName: "DIV",
      getAttribute: () => null,
      style: {
        height,
        order,
        boxSizing: "border-box",
        marginTop: "8px",
        marginBottom: "8px",
      },
    };
  }
  const a = card("99.25px", "42"),
    b = card("20px"),
    c = card("60px");
  const hidden = card("444px");
  hidden.style.display = "none";
  const root = {
    ...events,
    ownerDocument: { defaultView: win },
    style: { getPropertyValue: () => "2" },
    clientWidth: 0,
    children: [
      a,
      b,
      c,
      hidden,
      { tagName: "STYLE" },
      { getAttribute: () => "line-break" },
    ],
  };
  const records = [];
  const dispose = observe(root, false, (...record) => records.push(record));
  assert.deepEqual(records, []);
  root.clientWidth = 600;
  for (const w of watchers) w.schedule();
  listeners.get("resize")();
  listeners.get("load")();
  tick();
  assert.deepEqual(records, [[132, 1]]);
  assert.deepEqual(
    [a, b, c, hidden].map((node) => node.style.order),
    ["1", "2", "2", ""],
  );
  root.children.shift();
  for (const w of watchers) w.schedule();
  tick();
  assert.equal(a.style.order, "42");
  for (const w of watchers) assert.equal(w.nodes.has(a), false);
  assert.deepEqual(records[1], [92, 1]);
  const late = listeners.get("resize");
  late();
  dispose();
  late();
  assert.equal(frames.size + watchers.size + listeners.size, 0);
  assert.equal(b.style.order, "");
  assert.equal(c.style.order, "");
});
