"use strict";
const a = require("node:assert/strict"),
  test = require("node:test"),
  session = require("../lifecycle.cjs");
const { config, change, copy } = require("../config.cjs");
const make = (extra = {}) => ({
  series: [{ data: [1, 2] }],
  options: { chart: { id: "growth" }, xaxis: { type: "datetime" } },
  height: 320,
  width: "100%",
  type: "line",
  ...extra,
});
const tick = () => new Promise((r) => setImmediate(r));
function harness(hold = {}) {
  const calls = [],
    errors = [],
    ref = { current: null };
  class Engine {
    constructor(host, cfg) {
      this.cfg = cfg;
      calls.push(["create", cfg.chart.type]);
    }
    render() {
      calls.push(["render", this.cfg.series]);
      return hold.draw;
    }
    updateSeries(s) {
      calls.push(["series", s]);
      return hold.update;
    }
    updateOptions(o) {
      calls.push(["options", o]);
      return hold.update;
    }
    destroy() {
      calls.push(["destroy"]);
    }
  }
  const s = session(
    {},
    () => hold.load || Engine,
    (e) => errors.push(e),
  );
  return {
    s,
    ref,
    calls,
    errors,
    Engine,
    update: (x = {}, r = ref) => s.update(make(x), r),
  };
}
test("does not mutate options, dates, arrays or mixed series, keeps callback identity", () => {
  const formatter = String;
  const original = make({
    series: [{ type: "column", data: [{ x: new Date(50), y: 1 }] }],
    options: {
      chart: { type: "bar", zoom: { enabled: true } },
      yaxis: { labels: { formatter } },
    },
  });
  const clone = config(original);
  clone.series[0].data[0].x.setTime(20);
  clone.chart.zoom.enabled = false;
  a.equal(original.series[0].data[0].x.getTime(), 50);
  a.equal(original.options.chart.zoom.enabled, true);
  a.equal(clone.chart.type, "line");
  a.equal(clone.series[0].type, "column");
  a.equal(clone.yaxis.labels.formatter, formatter);
  a.equal(change(make(), make()), "none");
});
test("a late engine import cannot mount after cleanup", async () => {
  const pending = Promise.withResolvers(),
    h = harness({ load: pending.promise });
  h.update();
  h.s.dispose();
  pending.resolve(h.Engine);
  await tick();
  a.deepEqual(h.calls, []);
  a.equal(h.ref.current, null);
});
test("retains latest learner data while a render or update is pending", async () => {
  const draw = Promise.withResolvers(),
    update = Promise.withResolvers(),
    h = harness({ draw: draw.promise, update: update.promise });
  h.update();
  await tick();
  h.update({ series: [3] });
  h.update({ series: [4] });
  a.equal(h.calls.length, 2);
  draw.resolve();
  await tick();
  a.deepEqual(h.calls[2], ["series", [4]]);
  h.update({ series: [5], height: 360 });
  h.update({ series: [6], height: 360 });
  update.resolve();
  await tick();
  a.equal(h.calls.length, 4);
  a.equal(h.calls[3][0], "options");
  a.equal(h.calls[3][1].chart.height, 360);
  a.deepEqual(h.calls[3][1].series, [6]);
  h.s.dispose();
  a.equal(h.ref.current, null);
});
test("ref changes do not redraw and type-only changes recreate a chart", async () => {
  const h = harness(),
    other = { current: null };
  h.update();
  await tick();
  const first = h.ref.current;
  h.update({}, other);
  a.equal(h.ref.current, null);
  a.equal(other.current, first);
  h.update({ type: "area" }, other);
  await tick();
  a.notEqual(other.current, first);
  h.s.dispose();
  h.s.dispose();
  a.equal(other.current, null);
  a.deepEqual(
    h.calls.map((x) => x[0]),
    ["create", "render", "destroy", "create", "render", "destroy"],
  );
});
test("compares dates, callbacks and dimensions without redrawing equal clones", async () => {
  const h = harness(),
    f = () => 1;
  const options = { chart: { id: "growth" }, date: new Date(1000), f };
  h.update({ options });
  await tick();
  h.update({ options: { ...options, date: new Date(1000) } });
  h.update({ options: { ...options, date: new Date(2000) } });
  await tick();
  h.update({ options: { ...options, date: new Date(2000), f: () => 1 } });
  await tick();
  a.deepEqual(
    h.calls.map((x) => x[0]),
    ["create", "render", "options", "options"],
  );
  h.s.dispose();
});
test("reports live failures once and ignores settlements of disposed sessions", async () => {
  for (const dispose of [true, false]) {
    const p = Promise.withResolvers(),
      h = harness({ draw: p.promise });
    h.update();
    await tick();
    if (dispose) h.s.dispose();
    p.reject(Error("render failed"));
    await tick();
    a.equal(h.errors.length, dispose ? 0 : 1);
    h.s.dispose();
  }
});
test("style updates preserve data and combined changes include isolated point values", async () => {
  const h = harness(),
    series = [{ data: [{ x: 10, y: 42 }] }];
  h.update({ series });
  await tick();
  h.update({ height: 350, series });
  await tick();
  a.equal(Object.hasOwn(h.calls[2][1], "series"), false);
  const more = [{ data: [{ x: 10, y: 53 }] }];
  h.update({ height: 370, series: more });
  await tick();
  a.deepEqual(h.calls[3][1].series, more);
  a.notEqual(h.calls[3][1].series[0].data[0], more[0].data[0]);
  h.s.dispose();
});
test("growth tuples and sparse targets survive a round trip through the skills view", async () => {
  const h = harness();
  const level = [
    {
      name: "Level",
      data: [
        [0, 21],
        [100, 34],
      ],
    },
    { name: "Target", data: [[100, 40]] },
  ];
  h.update({ series: level, height: 320 });
  await tick();
  h.calls[1][1][1].data[0][1] = 0;
  a.equal(level[1].data[0][1], 40);
  h.update({ height: 300, series: [{ name: "Skill", data: [[0, 68]] }] });
  await tick();
  h.update({ height: 320, series: level });
  await tick();
  const changes = h.calls
    .filter(([kind]) => kind === "options")
    .map(([, opts]) => opts);
  a.deepEqual(
    changes.map((opts) => opts.chart.height),
    [300, 320],
  );
  a.deepEqual(changes.at(-1).series, level);
  a.notEqual(changes.at(-1).series[0].data[0], level[0].data[0]);
  h.s.dispose();
});

test("copy detaches timestamp pairs without filling gaps or sharing ranges", () => {
  const values = [
    [Date.UTC(2026, 0, 1), 0],
    [2, null],
    [3, [5, 8]],
    [, 4],
  ];
  const detached = copy(values);
  a.deepEqual(detached, values);
  a.equal(0 in detached[3], false);
  detached[0][1] = 90;
  detached[2][1][1] = 100;
  a.equal(values[0][1], 0);
  a.equal(values[2][1][1], 8);
});

test("series copying does not depend on caller array methods or species", () => {
  class Points extends Array {
    static get [Symbol.species]() {
      throw new Error("chart storage must be independent");
    }
  }
  const source = new Points(4);
  source[0] = { x: 0, y: [1, 2] };
  source[2] = [4, 7];
  source.map = "map label";
  const detached = copy(source);
  a.equal(Object.getPrototypeOf(detached), Array.prototype);
  a.equal(1 in detached, false);
  a.equal(3 in detached, false);
  detached[0].y[0] = 42;
  detached[2][1] = 11;
  a.equal(source[0].y[0], 1);
  a.equal(source[2][1], 7);
});

test("detaching chart options never reads inherited properties", () => {
  const name = "__vpmChartInheritedOption";
  Object.defineProperty(Object.prototype, name, {
    enumerable: true,
    configurable: true,
    get() {
      throw new Error("unexpected inherited option");
    },
  });
  let result;
  try {
    result = copy({ x: 0, y: [1, 2] });
  } finally {
    delete Object.prototype[name];
  }
  a.deepEqual(result, { x: 0, y: [1, 2] });
});
